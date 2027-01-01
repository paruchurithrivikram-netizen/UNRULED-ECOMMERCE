import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Gender } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async findAll(gender?: Gender, includeInactive = false) {
    const cacheKey = `categories:list:${gender || 'ALL'}:${includeInactive}`;
    const cached = await this.redis.getJson(cacheKey);
    if (cached) return cached;

    const categories = await this.prisma.category.findMany({
      where: {
        ...(gender ? { gender } : {}),
        ...(includeInactive ? {} : { isActive: true }),
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { products: { where: { isActive: true } } } },
      },
    });

    await this.redis.setJson(cacheKey, categories, 300);
    return categories;
  }

  async findBySlug(slug: string) {
    const cat = await this.prisma.category.findUnique({ where: { slug } });
    if (!cat) throw new NotFoundException('Category not found');
    return cat;
  }

  async create(data: {
    name: string;
    slug?: string;
    gender: Gender;
    description?: string;
    imageUrl?: string;
    sortOrder?: number;
    isActive?: boolean;
  }) {
    const baseSlug = (
      data.slug ||
      `${data.gender.toLowerCase()}-${data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')}`
    ).toLowerCase();

    const exists = await this.prisma.category.findUnique({
      where: { slug: baseSlug },
    });
    if (exists) {
      throw new ConflictException(`Category slug "${baseSlug}" already exists`);
    }

    const created = await this.prisma.category.create({
      data: {
        name: data.name.trim(),
        slug: baseSlug,
        gender: data.gender,
        description: data.description,
        imageUrl: data.imageUrl,
        sortOrder: data.sortOrder ?? 99,
        isActive: data.isActive ?? true,
      },
    });

    await this.redis.delByPrefix('categories:');
    await this.redis.delByPrefix('home:');
    return created;
  }

  async update(
    id: string,
    data: Partial<{
      name: string;
      gender: Gender;
      description: string;
      imageUrl: string;
      sortOrder: number;
      isActive: boolean;
    }>,
  ) {
    const existing = await this.prisma.category.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Category not found');

    const updated = await this.prisma.category.update({
      where: { id },
      data,
    });
    await this.redis.delByPrefix('categories:');
    await this.redis.delByPrefix('home:');
    return updated;
  }

  async remove(id: string) {
    const existing = await this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!existing) throw new NotFoundException('Category not found');

    if (existing._count.products > 0) {
      const archived = await this.prisma.category.update({
        where: { id },
        data: { isActive: false },
      });
      await this.redis.delByPrefix('categories:');
      return { archived: true, category: archived };
    }

    await this.prisma.category.delete({ where: { id } });
    await this.redis.delByPrefix('categories:');
    await this.redis.delByPrefix('home:');
    return { deleted: true };
  }
}
