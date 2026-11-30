# Rental Manager

Admin-only web app for managing table & chair rentals: inventory, quotations,
bookings, deliveries/pickups, returns, manual payments and printable documents.

## Tech stack

- **Next.js 16** (App Router) on **Vercel**
- **Ant Design 6** UI (mobile responsive)
- **TanStack React Query** for server data, **Zustand** for small UI state
- **Supabase**: Postgres, Auth (single admin), Storage (logo)
- **Day.js** with `Asia/Manila` as the business timezone, amounts in PHP

## Business rules

- Admin access only; public sign-ups are disabled.
- **Quotations never hold stock.** Only `confirmed`, `delivered` and `returned`
  bookings block items, from delivery date to pickup date.
- Confirming re-checks stock inside the database (`confirm_booking`) and fails if
  anything is short, so two quotations can't both claim the last items.
- **Per-day pricing.** Rental days are inclusive: delivery Dec 23 → pickup Dec 25 = 3 days
  (can be overridden per booking).
- Quotations don't expire.
- Payments are recorded manually (cash, GCash, bank transfer).

## Project structure

```
src/
  app/
    (admin)/            # Signed-in pages (dashboard, bookings, items, ...)
    login/              # Sign-in page
    layout.tsx          # Root layout: AntdRegistry + providers
  components/           # Shared UI (AdminShell, PageHeader, providers)
  features/<module>/    # Module code: React Query hooks (api.ts), types, components
  lib/                  # Supabase clients, dates, money, theme
  stores/               # Zustand stores (UI state only)
  proxy.ts              # Refreshes the Supabase session and guards routes
supabase/
  migrations/           # Database schema, functions, RLS, storage bucket
```

Pages fetch data in the browser with React Query through the Supabase client.
Row Level Security limits all data to the signed-in admin, and stock-critical logic
lives in Postgres functions (`get_item_availability`, `confirm_booking`, `adjust_stock`).

## First-time setup

### 1. Supabase project

1. Create a project in the **Southeast Asia (Singapore)** region.
2. **Authentication → Sign In / Providers**: turn **off** "Allow new users to sign up".
3. **Authentication → Users → Add user**: create your admin email and password
   (tick "Auto Confirm User").
4. Apply the database schema, using either option:
   - **CLI** (recommended):
     ```bash
     npx supabase login
     npm run db:link     # choose your project
     npm run db:push     # applies supabase/migrations
     ```
   - **Dashboard**: open **SQL Editor** and run the contents of
     `supabase/migrations/20261130000000_initial_schema.sql`.

### 2. Local development

```bash
cp .env.example .env.local   # then fill in the values from Supabase → Connect
npm install
npm run dev
```

Open http://localhost:3000 and sign in with the admin account.

### 3. Deploy to Vercel

1. Push this repo to GitHub and **import** it in Vercel.
2. Add the environment variables from `.env.example` (Production and Preview).
3. Deploy. Functions run in Singapore (`vercel.json`).
4. In Supabase **Authentication → URL Configuration**, set the **Site URL** to your
   Vercel domain.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run db:link` | Link the Supabase CLI to your project |
| `npm run db:push` | Apply migrations to the linked project |

## Notes

- `cacheComponents` is disabled in `next.config.ts` because antd's CSS-in-JS
  registry isn't compatible with Cache Components prerendering.
- Free-tier Supabase projects pause after about a week without activity, and backups
  are limited; consider exporting data regularly or upgrading.

## Roadmap

1. ✅ Foundation: setup, schema, admin login, layout, business settings
2. ✅ Inventory: items, rates, stock adjustments, repairs, stock history
3. Customers
4. Bookings: quotation form with live availability, confirm, statuses
5. Payments
6. Returns and inspection
7. Printables: quotation, invoice, receipt, delivery/pickup checklists, final statement
8. Dashboard and calendar
9. Reports
