import http from 'k6/http';
import { check, sleep } from 'k6';

const API_BASE = __ENV.API_URL || 'http://localhost:4000/api';
const WEB_BASE = __ENV.WEB_URL || 'http://localhost:3000';

/**
 * Combined Storefront + API Load Test:
 * Simulates realistic user funnel:
 *   70% Homepage + Categories browse
 *   20% Search + Filter
 *   10% Product Detail + Health check
 */
export const options = {
  scenarios: {
    browse_catalog: {
      executor: 'ramping-arrival-rate',
      startRate: 10,
      timeUnit: '1s',
      preAllocatedVUs: 50,
      maxVUs: 300,
      stages: [
        { duration: '20s', target: 40 },
        { duration: '40s', target: 100 },
        { duration: '20s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<400'],
  },
};

export default function () {
  const r = Math.random();
  if (r < 0.7) {
    const res = http.get(`${API_BASE}/products/home`);
    check(res, { 'home 200': (x) => x.status === 200 });
    if (__ENV.INCLUDE_WEB === 'true') {
      const webRes = http.get(`${WEB_BASE}/`);
      check(webRes, { 'web 200': (x) => x.status === 200 });
    }
  } else if (r < 0.9) {
    const res = http.get(`${API_BASE}/products?gender=MEN&sort=best_selling`);
    check(res, { 'filter 200': (x) => x.status === 200 });
  } else {
    const res = http.get(`${API_BASE}/categories`);
    check(res, { 'categories 200': (x) => x.status === 200 });
  }
  sleep(0.2);
}
