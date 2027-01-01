# UNRULED Database Setup (Supabase PostgreSQL + Prisma)

## 1. Supabase Configuration ("Super Database")
1. Create a project in [Supabase](https://supabase.com/).
2. Navigate to **Project Settings → Database → Connection String**.
3. Configure `apps/api/.env`:
   - `DATABASE_URL`: Transaction Pooler URI (port `6543` with `?pgbouncer=true&connection_limit=20`).
   - `DIRECT_URL`: Direct Session URI (port `5432`).

## 2. Schema & Migration Commands
```bash
cd apps/api
npx prisma generate
npx prisma db push      # or: npx prisma migrate deploy
npx tsx prisma/seed.ts  # seeds Super Admin, 20 categories, 20 products, coupons, banners
```

## 3. Financial & Concurrency Guarantees
- All prices (`originalPricePaise`, `sellingPricePaise`, `subtotalPaise`, `discountPaise`, `totalPaise`) are stored as **integers in paise** (`₹1 = 100 paise`).
- Order checkout runs inside `prisma.$transaction()` using conditional atomic updates (`where: { id, stockQuantity: { gte: qty } }`) to prevent race-condition overselling.
- Every stock mutation records an immutable row in `InventoryAdjustment`.
