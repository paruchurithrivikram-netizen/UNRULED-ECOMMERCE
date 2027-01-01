# UNRULED Load Testing Guide (100,000 Daily Visitors vs Simultaneous Users)

## Traffic Capacity Math
- **100,000 daily visitors** does **not** mean 100,000 simultaneous users hitting the backend in the exact same millisecond:
  - 100,000 daily visits / 86,400 seconds = **1.16 average visits/sec**.
  - Assuming ~8 API/page requests per session and a **6× evening/drop-hour peak factor**, peak traffic is **~55–80 API requests/second** (~150–250 concurrent virtual users).
  - By contrast, **100,000 simultaneous users** requires edge CDN page caching (Vercel Edge + CloudFront), multi-region ECS auto-scaling, and read-replica PostgreSQL databases.

## Running k6 Load Tests
Install k6 (`winget install Grafana.k6` or `brew install k6`), ensure the API (`port 4000`), PostgreSQL, and Redis are running, then run:

```bash
# 1. Browsing, Search & Product Details (ramps to 200 concurrent VUs)
k6 run -e API_URL=http://localhost:4000/api load-tests/k6-browsing-search.js

# 2. Mixed 100k/day Peak Arrival Rate Simulation (100 req/s sustained)
k6 run -e API_URL=http://localhost:4000/api load-tests/k6-mixed-100k-model.js

# 3. Authenticated Cart & Coupon Stress Test
k6 run -e API_URL=http://localhost:4000/api load-tests/k6-checkout-stress.js
```

## Key Metrics Captured
- **Requests per second (`http_reqs`)**
- **Average & p95 response latency (`http_req_duration`)**
- **Error rate (`http_req_failed`)**
- **Concurrent Virtual Users (`vus`)**
