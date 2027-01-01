import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: Redis | null = null;
  private isConnected = false;
  private memoryFallback = new Map<string, { value: string; expiresAt?: number }>();

  onModuleInit() {
    const url = process.env.REDIS_URL;
    if (!url) {
      console.warn('REDIS_URL not set — using local in-memory cache fallback');
      return;
    }

    this.client = new Redis(url, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      lazyConnect: true,
      retryStrategy(times) {
        if (times > 3) return null;
        return Math.min(times * 200, 1000);
      },
    });

    this.client.on('ready', () => {
      this.isConnected = true;
    });
    this.client.on('error', (err) => {
      this.isConnected = false;
      if (process.env.NODE_ENV !== 'test') {
        console.warn('Redis unavailable, falling back gracefully:', err.message);
      }
    });

    this.client.connect().catch(() => {
      this.isConnected = false;
    });
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit().catch(() => undefined);
    }
  }

  isRedisReady(): boolean {
    return Boolean(this.client && this.isConnected);
  }

  async get(key: string): Promise<string | null> {
    if (this.client && this.isConnected) {
      return this.client.get(key);
    }
    const entry = this.memoryFallback.get(key);
    if (!entry) return null;
    if (entry.expiresAt && entry.expiresAt < Date.now()) {
      this.memoryFallback.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (this.client && this.isConnected) {
      if (ttlSeconds) {
        await this.client.set(key, value, 'EX', ttlSeconds);
      } else {
        await this.client.set(key, value);
      }
      return;
    }
    this.memoryFallback.set(key, {
      value,
      expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined,
    });
  }

  async getJson<T>(key: string): Promise<T | null> {
    const raw = await this.get(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async setJson(key: string, data: unknown, ttlSeconds = 120): Promise<void> {
    await this.set(key, JSON.stringify(data), ttlSeconds);
  }

  async del(key: string): Promise<void> {
    if (this.client && this.isConnected) {
      await this.client.del(key);
      return;
    }
    this.memoryFallback.delete(key);
  }

  async delByPrefix(prefix: string): Promise<void> {
    if (this.client && this.isConnected) {
      let cursor = '0';
      do {
        const [nextCursor, keys] = await this.client.scan(
          cursor,
          'MATCH',
          `${prefix}*`,
          'COUNT',
          100,
        );
        cursor = nextCursor;
        if (keys.length > 0) {
          await this.client.del(...keys);
        }
      } while (cursor !== '0');
      return;
    }
    for (const k of this.memoryFallback.keys()) {
      if (k.startsWith(prefix)) {
        this.memoryFallback.delete(k);
      }
    }
  }

  async incrWithTtl(key: string, ttlSeconds: number): Promise<number> {
    if (this.client && this.isConnected) {
      const count = await this.client.incr(key);
      if (count === 1) {
        await this.client.expire(key, ttlSeconds);
      }
      return count;
    }
    const existing = await this.get(key);
    const next = existing ? Number(existing) + 1 : 1;
    await this.set(key, String(next), ttlSeconds);
    return next;
  }
}
