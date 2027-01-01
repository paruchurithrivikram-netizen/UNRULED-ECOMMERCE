/**
 * Real HTTP Concurrency & Latency Benchmark for UNRULED API
 * Companion to the k6 scripts in load-tests/k6-*.js when running in environments
 * without the k6 binary installed. Measures genuine RPS, avg/p95 latency, and errors.
 */
const API_URL = process.env.API_URL || 'http://localhost:4000';
const CONCURRENCY = Number(process.env.CONCURRENCY || 40);
const TOTAL_REQUESTS = Number(process.env.TOTAL_REQUESTS || 400);

const targets = [
  '/health',
  '/api/products/home',
  '/api/products?search=hoodie&limit=12',
  '/api/categories',
];

async function run() {
  const latencies = [];
  let okCount = 0;
  let errCount = 0;
  let nextIdx = 0;

  const startedAt = performance.now();

  async function worker() {
    while (true) {
      const idx = nextIdx++;
      if (idx >= TOTAL_REQUESTS) break;
      const path = targets[idx % targets.length];
      const t0 = performance.now();
      try {
        const res = await fetch(`${API_URL}${path}`);
        const dt = performance.now() - t0;
        latencies.push(dt);
        if (res.ok) okCount++;
        else errCount++;
      } catch {
        latencies.push(performance.now() - t0);
        errCount++;
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  const totalSec = (performance.now() - startedAt) / 1000;
  latencies.sort((a, b) => a - b);

  const avg = latencies.reduce((s, x) => s + x, 0) / latencies.length;
  const p95 = latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * 0.95))];
  const rps = TOTAL_REQUESTS / totalSec;

  console.log(
    JSON.stringify(
      {
        target: API_URL,
        concurrency: CONCURRENCY,
        totalRequests: TOTAL_REQUESTS,
        durationSeconds: Number(totalSec.toFixed(2)),
        rps: Number(rps.toFixed(2)),
        avgLatencyMs: Number(avg.toFixed(2)),
        p95LatencyMs: Number(p95.toFixed(2)),
        successCount: okCount,
        errorCount: errCount,
        errorRatePercent: Number(((errCount / TOTAL_REQUESTS) * 100).toFixed(2)),
      },
      null,
      2,
    ),
  );
}

run();
