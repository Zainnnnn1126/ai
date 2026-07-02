# 🛒 OmniShelf AI

**Multi-Tenant B2B2C Operating System for Kirana & Medical shops**

A unified platform for Kirana grocers and Medical pharmacies — providing real vendor signups, barcode scanning, AI predictions, and compliant marketplace ordering.

---

## 🚀 Getting Started (Phase A Week 1)

**NEW:** Real vendor onboarding with Clerk webhooks and store creation wizard.

**For first-time setup, follow this in order:**

1. **[📖 PHASE_A_WEEK1_SETUP.md](./PHASE_A_WEEK1_SETUP.md)** ← **START HERE**
   - Configure Clerk webhook
   - Verify webhook implementation
   - Test complete signup flow
   - Troubleshooting guide

2. **[📋 IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md)**
   - 28-week production roadmap (all 5 phases)
   - Week-by-week tasks and deliverables
   - Budget breakdown (~$36/month)
   - Success metrics for each phase

3. **[🔐 SETUP_CLERK_NEON.md](./SETUP_CLERK_NEON.md)**
   - Detailed Neon PostgreSQL setup
   - Clerk configuration guide
   - Environment variables
   - Vercel deployment steps

4. **[🏗️ MARKETPLACE_FIRST_AUTH.md](./MARKETPLACE_FIRST_AUTH.md)**
   - Authentication flow documentation
   - Route protection details
   - Security checklist
   - User journey diagrams

---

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
- **Vendor Onboarding Wizard** — 3-step guided registration with license upload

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
- **Clerk-powered signups** (email/phone/OAuth)
- **Webhook auto-user creation** — new users added to database automatically
- **Marketplace-first flow** — sign in → redirected to marketplace
- **Store onboarding wizard** — 3-step merchant setup after signup
- **HMAC-signed sessions** — secure, audit-ready
- **Multi-role RBAC** — Admin, Vendor Owner, Vendor Clerk

---

## 🛠️ Stack

- **Next.js 16** (App Router, Server Components, Server Actions)
- **TypeScript** strict mode
- **PostgreSQL** via **Drizzle ORM** (Neon recommended)
- **Clerk** for authentication + webhooks
- **Tailwind CSS v4** for styling
- **Recharts** for data visualization
- **Lucide Icons** for UI components

---

## 📁 Folder Structure

```
src/
├── app/
│   ├── admin/              # 👑 Platform Owner console
│   ├── vendor/             # 🏪 Vendor console (Owner + Clerk)
│   ├── onboarding/         # 🏗️ Store creation wizard (NEW)
│   ├── marketplace/        # 🏷️ Public B2C clearance marketplace
│   ├── api/
│   │   ├── webhooks/clerk/ # 🔔 Clerk webhook handler (NEW)
│   │   └── health/         # Health check endpoint
│   ├── sign-in/            # 🔐 Clerk sign-in UI
│   └── middleware.ts       # Route protection + auth flow
├── components/             # Shared UI (TopNav)
├── db/
│   ├── schema.ts           # Drizzle ORM schema (20+ tables)
│   └── index.ts            # Database connection
└── lib/
    ├── auth.ts             # Session management
    ├── actions.ts          # Business logic server actions (~1000 LOC)
    ├── store-actions.ts    # Merchant creation (NEW)
    └── seed.ts             # Demo dataset (auto-seeding in dev)
```

---

## 🚀 Quick Start (Local Development)

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment variables
```bash
# Copy template
cp .env.example .env.local

# Edit .env.local with:
# - DATABASE_URL: postgresql://... (Neon or local PostgreSQL)
# - Clerk keys from https://dashboard.clerk.com
# - CLERK_WEBHOOK_SECRET: for webhook verification
```

### 3. Initialize database
```bash
npm run db:push       # Create tables
npm run db:generate   # Generate types
```

### 4. Start development server
```bash
npm run dev
```

### 5. Test the app
- Open http://localhost:3000
- Click "Sign In"
- Test webhook: Go to Clerk Dashboard → Webhooks → Send Sample

---

## 📋 Phase A Week 1 Checklist

- [ ] Install dependencies: `npm install`
- [ ] Get webhook secret from Clerk Dashboard
- [ ] Add `CLERK_WEBHOOK_SECRET` to Vercel environment
- [ ] Deploy to Vercel: `git push`
- [ ] Test signup → Check database for new user
- [ ] Test onboarding wizard → Create merchant
- [ ] Verify all users have correct roles

**See [PHASE_A_WEEK1_SETUP.md](./PHASE_A_WEEK1_SETUP.md) for detailed step-by-step instructions.**

---

## 🌐 Deployment to Vercel

### Step 1: Push to GitHub
```bash
git add .
git commit -m "feat: Phase A Week 1 implementation"
git push origin main
```

### Step 2: Import to Vercel
1. Go to https://vercel.com/import
2. Select your GitHub repo
3. Click **Import**

### Step 3: Configure Environment Variables
In Vercel dashboard, add:
```
DATABASE_URL=postgresql://...      # From Neon console
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...
CLERK_WEBHOOK_SECRET=whsec_...     # From Clerk Webhooks
SESSION_SECRET=xxxxx               # Generate: openssl rand -hex 32
NODE_ENV=production                # Disables demo data seeding
```

### Step 4: Deploy
Click **Deploy** — Vercel will:
- Build Next.js app
- Run migrations (if configured)
- Deploy to production

### Step 5: Configure Webhook in Clerk
1. Go to Clerk Dashboard → Webhooks
2. Add endpoint: `https://your-vercel-domain.vercel.app/api/webhooks/clerk`
3. Subscribe to: `user.created`, `user.updated`
4. Copy signing secret → Add to Vercel env vars

**See [SETUP_CLERK_NEON.md](./SETUP_CLERK_NEON.md) for complete instructions.**

---

## 📊 Project Status

### ✅ Phase A Week 1: Foundation (IN PROGRESS)
- ✅ Clerk webhook handler (`src/app/api/webhooks/clerk/route.ts`)
- ✅ Store onboarding wizard (`src/app/onboarding/page.tsx`)
- ✅ Store creation server actions (`src/lib/store-actions.ts`)
- ✅ Middleware for route protection
- ✅ Environment configuration
- 🔄 User testing phase

### 🔴 Phase B: Core Product (Weeks 5-8)
- Barcode scanning with camera
- Open Food Facts API integration
- Medical invoice OCR
- PWA offline support

### 🔴 Phase C: Intelligence (Weeks 9-14)
- ML predictions with Prophet
- Seasonal pattern detection
- Basket analysis recommendations

### 🔴 Phase D: Marketplace (Weeks 15-22)
- Consumer app signup
- Order management
- Delivery integration

### 🔴 Phase E: Enterprise (Weeks 23-28)
- Schedule H compliance tracking
- GST invoicing
- Multi-language support
- Offline mode

**Full roadmap:** [IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md)

---

## 🎯 Key Metrics (Week 1)

- Webhook events received: ✅ Ready to test
- User creation success rate: Ready to measure
- Onboarding completion rate: Ready to measure
- Merchant creation success rate: Ready to measure

---

## 🔗 Documentation Links

| Document | Purpose |
|----------|---------|
| [PHASE_A_WEEK1_SETUP.md](./PHASE_A_WEEK1_SETUP.md) | Webhook setup & testing |
| [IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md) | 28-week product roadmap |
| [SETUP_CLERK_NEON.md](./SETUP_CLERK_NEON.md) | Neon + Clerk configuration |
| [MARKETPLACE_FIRST_AUTH.md](./MARKETPLACE_FIRST_AUTH.md) | Auth flow & security |

---

## 📚 Database Schema

**Key Tables:**
- `users` — Clerk users + role/access level
- `merchants` — Stores (Kirana/Medical) + KYC status
- `products` — Inventory + barcode + expiry
- `transactions` — Orders + fulfillment
- `complianceSwitches` — Admin toggles per merchant
- `platformLedger` — Revenue tracking
- `auditLogs` — Immutable event log

**See [src/db/schema.ts](./src/db/schema.ts) for complete schema.**

---

## 🔐 Authentication Flow

1. **Sign up** → Clerk form
2. **Webhook fires** → Server creates user record
3. **Redirect** → `/marketplace` (public listing)
4. **Manual redirect** → `/onboarding` (first-time setup)
5. **Onboarding** → 3-step wizard (basic info → KYC → confirmation)
6. **Merchant created** → User gets `VENDOR_OWNER` role
7. **Dashboard access** → `/vendor` console

**See [MARKETPLACE_FIRST_AUTH.md](./MARKETPLACE_FIRST_AUTH.md) for detailed flows.**

---

## 💬 Support & Resources

- **Clerk Docs:** https://clerk.com/docs
- **Neon Docs:** https://neon.tech/docs
- **Next.js Docs:** https://nextjs.org/docs
- **Drizzle Docs:** https://orm.drizzle.team/docs
- **Tailwind Docs:** https://tailwindcss.com/docs

---

## 📄 License

MIT

---

## 🎯 Next Steps

**This Week (Week 1):**
1. Follow [PHASE_A_WEEK1_SETUP.md](./PHASE_A_WEEK1_SETUP.md)
2. Configure Clerk webhook
3. Deploy to Vercel
4. Test signup → database creation flow

**Next Week (Week 2):**
1. Complete onboarding wizard testing (5+ vendors)
2. Add Cloudflare R2 for file uploads
3. Set up Resend for email notifications

**See full roadmap:** [IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md)

---

**Last Updated:** July 2, 2026  
**Version:** Phase A Week 1  
**Status:** 🟡 In Development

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
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` — from Clerk Dashboard
   - `CLERK_SECRET_KEY` — from Clerk Dashboard
   - `CLERK_WEBHOOK_SECRET` — from Clerk Webhooks
5. After first deploy, run `npx drizzle-kit push` against the production DB
6. Done — test webhook and signup flow

**Full deployment guide:** [SETUP_CLERK_NEON.md](./SETUP_CLERK_NEON.md)

---

## 📄 License

MIT
