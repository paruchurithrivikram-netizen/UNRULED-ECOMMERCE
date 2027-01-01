# UNRULED Security & Compliance Controls

1. **Strict Admin vs. Customer Isolation:**
   - Separate database tables (`User` vs `Admin`).
   - Separate JWT secrets (`JWT_CUSTOMER_SECRET` vs `JWT_ADMIN_SECRET`) and separate `tokenType` claims (`"customer"` vs `"admin"`).
   - `AdminJwtGuard` explicitly throws `403 Forbidden` / `401 Unauthorized` if any customer token is presented to `/api/admin/**`.
2. **Password & OTP Security:**
   - Passwords hashed with `bcryptjs` (12 salt rounds).
   - Mobile OTPs stored in Redis as salted SHA-256 hashes with 5-minute TTL, request rate limits (max 5/10min), and verification brute-force lockouts (max 5 attempts).
3. **Razorpay Payment Verification & Zero Card Storage:**
   - Never stores card numbers, CVVs, or UPI PINs.
   - Checkout signatures verified server-side with `HMAC-SHA256(order_id + '|' + payment_id)` using `crypto.timingSafeEqual`.
   - Raw-body webhooks verified via `x-razorpay-signature` against `RAZORPAY_WEBHOOK_SECRET`.
   - Idempotency keys (`Order.idempotencyKey`) prevent duplicate orders and duplicate payment captures.
4. **n8n Webhook Security:**
   - Outbound webhooks include `X-UNRULED-SIGNATURE` (HMAC-SHA256).
   - Inbound n8n endpoints verify `X-N8N-API-KEY` or `X-N8N-SIGNATURE` using timing-safe byte comparisons.
5. **HTTP Hardening & Audit Trails:**
   - `helmet`, strict CORS origin allowlist, `ValidationPipe` (`whitelist: true, forbidNonWhitelisted: true`), `@nestjs/throttler` rate limiting, and immutable `AuditLog` entries for admin logins, order updates, and refunds.
