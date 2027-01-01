# UNRULED System Architecture & 100,000 Daily Visitors Scaling

## 100,000 Daily Visitors vs. 100,000 Simultaneous Users
- **100,000 daily visitors**:
  - Average arrival rate: 100,000 / 86,400 = **1.16 visitors/sec**.
  - With ~8 requests per session and a 6× drop-launch peak window, backend API load reaches **~55–80 req/s** (~150–250 concurrent virtual users).
  - Static storefront pages, SVG/image media, and JS bundles are served directly from **Vercel Edge CDN** and **AWS CloudFront**, absorbing >80% of bytes before reaching origin servers.
- **100,000 simultaneous users**:
  - Requires multi-AZ horizontal auto-scaling ECS Fargate tasks, read-replica Supabase/RDS PostgreSQL pools, clustered Redis cache, and edge SSR/ISR caching.

## Performance Strategy
1. **Stateless API Tier:** NestJS stores session state in signed JWT cookies (`unruled_customer_token` / `unruled_admin_token`) and shared Redis rather than local instance memory, enabling horizontal ECS auto-scaling.
2. **Redis Read-Through Cache:** `/api/products/home`, `/api/products`, and `/api/categories` cache results in Redis and invalidate immediately when Admins create/edit/delete products, categories, banners, or adjust inventory.
3. **Database Connection Pooling:** Configured for **Supabase PgBouncer** (`DATABASE_URL` port `6543` with `?pgbouncer=true`) plus `DIRECT_URL` (`port 5432`) for migrations.
4. **Non-Blocking BullMQ Checkout:** Email notifications, invoice generation, and n8n webhook deliveries are dispatched asynchronously to BullMQ queues after PostgreSQL commits the order transaction.
