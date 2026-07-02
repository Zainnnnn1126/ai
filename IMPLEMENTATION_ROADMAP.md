# 28-Week Production Roadmap: OmniShelf AI

## Overview

This is the complete implementation roadmap for phases 1, 2, 5, 6, and 7 (Foundation + Core Product + Intelligence + Marketplace + Enterprise). Total timeline: **28 weeks (7 months)**, estimated cost: **~$36/month**.

---

## 📊 Executive Summary

| Phase | Duration | Cost | Focus | Status |
|-------|----------|------|-------|--------|
| **A: Foundation** | 4 weeks | $0 | Real vendor signups | 🟡 Week 1 starting |
| **B: Core Product** | 4 weeks | $5/mo | Scanning + Inventory | 🔴 Not started |
| **C: Intelligence** | 6 weeks | $6/mo | ML Predictions | 🔴 Not started |
| **D: Marketplace** | 8 weeks | $20/mo | Consumer Orders | 🔴 Not started |
| **E: Enterprise** | 6 weeks | $5/mo | Compliance + Scale | 🔴 Not started |
| **TOTAL** | **28 weeks** | **~$36/mo** | Production-Ready SaaS | - |

---

## 🏗️ PHASE A: Foundation — Real Users & Stores (Weeks 1-4)

**Goal:** Replace demo accounts with real vendor signups. Any shopkeeper can register, upload KYC, and start using the platform.

### Week 1: Clerk Webhook + User Creation ✅ IN PROGRESS

**Status:** Files created and implemented

**Files:**
- ✅ `src/app/api/webhooks/clerk/route.ts` - Webhook handler
- ✅ Auto-creates user in database on Clerk signup

**Tasks:**
- [ ] Add `CLERK_WEBHOOK_SECRET` to Vercel env vars
- [ ] Test webhook with real signup
- [ ] Verify user record created in database

**Implementation Details:**
```bash
# 1. Go to Clerk Dashboard → Webhooks → Add Endpoint
Endpoint: https://your-domain.vercel.app/api/webhooks/clerk

# 2. Subscribe to events:
- user.created
- user.updated

# 3. Copy webhook secret and add to Vercel:
CLERK_WEBHOOK_SECRET=whsec_xxxxx

# 4. Install dependency:
npm install svix
```

**Verification:**
- Sign up with new email → Check Neon database → users table → new row exists

---

### Week 2: Store Creation Wizard ✅ IN PROGRESS

**Status:** Files created and implemented

**Files:**
- ✅ `src/app/onboarding/page.tsx` - 3-step wizard UI
- ✅ `src/lib/store-actions.ts` - Server actions

**Tasks:**
- [ ] Update sign-in callback to redirect to `/onboarding` for new users
- [ ] Test full wizard flow
- [ ] Test merchant creation

**Implementation Details:**
1. After Clerk signup → redirect to `/onboarding`
2. Step 1: Basic info (name, type, city, phone)
3. Step 2: KYC details (license number, doc URL)
4. Step 3: Confirmation + next steps

**Verification:**
- Complete wizard → Check merchants table → new row exists
- User role changed to VENDOR_OWNER → Check users table

---

### Week 3: Cloudflare R2 File Uploads

**Goal:** Vendors can upload license documents to secure cloud storage.

**Tasks:**
- [ ] Set up Cloudflare R2
- [ ] Create upload API endpoint
- [ ] Build file upload component
- [ ] Integrate into onboarding

**Implementation:**

```bash
# 1. Create R2 bucket
# Go to https://dash.cloudflare.com → R2 → Create bucket
# Name: omnishelf-docs
# Region: APAC

# 2. Create API token
# Go to Account Settings → API Tokens → Create Custom Token
# Permissions: Read & Write storage

# 3. Add to Vercel env vars
R2_ACCOUNT_ID=xxxxx
R2_ACCESS_KEY_ID=xxxxx
R2_SECRET_ACCESS_KEY=xxxxx
R2_BUCKET_NAME=omnishelf-docs

# 4. Install SDK
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

**Files to create:**
- `src/app/api/upload/route.ts` - Upload handler
- `src/components/FileUpload.tsx` - Upload UI component

---

### Week 4: KYC Review + Approval Flow

**Goal:** Admin can review vendor KYC and approve/reject.

**Tasks:**
- [ ] Enhance admin KYC dashboard (show license images)
- [ ] Add "Request Changes" button
- [ ] Set up email notifications
- [ ] Send approval email to vendor

**Implementation:**

```bash
# 1. Install Resend for email (free tier: 3000 emails/month)
npm install resend

# 2. Add API key to Vercel
RESEND_API_KEY=xxxxx

# 3. Create email service
# src/lib/email.ts
```

**Verification:**
- Admin approves vendor → Email sent → Vendor receives notification

---

## 📱 PHASE B: Core Product — Scanning & Inventory (Weeks 5-8)

**Goal:** Vendors scan real products with phone camera. Auto-fill product details from public APIs. OCR for medical invoices.

### Week 5: Barcode Scanner with html5-qrcode

**Tasks:**
- [ ] Install html5-qrcode
- [ ] Build Scanner component
- [ ] Integrate into inventory page
- [ ] Test on real phone

**Installation:**
```bash
npm install html5-qrcode
```

**Files to create:**
- `src/components/Scanner.tsx` - QR/Barcode scanner UI

**Features:**
- ✓ Back camera access
- ✓ Real-time scanning
- ✓ Fallback if camera unavailable
- ✓ Mobile-optimized

---

### Week 6: Open Food Facts Integration

**Goal:** Scanned barcode → auto-populate product name, brand, category, nutrition.

**Tasks:**
- [ ] Build product lookup service
- [ ] Integrate Open Food Facts API
- [ ] Handle "not found" case
- [ ] Test with real barcodes

**Files to create:**
- `src/lib/product-lookup.ts` - Barcode lookup service

**API Integration:**
```typescript
// Free API, no authentication needed
https://world.openfoodfacts.org/api/v2/product/{barcode}.json
```

---

### Week 7: OCR for Medical Invoices (Pharmacy-specific)

**Goal:** Medical shops scan paper invoices → extract products, batch numbers, expiry dates automatically.

**Tasks:**
- [ ] Set up Google Cloud Vision API
- [ ] Build OCR service
- [ ] Create invoice upload UI
- [ ] Test with real pharmaceutical invoices

**Installation:**
```bash
npm install @google-cloud/vision

# Set up Google Cloud:
# 1. Create project on console.cloud.google.com
# 2. Enable Cloud Vision API
# 3. Create service account
# 4. Download JSON key
# 5. Base64 encode and add to Vercel
GOOGLE_CREDENTIALS=xxxxx
```

**Files to create:**
- `src/lib/ocr.ts` - OCR service

---

### Week 8: PWA (Progressive Web App) Offline Support

**Goal:** App works offline, installable on home screen, fast load times.

**Tasks:**
- [ ] Install next-pwa
- [ ] Configure PWA
- [ ] Add manifest
- [ ] Test offline mode

**Installation:**
```bash
npm install next-pwa

# Update next.config.ts with PWA config
```

**Features:**
- ✓ Install on home screen
- ✓ Works offline with cached data
- ✓ Fast app-like experience
- ✓ Service worker caching

---

## 🤖 PHASE C: Intelligence — ML Predictions (Weeks 9-14)

**Goal:** Use real transaction data to predict what vendors should reorder.

### Weeks 9-10: Data Collection & Preparation

**Tasks:**
- [ ] Audit transaction logging (ensure all sales recorded)
- [ ] Build data aggregation service
- [ ] Set up background job runner (Inngest)
- [ ] Test data pipeline

**Files to create:**
- `src/lib/analytics.ts` - Analytics and data aggregation
- `src/app/api/inngest/route.ts` - Background job handler

---

### Weeks 11-12: ML Pipeline Setup

**Goal:** Deploy Python ML service using Prophet (time-series forecasting).

**Architecture:**
```
Next.js App → API Call → Python ML Service → Prediction
                              ↓
                        Neon Database (historical data)
```

**Technology:** Prophet (Facebook's time-series library)

**Files to create:**
- `ml_service/server.py` - FastAPI server
- `ml_service/requirements.txt` - Python dependencies
- `src/lib/ml.ts` - ML service client

**Deployment Options:**
- **Railway** (easy, free tier available) - recommended for MVP
- **DigitalOcean App Platform** (~$5/month)

**Setup:**
```bash
# 1. Create ml_service/ folder
# 2. Deploy to Railway or DigitalOcean
# 3. Add ML_SERVICE_URL to Vercel env vars
ML_SERVICE_URL=https://omnishelf-ml.railway.app
```

---

### Weeks 13-14: Enhanced Predictions

**Tasks:**
- [ ] Add seasonal pattern detection (festivals)
- [ ] Build basket recommendations ("often bought together")
- [ ] Add confidence scores
- [ ] Performance optimization

**Features:**
- ✓ Detect festivals (Diwali, Eid, etc.) → boost predictions 50%
- ✓ Basket analysis → "if customer buys X, suggest Y"
- ✓ Confidence scores → show trust level

---

## 🛒 PHASE D: Marketplace — Consumer Orders (Weeks 15-22)

**Goal:** Consumers browse clearance deals and place orders. Vendors fulfill them.

### Weeks 15-16: Consumer App Foundation

**Tasks:**
- [ ] Create separate Clerk app for consumers
- [ ] Build consumer signup flow
- [ ] Create consumer marketplace view
- [ ] Consumer cart system

**Files to create:**
- `src/app/consumer/signup/page.tsx`
- `src/app/shop/page.tsx` - Consumer marketplace
- `src/app/shop/[productId]/page.tsx` - Product details
- `src/app/cart/page.tsx` - Shopping cart

---

### Weeks 17-18: Order Management

**Tasks:**
- [ ] Create orders schema
- [ ] Build checkout flow
- [ ] Create vendor order dashboard
- [ ] Order status tracking

**Schema:**
```typescript
orders {
  id, consumerId, merchantId, status, totalAmount, deliveryAddress
}

orderItems {
  id, orderId, productId, quantity, price
}
```

**Status Flow:**
`pending → confirmed → packed → out_for_delivery → delivered`

---

### Weeks 19-20: Delivery Integration

**Tasks:**
- [ ] Implement self-delivery tracking
- [ ] Add order status UI for consumers
- [ ] Prepare for Shadowfax integration
- [ ] Real-time tracking websockets

**Phase 1 (Self-delivery):**
- Vendor sees order with address
- Vendor delivers manually
- Marks "Delivered" in app

**Phase 2 (Ready for Week 20):**
- Integrate Shadowfax API
- Auto-create deliveries at scale
- Track in real-time

---

### Weeks 21-22: Consumer Features

**Tasks:**
- [ ] Order history page
- [ ] Favorite stores bookmarking
- [ ] Reviews & ratings system
- [ ] Order notifications

**Files to create:**
- `src/app/consumer/orders/page.tsx` - Order history
- `src/app/consumer/favorites/page.tsx` - Favorite stores

---

## 🏢 PHASE E: Enterprise — Compliance & Scale (Weeks 23-28)

**Goal:** Audit-ready, multi-language, offline-capable, production-ready.

### Weeks 23-24: Compliance Features

**Pharmacy-specific:**
- [ ] Schedule H drug tracking with prescription upload
- [ ] Monthly compliance reports for drug inspector
- [ ] GST invoice generation

**Files to create:**
- `src/lib/invoice.ts` - GST invoice generator
- `src/lib/compliance.ts` - Compliance reporting

---

### Weeks 25-26: Multi-Language Support

**Languages:** English, हिंदी, मराठी, தமிழ்

**Implementation:**
```bash
npm install next-intl

# Create translation files:
# messages/en.json
# messages/hi.json
# messages/mr.json
# messages/ta.json
```

**Coverage:**
- Dashboard
- Scanner UI
- Marketplace
- Checkout
- Admin panel

---

### Weeks 27-28: Offline Mode + Polish

**Tasks:**
- [ ] Enhance PWA offline data sync
- [ ] IndexedDB for transaction queueing
- [ ] Image optimization
- [ ] Code splitting and lazy loading
- [ ] Error tracking with Sentry
- [ ] Performance monitoring

**Installation:**
```bash
npm install @sentry/nextjs workbox-webpack-plugin

# Configure Sentry
SENTRY_DSN=xxxxx
```

**Features:**
- ✓ Offline transaction queuing
- ✓ Auto-sync when online
- ✓ Image optimization (next/image)
- ✓ Error tracking
- ✓ Performance monitoring

---

## 🎯 Success Metrics

### Week 4 Checkpoint
- **Target:** 10 real vendors signed up
- **Decision:** Go/No-Go

### Week 8 Checkpoint
- **Target:** 500+ products scanned across all vendors
- **Decision:** Continue / Iterate

### Week 14 Checkpoint
- **Target:** ML predictions >70% accuracy
- **Decision:** Continue / Improve model

### Week 22 Checkpoint
- **Target:** 100+ marketplace orders
- **Decision:** Continue / Rethink marketplace

### Week 28 Checkpoint
- **Target:** Ready to charge ₹999/month
- **Decision:** Launch / More polish

---

## 💰 Budget Breakdown

| Week | Component | Cost | Notes |
|------|-----------|------|-------|
| 1-4 | Clerk webhooks, R2 uploads, Resend email | $0/mo | All free tier |
| 5-8 | PWA, barcode scanner | $0 | One-time setup |
| 9-14 | Google Cloud Vision, ML service | $6/mo | Vision API + Railway |
| 15-22 | Consumer app, Shadowfax ready | $0 | Shadowfax paid when scaling |
| 23-28 | Sentry error tracking | $5/mo | Free tier + monitoring |
| **TOTAL** | | **~$36/mo** | Scales with users |

---

## 🚀 Immediate Next Steps (This Week)

### ✅ Already Completed
- [x] Clerk webhook handler
- [x] Store creation wizard
- [x] Onboarding page

### 📋 This Week
1. **Add webhook secret to Vercel**
   - Go to Vercel → Settings → Environment Variables
   - Add `CLERK_WEBHOOK_SECRET=whsec_...` from Clerk Dashboard

2. **Test webhook integration**
   - Sign up with new email
   - Check Neon database → users table
   - Verify new user record created

3. **Update Clerk sign-in callback**
   - Configure Clerk to redirect new users to `/onboarding`
   - Test full flow: signup → onboarding → marketplace

4. **Deploy to Vercel**
   - Push changes
   - Test on production domain

### 🎯 Success Criteria
- ✓ New user signs up → webhook fires
- ✓ User auto-created in database
- ✓ User redirected to onboarding
- ✓ Merchant created successfully
- ✓ Email sent to admin (Week 4)

---

## 📞 Vendor Experience

```
1. Visit marketplace → Click "Sign In"
   ↓
2. Clerk signup (email + password)
   ↓
3. Webhook: User auto-created in DB
   ↓
4. Redirected to /onboarding
   ↓
5. Step 1: Store basics
   ↓
6. Step 2: KYC + license upload
   ↓
7. Step 3: Confirmation
   ↓
8. Redirected to marketplace (KYC pending)
   ↓
9. Admin reviews KYC → Approves → Email sent
   ↓
10. Vendor can now add products & scan inventory
```

---

## 🔧 Tech Stack

| Component | Technology | Status |
|-----------|-----------|--------|
| Frontend | Next.js 16, React 19, TailwindCSS | ✅ |
| Backend | Next.js Server Actions, API routes | ✅ |
| Database | Neon (PostgreSQL) | ✅ |
| Auth | Clerk | ✅ |
| Files | Cloudflare R2 | 🔴 Week 3 |
| Email | Resend | 🔴 Week 4 |
| Scanner | html5-qrcode | 🔴 Week 5 |
| OCR | Google Cloud Vision | 🔴 Week 7 |
| ML | Prophet + FastAPI | 🔴 Week 11 |
| Delivery | Shadowfax API | 🔴 Week 19 |
| Monitoring | Sentry | 🔴 Week 27 |
| i18n | next-intl | 🔴 Week 25 |

---

## 📈 Growth Projections

| Milestone | Timeline | Vendors | Orders/Day | MRR Revenue |
|-----------|----------|---------|-----------|------------|
| Alpha launch | Week 4 | 10 | - | $0 |
| Beta (scanning) | Week 8 | 50 | - | $0 |
| ML working | Week 14 | 100 | - | $0 |
| Marketplace live | Week 22 | 200 | 50 | $10k |
| Production ready | Week 28 | 500+ | 500+ | $50k+ |

---

## ⚠️ Critical Success Factors

1. **Talk to 20 shopkeepers BEFORE Week 5**
   - Do they want barcode scanning?
   - Will they pay ₹999/month?
   - What's their biggest pain point?

2. **Charge from Week 8**
   - Beta pricing: ₹499/month for first 50 vendors
   - Validates willingness to pay
   - Funds further development

3. **Focus on ONE city first**
   - Don't launch pan-India
   - Dominate Pune/Mumbai/Bengaluru first
   - Local support is your moat

4. **WhatsApp first**
   - Indian shopkeepers live on WhatsApp
   - Every notification should go to WhatsApp
   - Add WhatsApp notifications in Phase 3

5. **Data quality matters**
   - More transaction data → Better ML predictions
   - Encourage daily scanning
   - Gamify with badges/rewards

---

## 📞 Support & Questions

- **Clerk Issues:** https://clerk.com/docs
- **Neon Database:** https://neon.tech/docs
- **R2 Uploads:** https://developers.cloudflare.com/r2/
- **ML Service:** https://facebook.github.io/prophet/
- **Next.js:** https://nextjs.org/docs

---

**Last Updated:** July 2, 2026  
**Next Review:** After Week 1 checkpoint
