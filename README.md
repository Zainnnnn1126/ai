# 🛒 OmniShelf AI

**Multi-Tenant B2B2C Operating System for Kirana & Medical shops (2026 Edition)**

A unified platform for Kirana grocers and Medical pharmacies — unifying the **Platform Owner (Admin)** and **Vendor (Shopkeeper)** perspectives into one compliant, predictive, mobile-first operating system.

## ✨ Features

### 👑 Platform Owner (Admin Console)
- **KYC & License Verification** — approve/reject workflow with document viewer
- **Compliance Switches** — per-merchant-type toggles (block Schedule H/X from B2C)
- **Commission Ledger** — GMV, take-rate, SaaS-tier tracking with charts
- **Anonymized Regional Tickers** — city × category wholesale signals
- **Broadcast Announcements** — info/warning/critical to ALL or by domain
- **Support Ticket Queue** — priority + status flow (open → in_progress → resolved)
- **Vendor Scorecards** — fulfillment / accuracy / compliance / response + Gold/Silver/Bronze badges
- **Immutable Audit Log** — every KYC toggle, stock mutation, login
- **Vendor Onboarding Wizard** — 4-step guided registration

### 🏪 Vendor Console (Kirana + Medical)
- **RBAC roles** — Owner (full) vs Clerk (scan/billing only)
- **Dashboard** — sales velocity, top sellers, activity feed, announcements banner
- **Inventory & Barcode Scanner** — camera-first mock, stock adjustments
- **Quick POS** — full cart, tax calc, checkout flow
- **Clearance Control** — time-decay with admin compliance guardrails (Schedule H/X hard-blocked)
- **Predictive Procurement** — ML-style "What to Order Next" with confidence + reasoning
- **Suppliers & Purchase Orders** — supplier directory + PO tracking
- **🔔 Notifications** — custom WhatsApp/SMS/Email/In-app rules with thresholds + schedules
- **Reports & Returns** — 30d KPIs + refund log + audit trail
- **Team Notes** — shared pinned notes across clerks
- **Staff & API Keys** — clerk management + external POS/barcode printer integrations
- **Store Settings** — hours, GST, license, delivery radius, home delivery toggle

### 🏷️ Public Clearance Marketplace
- City / category / search / sort filters
- Shopping cart with drawer UI
- Favorites + recently viewed
- Bundle deals (auto 5% off same-store multi-item)
- Prescription upload modal for restricted drugs
- Compliance-enforced: Schedule H / H1 / X drugs auto-blocked
- Verified-store badges

### 🔐 2026 Authentication
- **WhatsApp OTP** (demo mode shows the code inline)
- **WebAuthn Passkeys** supported on registered devices
- HMAC-signed httpOnly session cookies — no tokens in localStorage
- Per-tenant RBAC with session re-verification on every server action

## 🛠️ Stack

- **Next.js 16** (App Router, Server Components, Server Actions)
- **TypeScript** strict mode
- **PostgreSQL** via **Drizzle ORM**
- **Tailwind CSS v4**
- **Recharts** for data visualization
- **Lucide Icons**

## 📁 Folder Structure

```
src/
├── app/
│   ├── admin/          # 👑 Platform Owner console
│   ├── vendor/         # 🏪 Vendor console (Owner + Clerk)
│   ├── marketplace/    # 🏷️ Public B2C clearance
│   ├── login/          # 🔐 Passwordless auth
│   └── api/health/     # Healthcheck
├── components/         # Shared UI (TopNav)
├── db/                 # Drizzle schema + connection
└── lib/
    ├── auth.ts         # Session / OTP / RBAC
    ├── actions.ts      # All server actions (~1000 LOC)
    └── seed.ts         # Demo dataset (merchants, products, txs, predictions)
```

## 🚀 Local Development

```bash
npm install
# set DATABASE_URL in .env (PostgreSQL connection string)
npx drizzle-kit push
npm run dev
```

## 🔐 Production Setup with Clerk + Neon

For a **production-ready** deployment with real authentication and database:

**📖 See [SETUP_CLERK_NEON.md](./SETUP_CLERK_NEON.md) for comprehensive setup instructions:**
- ✅ Set up Neon PostgreSQL database
- ✅ Configure Clerk authentication
- ✅ Disable demo data seeding
- ✅ Deploy to Vercel or your hosting provider

**Quick checklist:**
- Create Neon project and get connection string
- Create Clerk application and get API keys
- Add environment variables to `.env.local`
- Run `npm run db:push` to create tables
- Deploy with CI/CD pipeline

## 🌐 Deploy to Vercel

1. Push this repo to GitHub
2. Import into [Vercel](https://vercel.com)
3. Provision a PostgreSQL database (Vercel Postgres / Neon / Supabase)
4. Set env vars in Vercel dashboard:
   - `DATABASE_URL` — your PostgreSQL connection string
   - `SESSION_SECRET` — random 32+ char string (e.g. `openssl rand -hex 32`)
5. After first deploy, run `npx drizzle-kit push` against the production DB (or push migrations)
6. Done — sign in as `+919000000001` (Platform Admin) or any demo account

### Demo accounts (auto-seeded on first request)
| Phone | Role | Merchant |
|---|---|---|
| +919000000001 | ADMIN | Platform Admin |
| +919811100001 | VENDOR_OWNER | Sharma General Store (Kirana) |
| +919811100003 | VENDOR_OWNER | Arogya Pharmacy (Medical) |
| +919811100011 | VENDOR_CLERK | Sharma General Store (Clerk) |
| +919811100004 | VENDOR_OWNER | Wellness Medicals (Pending KYC) |

## 📄 License

MIT
