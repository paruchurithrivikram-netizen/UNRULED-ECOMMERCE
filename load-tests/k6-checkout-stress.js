import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

export const errorRate = new Rate('checkout_errors');

const API_BASE = __ENV.API_URL || 'http://localhost:4000/api';
const TEST_EMAIL = __ENV.TEST_EMAIL || 'koushik@unruled.store';
const TEST_PASSWORD = __ENV.TEST_PASSWORD || 'UnruledUser!2026';

export const options = {
  stages: [
    { duration: '15s', target: 15 },
    { duration: '30s', target: 40 },
    { duration: '15s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<750'],
  },
};

export function setup() {
  const loginRes = http.post(
    `${API_BASE}/auth/login`,
    JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  const body = loginRes.json();
  const prodRes = http.get(`${API_BASE}/products/core-240gsm-essential-tee`);
  const prodBody = prodRes.json();
  const variantId = prodBody?.data?.product?.variants?.[0]?.id;
  return {
    token: body?.data?.token,
    variantId,
  };
}

export default function (data) {
  if (!data.token || !data.variantId) return;

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${data.token}`,
  };

  // Add to cart
  const cartRes = http.post(
    `${API_BASE}/cart/items`,
    JSON.stringify({ variantId: data.variantId, quantity: 1 }),
    { headers },
  );
  check(cartRes, { 'cart add ok': (r) => r.status === 200 || r.status === 201 });

  // Coupon validation
  const couponRes = http.post(
    `${API_BASE}/coupons/validate`,
    JSON.stringify({ code: 'UNRULED15', subtotalPaise: 300000 }),
    { headers },
  );
  check(couponRes, { 'coupon ok': (r) => r.status === 200 || r.status === 201 });

  sleep(0.5);
}
