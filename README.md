# Deskflow — White-Label Client Portal & Automated Invoice Chaser

A minimalist, production-ready Micro-SaaS MVP for solo freelancers and small agencies (1–10 people). Give every client one calm, branded link to track milestones, approve deliverables, and pay invoices—while **Auto-Chase** politely follows up on overdue invoices until Stripe marks them paid.

## Tech Stack

- **Frontend:** Next.js 15 (App Router), TypeScript, Tailwind CSS, shadcn/ui (Radix UI primitives), Lucide icons
- **Backend & Auth:** Supabase PostgreSQL with strict multi-tenant Row Level Security (RLS), Email/Password + GitHub OAuth (Agency Admin), passwordless Magic Links (Clients)
- **File Storage:** Supabase Storage (`deliverables` private bucket served via 15-minute signed URLs + `workspace-logos` public bucket)
- **Payments & Billing:** Paddle Billing v2 (SaaS Subscriptions + Client Invoice Checkout transactions & optional custom payment links)
- **Email Automation:** Resend (magic links, deliverable approval/revision alerts, and escalating 4-stage Auto-Chase reminders)
- **Cron Scheduling:** Vercel Cron (`vercel.json`) hitting `/api/cron/invoice-chaser`

## Key Features Implemented

1. **White-Label Workspace Settings (`/admin/settings`)**
   - Upload agency logo to Supabase Storage, configure workspace name, primary hex accent color, and custom subdomain.
   - Live client portal preview updates instantly as you customize branding.
   - Stripe SaaS plan upgrades (`Solo` / `Agency`) and Customer Portal button.
2. **Agency Admin Overview (`/admin`)**
   - KPI summary cards: **Active Projects**, **Pending Approvals**, **Total Collected (MTD)**, **Overdue Amount**.
   - Client table with one-click actions: **Copy Magic Link**, **Add Deliverable**, **Send Invoice**, and **New Client Portal** (<90s onboarding flow with starter milestones).
3. **Single-Screen Client Portal (`/portal/[projectId]`)**
   - Strictly isolated by PostgreSQL RLS—clients only ever see their assigned project, deliverables, invoices, and activity thread.
   - Top bar with brand logo, **progress percentage** (auto-recalculated by DB trigger when milestones change), and status badge (`On Track` / `Action Needed` / `Completed`).
   - Deliverables Queue with signed preview/download URLs, auto-incremented version tags (`v1`, `v2`), one-click **Approve**, and **Request Revision** with inline feedback note.
   - Invoices section with direct **Pay Now** linked to Stripe Checkout.
   - Chronological Activity Feed (no noisy chat rooms).
4. **Automated Late-Invoice Chaser (`/api/cron/invoice-chaser`)**
   - Toggle **Auto-Chase** ON per invoice.
   - Escalating Resend reminders with strict idempotency via `invoice_reminder_logs`:
     - `pre_due_3d`: 3 days before due date (friendly heads-up)
     - `due_today`: On due date
     - `overdue_3d`: 3 days overdue (polite reminder)
     - `overdue_7d`: 7 days overdue (firm notice)
   - Automatically stops chasing the moment Stripe's `checkout.session.completed` webhook marks the invoice `paid`.
5. **Zero-Setup Interactive Demo (`/demo/admin`, `/demo/portal`, `/demo/invoices`, `/demo/settings`)**
   - Preview and click through the complete admin and client workflows before configuring external API keys.

## Step-by-Step Local Setup

### 1. Install Dependencies

```bash
cd deskflow
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env.local
```

Fill in:
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `PADDLE_ENVIRONMENT` (`sandbox` or `production`), `PADDLE_API_KEY`, `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`, `PADDLE_WEBHOOK_SECRET`
- `PADDLE_PRICE_SOLO_MONTHLY`, `PADDLE_PRICE_AGENCY_MONTHLY` (optional until testing SaaS upgrades)
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`
- `CRON_SECRET` (generate with `openssl rand -hex 32`)

### 3. Provision Supabase Database, RLS & Storage Buckets

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and execute the entire migration file:
   `supabase/migrations/0001_init_deskflow.sql`
   This creates:
   - All tables (`workspaces`, `clients`, `projects`, `milestones`, `deliverables`, `invoices`, `invoice_reminder_logs`, `activity_logs`)
   - Auto `updated_at` triggers, `progress_pct` milestone recalculation trigger, client `user_id` signup linker, and immutable column guard for client deliverable reviews
   - Strict multi-tenant Row Level Security (RLS) policies on every table
   - Storage buckets: `deliverables` (private, signed URLs) and `workspace-logos` (public read)
3. Enable Auth providers in **Authentication → Providers**:
   - **Email** (enabled by default; used for agency Email/Password and client Magic Links)
   - **GitHub OAuth** (add your GitHub OAuth App credentials and callback URL)
   - Under **Authentication → URL Configuration**, add `http://localhost:3000/auth/callback` to Redirect URLs.
   - For production, add `https://YOUR_DEPLOYED_DOMAIN/auth/callback` as a Redirect URL and set `APP_URL=https://YOUR_DEPLOYED_DOMAIN` as a server-only environment variable in the deployment environment.
4. *(Optional)* Sign up once in the app, copy your `auth.users.id`, paste it into `supabase/seed.sql`, and run it in the SQL Editor for sample data.

### 4. Start the Local Dev Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) (or jump straight to [http://localhost:3000/demo/admin](http://localhost:3000/demo/admin)).

### 5. Set up Paddle Webhooks

In your Paddle Dashboard (use **Sandbox** first):
1. Go to **Developer tools → Notifications → New destination**.
2. Set the URL to `https://YOUR_PUBLIC_URL/api/paddle/webhook` (locally, expose port `3000` using `cloudflared tunnel --url http://localhost:3000` or `ngrok http 3000`).
3. Subscribe to: `transaction.completed`, `transaction.paid`, `subscription.activated`, `subscription.updated`, `subscription.canceled`.
4. Copy the notification secret (`pdl_ntfset_...`) into `PADDLE_WEBHOOK_SECRET` in `.env.local`.
5. In **Checkout → Checkout settings**, set a **Default payment link** so Paddle returns clickable checkout URLs for generated transactions.

### 6. Test the Automated Invoice Chaser Cron Locally

```bash
curl -X POST http://localhost:3000/api/cron/invoice-chaser \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

In production on Vercel, `vercel.json` automatically invokes `/api/cron/invoice-chaser` daily at `14:00 UTC` with `CRON_SECRET`.

## Verification Commands

```bash
npm run typecheck
npm run build
```

## Production Notes

- **Multi-tenant security:** Every client query runs with the authenticated user's Supabase JWT under RLS. Service-role access (`src/lib/supabase/admin.ts`) is restricted to Stripe webhooks, cron runs, magic-link minting, and post-RLS signed URL generation.
- **Stripe Connect:** Agencies ready to collect funds directly into their own bank account can store their connected account ID in `workspaces.stripe_connect_account_id`; Checkout sessions automatically route via `transfer_data.destination`.
- **Custom Subdomains:** Middleware extracts `x-deskflow-subdomain` for wildcard domains (`*.deskflow.app`). Point a wildcard DNS record at your Vercel deployment to activate white-label subdomains.
"# deskflow-2" 
