# UNRULED n8n Workflow Automation Guide

## Included Workflows (`n8n/workflows/`)
1. `unruled-store-automation.json` — Listens to `POST /webhook/unruled-events` and routes `order.paid`, `inventory.low_stock`, `order.shipped`, etc., to Email/WhatsApp/Slack nodes.
2. `unruled-courier-tracking-sync.json` — Periodically syncs courier tracking & AWB numbers back into UNRULED via `POST /api/n8n/inbound/order-tracking`.

## Setup
1. Start n8n locally via `docker compose up -d n8n` (runs at `http://localhost:5678`) or point to your n8n Cloud workspace.
2. Import both JSON files from `n8n/workflows/`.
3. Open **UNRULED Admin → n8n Automations** (`/admin/automations`), connect your n8n Webhook URL, select events, and click **Test n8n Webhook**.
4. Verify signatures on incoming n8n webhooks using `X-UNRULED-SIGNATURE` (HMAC-SHA256 with `N8N_WEBHOOK_SIGNING_SECRET`).
