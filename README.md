# UNRULED — NO RULES. NO LIMITS.

International Minimal Premium Streetwear E-Commerce Platform.

## Architecture Stack
- **Frontend:** Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + Framer Motion (Vercel)
- **Backend:** NestJS + Node.js + TypeScript + Swagger OpenAPI (`/api/docs`)
- **Database:** **Supabase PostgreSQL** + Prisma ORM (integer paise pricing, transactional checkout, connection pooling)
- **Cache & Queues:** Redis + BullMQ (async notifications, invoice jobs, outbound n8n webhook dispatch)
- **Payments:** Razorpay (UPI, Google Pay, PhonePe, Debit/Credit Cards, Net Banking + Cash on Delivery) with HMAC-SHA256 verification & raw-body webhook verification
- **Automation:** **n8n** signed outbound event webhooks + authenticated inbound tracking callback API + importable workflow templates
- **Media & CDN:** AWS S3 + CloudFront CDN
- **Load Testing:** k6 suite (`load-tests/`)

## Quick Local Setup
1. Copy `.env.example` to `apps/api/.env` and configure your Supabase `DATABASE_URL` & `DIRECT_URL`, Redis, and Razorpay test keys (or run `docker compose up -d` for local Postgres + Redis + n8n).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Generate Prisma client, push schema / migrate, and seed all 20 categories & flagship Drop 01 products:
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
4. Run API & Frontend simultaneously:
   ```bash
   npm run dev
   ```
   - Customer Storefront: `http://localhost:3000`
   - Admin Console: `http://localhost:3000/admin/login`
   - Backend API & Swagger Docs: `http://localhost:4000/api/docs`
   - Local n8n Studio (via Docker): `http://localhost:5678`

## Repository Structure
- `apps/web/` — 19 Customer pages + completely isolated Admin Dashboard
- `apps/api/` — NestJS REST API, Prisma schema & seeds, BullMQ workers, Razorpay & n8n modules
- `n8n/workflows/` — Ready-to-import n8n workflow JSONs
- `load-tests/` — k6 scripts modeling 100k daily visitors & checkout concurrency
- `infra/terraform/` — AWS VPC, ECS Fargate, ALB, ElastiCache Redis, S3 & CloudFront manifests
- `docs/` — Detailed Architecture, API, Database (Supabase), and Security docs
