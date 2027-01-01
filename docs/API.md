# UNRULED REST API Reference

Interactive Swagger / OpenAPI specification is served live at `GET /api/docs` when the NestJS backend is running.

## Public & Storefront Endpoints
- `GET /health` — Health status (DB & Redis connectivity)
- `GET /api/products/home` — Homepage banners, visible sections, categories, and product rails
- `GET /api/products` — Filterable catalog (`search`, `categorySlug`, `gender`, `size`, `color`, `sort`, `page`, `limit`)
- `GET /api/products/:slug` — Full product details, variant stock, size guide, reviews, related products
- `GET /api/categories` — Active Men / Women / Accessories categories
- `POST /api/coupons/validate` — Validate promo code against subtotal
- `POST /api/orders/track` — Public order tracking with Order Number + Email/Phone verification
- `POST /api/contact` — Submit contact inquiry (triggers `contact.submitted` n8n event)

## Customer Auth & Shopping (Requires `customer-jwt`)
- `POST /api/auth/register` | `POST /api/auth/login` | `POST /api/auth/otp/request` | `POST /api/auth/otp/verify` | `POST /api/auth/google`
- `GET/PATCH /api/users/me` | `GET/POST/PUT/DELETE /api/users/addresses`
- `GET/POST/PATCH/DELETE /api/cart`
- `GET/POST /api/wishlist`
- `POST /api/orders` (Transactional checkout with `X-Idempotency-Key`)
- `POST /api/payments/razorpay/create-order` | `POST /api/payments/razorpay/verify`
- `POST /api/payments/razorpay/webhook` (Raw-body HMAC webhook from Razorpay)

## Admin Endpoints (Requires isolated `admin-jwt`)
- `POST /api/admin/auth/login` | `GET /api/admin/auth/me`
- `GET /api/admin/overview`
- `GET/POST/PUT/DELETE /api/admin/products` & `/api/admin/categories`
- `GET /api/admin/orders` | `PATCH /api/admin/orders/:id/status` | `POST /api/admin/orders/:id/refund`
- `GET /api/admin/customers`
- `GET/POST /api/admin/inventory`
- `GET/POST/PUT/DELETE /api/admin/coupons`, `/api/admin/banners`, `/api/admin/sections`
- `GET /api/admin/reports` & `/api/admin/reports/export?format=csv|xlsx&type=sales|products|customers`
- `GET/POST/PUT/DELETE /api/admin/n8n/endpoints`, `/api/admin/n8n/deliveries`, `POST /api/admin/n8n/test`
- `POST /api/admin/storage/presign` & `/api/admin/storage/upload`

## Inbound n8n Automation Callbacks (`X-N8N-API-KEY` or `X-N8N-SIGNATURE`)
- `POST /api/n8n/inbound/order-tracking` — Push carrier AWB & shipping milestones back from n8n
