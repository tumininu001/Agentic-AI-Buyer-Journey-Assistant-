# Buyer Journey Agent

A full-stack Next.js workspace for residential property sales. The current working slice lets an agency team add and review buyer records and property inventory, capture website enquiries, review buyer history, record viewing feedback, and compare buyers with available properties. The app saves local development data in SQLite.

## Start the app

Use Node.js 24 or later. In this Codex desktop environment, open a terminal and run:

~~~bash
cd ~/projects/buyer-journey-agent
export PATH="/Users/a1111/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
/Users/a1111/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback/pnpm --config.cache-dir=/private/tmp/pnpm-cache --config.store-dir=/private/tmp/pnpm-store install
/Users/a1111/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback/pnpm --config.cache-dir=/private/tmp/pnpm-cache --config.store-dir=/private/tmp/pnpm-store dev
~~~

Open http://localhost:3000. The buyer-facing enquiry form is at http://localhost:3000/inquiry.

## What is connected so far

- Add and list buyers, including budget, preferred location, requirements, and journey stage.
- Submit a website property enquiry into the same buyer records and timeline.
- Add and list agency properties, including asking price, bedrooms, type, and availability.
- Compare a buyer's recorded requirements against available inventory with explainable rule-based scores.
- Record viewing feedback and agent notes in a buyer's timeline.
- Save records to the local SQLite file at .data/estateflow.db.
- Receive inbound WhatsApp Business webhook events at /webhooks/whatsapp, verify Meta signatures, match incoming senders to buyers by phone, create a buyer when no match exists, and deduplicate/store inbound messages.
- Show inbound WhatsApp messages in the workspace and the matching buyer's timeline.

The pages are in app/. API route handlers are in app/api/, and shared database and matching code is in lib/. The interface and server functions start together in one Next.js process.

## WhatsApp webhook setup

Copy .env.example to .env.local and set WHATSAPP_VERIFY_TOKEN and META_APP_SECRET to the values configured in your Meta app. Keep these values server-only; do not prefix them with NEXT_PUBLIC_. Meta also needs a public HTTPS callback URL. A local localhost address cannot receive Meta callbacks without a secure tunnel or deployed server. The current app receives inbound webhook events; it does not yet send WhatsApp messages.

After changing environment values, restart the Next.js server.

## Development notes

- The SQLite database was moved with the app, so the existing project records are preserved.
- The database is created automatically the first time an API route runs.
- This local setup is for development. Do not enter real buyer personal information until authentication, tenant isolation, backups, and deployment security are in place.
- Before using the app in production, move agency data to a managed database such as PostgreSQL and add authentication, authorization, tenant isolation, and backups.

## Next build steps

1. Add AI extraction from buyer conversations and agent-reviewed follow-up suggestions.
2. Add agent-approved WhatsApp message drafts and, later, outbound delivery through Meta's supported API.
3. Add authentication and organization-specific data access before handling real agency or buyer data.
# Agentic-AI-Buyer-Journey-Assistant-
