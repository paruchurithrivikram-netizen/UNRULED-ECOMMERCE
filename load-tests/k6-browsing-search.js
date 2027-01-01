import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

export const errorRate = new Rate('errors');
export const homeLatency = new Trend('home_latency_ms');
export const searchLatency = new Trend('search_latency_ms');

const API_BASE = __ENV.API_URL || 'http://localhost:4000/api';

/**
 * 100,000 Daily Visitors Traffic Model:
 * 100,000 visits/day ≈ 1.16 avg visits/sec (~6-10 page/API calls per visit).
 * Assuming a 6x peak-hour multiplier (evening drop launch):
 * Peak = ~45-80 API RPS (~120-250 concurrent virtual users).
 * This scenario ramps to 200 VUs (well above normal 100k/day peak) to measure p95 latency & error rate.
 */
export const options = {
  stages: [
    { duration: '20s', target: 50 },
    { duration: '40s', target: 150 },
    { duration: '40s', target: 200 },
    { duration: '20s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<350'],
    errors: ['rate<0.01'],
  },
};

export default function () {
  // 1. Homepage payload (Redis-cached)
  const homeRes = http.get(`${API_BASE}/products/home`);
  homeLatency.add(homeRes.timings.duration);
  const homeOk = check(homeRes, {
    'home 200': (r) => r.status === 200,
  });
  errorRate.add(!homeOk);

  sleep(0.5);

  // 2. Catalog search & filter
  const queries = ['hoodie', 'cargo', 'tee', 'cap', 'trousers'];
  const q = queries[Math.floor(Math.random() * queries.length)];
  const searchRes = http.get(`${API_BASE}/products?search=${q}&limit=20`);
  searchLatency.add(searchRes.timings.duration);
  const searchOk = check(searchRes, {
    'search 200': (r) => r.status === 200,
  });
  errorRate.add(!searchOk);

  sleep(0.5);

  // 3. Product detail view
  const detailRes = http.get(`${API_BASE}/products/no-limits-280gsm-boxy-tee`);
  const detailOk = check(detailRes, {
    'detail 200': (r) => r.status === 200,
  });
  errorRate.add(!detailOk);

  sleep(1);
}
