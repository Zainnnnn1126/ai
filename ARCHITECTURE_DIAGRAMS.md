# 🏗️ Phase A Week 1: Architecture Diagram

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                    OmniShelf AI Platform                             │
│                     (Phase A Week 1)                                 │
└─────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│                          CLIENT LAYER                                │
│                                                                       │
│  ┌─────────────────────┐    ┌─────────────────────┐                 │
│  │  Public Marketplace │    │  Clerk Auth Pages   │                 │
│  │  (/marketplace)     │    │  (/sign-in)         │                 │
│  │                     │    │                     │                 │
│  │ - Product listings  │    │ - Email signup      │                 │
│  │ - Search/Filter     │    │ - Phone signup      │                 │
│  │ - Cart              │    │ - OAuth providers   │                 │
│  └─────────────────────┘    └──────────┬──────────┘                 │
│                                         │                            │
│  ┌─────────────────────┐                │                            │
│  │  Onboarding Wizard  │◄───────────────┘                            │
│  │  (/onboarding)      │                                             │
│  │                     │                                             │
│  │ Step 1: Store info  │                                             │
│  │ Step 2: KYC docs    │                                             │
│  │ Step 3: Confirm     │                                             │
│  └──────────┬──────────┘                                             │
└─────────────┼──────────────────────────────────────────────────────┘
              │
              │ Form submissions
              │
┌─────────────┼──────────────────────────────────────────────────────┐
│             │              NEXT.JS SERVER LAYER                     │
│             │                                                       │
│             ├──► `src/middleware.ts`                               │
│             │    - Route protection                                │
│             │    - Auth checks                                     │
│             │    - Redirects                                       │
│             │                                                       │
│  ┌──────────┴──────────────────────────────────────┐               │
│  │ `src/app/onboarding/page.tsx`                   │               │
│  │ - 3-step form UI                                │               │
│  │ - Form validation                               │               │
│  │ - Calls store-actions.ts                        │               │
│  └──────────┬──────────────────────────────────────┘               │
│             │                                                       │
│  ┌──────────▼──────────────────────────────────────┐               │
│  │ `src/lib/store-actions.ts`                      │               │
│  │ (Server Actions)                                │               │
│  │                                                  │               │
│  │ - createMerchant()                              │               │
│  │ - updateMerchantKyc()                           │               │
│  │ - getMerchantByUserId()                         │               │
│  └──────────┬──────────────────────────────────────┘               │
└─────────────┼──────────────────────────────────────────────────────┘
              │
              │ INSERT/UPDATE queries
              │
┌─────────────┼──────────────────────────────────────────────────────┐
│             │           DATABASE LAYER (Neon)                      │
│             │                                                       │
│  ┌──────────▼──────────────────────────────────────┐               │
│  │ Merchants Table                                 │               │
│  │                                                  │               │
│  │ id | name | type | city | kycStatus           │               │
│  │ (created by createMerchant action)              │               │
│  └──────────────────────────────────────────────────┘               │
│                                                                       │
│  ┌──────────────────────────────────────────────────┐               │
│  │ Users Table                                      │               │
│  │                                                  │               │
│  │ id | name | email | role | merchantId          │               │
│  │ - VENDOR_CLERK (from webhook)                   │               │
│  │ - VENDOR_OWNER (after onboarding)              │               │
│  └──────────────────────────────────────────────────┘               │
└─────────────────────────────────────────────────────────────────────┘
              ▲
              │ SELECT queries for verification
              │
┌─────────────┼──────────────────────────────────────────────────────┐
│             │            WEBHOOK LAYER                             │
│             │                                                       │
│  ┌──────────┴──────────────────────────────────────┐               │
│  │ `src/app/api/webhooks/clerk/route.ts`          │               │
│  │                                                  │               │
│  │ 1. Receive POST from Clerk                      │               │
│  │ 2. Verify signature with svix                   │               │
│  │ 3. Extract user data                            │               │
│  │ 4. Create database record                       │               │
│  │ 5. Return 200 OK                                │               │
│  │                                                  │               │
│  │ Events handled:                                 │               │
│  │ - user.created → Auto-create user              │               │
│  │ - user.updated → Sync profile changes          │               │
│  └──────────────────────────────────────────────────┘               │
└─────────────────────────────────────────────────────────────────────┘
              ▲
              │ HTTP POST with HMAC-SHA256 signature
              │
┌─────────────┼──────────────────────────────────────────────────────┐
│             │        EXTERNAL SERVICES                             │
│             │                                                       │
│  ┌──────────┴──────────────────────────────────────┐               │
│  │ Clerk Dashboard                                 │               │
│  │ (https://dashboard.clerk.com)                  │               │
│  │                                                  │               │
│  │ - Manages user signup/authentication            │               │
│  │ - Hosts sign-in UI                              │               │
│  │ - Sends webhooks to your endpoint               │               │
│  │ - Stores user data securely                     │               │
│  └──────────────────────────────────────────────────┘               │
│                                                                       │
│  ┌──────────────────────────────────────────────────┐               │
│  │ Neon PostgreSQL Database                         │               │
│  │ (https://console.neon.tech)                     │               │
│  │                                                  │               │
│  │ - Stores merchants, users, products             │               │
│  │ - Free tier with auto-scaling                   │               │
│  │ - Connection pooling                            │               │
│  └──────────────────────────────────────────────────┘               │
│                                                                       │
│  ┌──────────────────────────────────────────────────┐               │
│  │ Vercel (Deployment)                              │               │
│  │ (https://vercel.com)                            │               │
│  │                                                  │               │
│  │ - Hosts Next.js application                     │               │
│  │ - Stores environment variables                  │               │
│  │ - Manages webhooks endpoint                     │               │
│  │ - Auto-deploys on git push                      │               │
│  └──────────────────────────────────────────────────┘               │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow: Complete Signup Journey

```
┌──────────────────────────────────────────────────────────────────────┐
│ 1. USER VISITS MARKETPLACE                                            │
│    http://your-domain.com/marketplace                                │
│                                                                       │
│    ✓ Unauthenticated user sees product listings                      │
│    ✓ Click "Sign In" button                                          │
└──────────────────────────────────────────────────────────────────────┘
                               ↓
┌──────────────────────────────────────────────────────────────────────┐
│ 2. CLERK AUTHENTICATION                                              │
│    /sign-in (Clerk hosted UI)                                        │
│                                                                       │
│    User enters:                                                       │
│    - Email address: john@shop.com                                    │
│    - Password: SecurePass123!                                        │
│    - (or uses OAuth / phone signup)                                  │
│                                                                       │
│    Clerk verifies credentials and creates user:                      │
│    {                                                                  │
│      "id": "user_abc123xyz",                                         │
│      "first_name": "John",                                           │
│      "last_name": "Doe",                                             │
│      "email": "john@shop.com",                                       │
│      "phone": "+919876543210"                                        │
│    }                                                                  │
└──────────────────────────────────────────────────────────────────────┘
                               ↓
┌──────────────────────────────────────────────────────────────────────┐
│ 3. CLERK SENDS WEBHOOK                                               │
│    POST /api/webhooks/clerk                                          │
│    Headers:                                                           │
│    - svix-id: msg_abc123                                             │
│    - svix-timestamp: 1234567890                                      │
│    - svix-signature: v1,signature_hash                               │
│                                                                       │
│    Body:                                                              │
│    {                                                                  │
│      "type": "user.created",                                         │
│      "data": {                                                        │
│        "id": "user_abc123xyz",                                       │
│        "first_name": "John",                                         │
│        "last_name": "Doe",                                           │
│        "email_addresses": [                                          │
│          {"email_address": "john@shop.com"}                          │
│        ],                                                             │
│        "phone_numbers": [                                            │
│          {"phone_number": "+919876543210"}                           │
│        ]                                                              │
│      }                                                                │
│    }                                                                  │
└──────────────────────────────────────────────────────────────────────┘
                               ↓
┌──────────────────────────────────────────────────────────────────────┐
│ 4. WEBHOOK VERIFICATION                                              │
│    src/app/api/webhooks/clerk/route.ts                              │
│                                                                       │
│    ✓ Extract headers (svix-id, svix-timestamp, svix-signature)      │
│    ✓ Use svix library to verify signature                            │
│    ✓ Check CLERK_WEBHOOK_SECRET matches                             │
│    ✓ Verify timestamp within 5 minutes                               │
│    ✓ If valid: Continue to next step                                 │
│    ✓ If invalid: Return 400 Bad Request                              │
└──────────────────────────────────────────────────────────────────────┘
                               ↓
┌──────────────────────────────────────────────────────────────────────┐
│ 5. USER CREATION IN DATABASE                                         │
│    INSERT INTO users (Neon PostgreSQL)                              │
│                                                                       │
│    INSERT INTO users (                                               │
│      id,              -- "user_abc123xyz"                            │
│      name,            -- "John Doe"                                  │
│      email,           -- "john@shop.com"                             │
│      phone,           -- "+919876543210"                             │
│      role,            -- "VENDOR_CLERK" (default)                   │
│      accessLevel,     -- "FULL"                                      │
│      passkeyEnabled,  -- false                                       │
│      createdAt        -- NOW()                                       │
│    ) VALUES (...)                                                     │
│                                                                       │
│    ✓ User record now exists in database                              │
│    ✓ Can be retrieved for session management                         │
│    ✓ Webhook returns 200 OK to Clerk                                 │
└──────────────────────────────────────────────────────────────────────┘
                               ↓
┌──────────────────────────────────────────────────────────────────────┐
│ 6. USER REDIRECTED TO MARKETPLACE                                    │
│    Middleware redirects authenticated user                           │
│    Location: /marketplace                                            │
│                                                                       │
│    ✓ User can now browse products                                    │
│    ✓ Sees "Complete Setup" banner (optional)                         │
│    ✓ Click "Setup Your Store" or manually go to /onboarding         │
└──────────────────────────────────────────────────────────────────────┘
                               ↓
┌──────────────────────────────────────────────────────────────────────┐
│ 7. ONBOARDING WIZARD STARTS                                          │
│    GET /onboarding                                                   │
│    src/app/onboarding/page.tsx                                      │
│                                                                       │
│    ┌─────────────────────────────────────────────────────┐           │
│    │ STEP 1: STORE BASICS (33% progress)                 │           │
│    │ ┌───────────────────────────────────────────────┐   │           │
│    │ │ Store Name: [Sharma General Store          ] │   │           │
│    │ │ Type: [KIRANA ▼]                           │   │           │
│    │ │ Address: [123 Market Lane               ]   │   │           │
│    │ │ City: [Pune                           ]   │   │           │
│    │ │ Pincode: [411001                      ]   │   │           │
│    │ │ Phone: [+919876543210                ]   │   │           │
│    │ │ [Next: KYC Details →]                     │   │           │
│    │ └───────────────────────────────────────────────┘   │           │
│    └─────────────────────────────────────────────────────┘           │
└──────────────────────────────────────────────────────────────────────┘
                               ↓
┌──────────────────────────────────────────────────────────────────────┐
│ 8. STORE CREATION (Backend)                                          │
│    createMerchant() Server Action                                    │
│    src/lib/store-actions.ts                                         │
│                                                                       │
│    INSERT INTO merchants (                                           │
│      id,              -- "mch_uuid123"                               │
│      name,            -- "Sharma General Store"                      │
│      type,            -- "KIRANA"                                    │
│      address,         -- "123 Market Lane"                           │
│      city,            -- "Pune"                                      │
│      pincode,         -- "411001"                                    │
│      phone,           -- "+919876543210"                             │
│      kycStatus,       -- "PENDING"                                   │
│      createdAt        -- NOW()                                       │
│    ) VALUES (...)                                                     │
│                                                                       │
│    UPDATE users                                                       │
│    SET merchantId = "mch_uuid123",                                   │
│        role = "VENDOR_OWNER"                                         │
│    WHERE id = "user_abc123xyz"                                       │
│                                                                       │
│    ✓ Merchant record created                                         │
│    ✓ User linked to merchant                                         │
│    ✓ User role promoted to VENDOR_OWNER                              │
└──────────────────────────────────────────────────────────────────────┘
                               ↓
┌──────────────────────────────────────────────────────────────────────┐
│ 9. KYC UPLOAD STEP (66% progress)                                    │
│                                                                       │
│    ┌─────────────────────────────────────────────────────┐           │
│    │ STEP 2: KYC DETAILS                                │           │
│    │ ┌───────────────────────────────────────────────┐   │           │
│    │ │ License Number: [FD/2024/00123            ]   │   │           │
│    │ │ License Document: [Link to R2 bucket      ]   │   │           │
│    │ │ (File upload coming in Week 3)                │   │           │
│    │ │ [← Back] [Next: Review →]                     │   │           │
│    │ └───────────────────────────────────────────────┘   │           │
│    └─────────────────────────────────────────────────────┘           │
└──────────────────────────────────────────────────────────────────────┘
                               ↓
┌──────────────────────────────────────────────────────────────────────┐
│ 10. CONFIRMATION SCREEN (100% progress)                              │
│                                                                       │
│    ┌─────────────────────────────────────────────────────┐           │
│    │ STEP 3: CONFIRMATION                               │           │
│    │ ✅ You're all set!                                  │           │
│    │                                                     │           │
│    │ Store Name: Sharma General Store                   │           │
│    │ Type: KIRANA                                        │           │
│    │ City: Pune                                          │           │
│    │ Status: ⏳ KYC Pending                              │           │
│    │                                                     │           │
│    │ What happens next?                                 │           │
│    │ • Our team reviews your KYC docs                   │           │
│    │ • You'll get approval email (24 hours)             │           │
│    │ • Start adding products and scanning               │           │
│    │                                                     │           │
│    │ [Go to Marketplace →]                              │           │
│    └─────────────────────────────────────────────────────┘           │
└──────────────────────────────────────────────────────────────────────┘
                               ↓
┌──────────────────────────────────────────────────────────────────────┐
│ 11. BACK TO MARKETPLACE                                              │
│     /marketplace                                                     │
│                                                                       │
│     ✓ User can now see vendor console link                           │
│     ✓ Next week: See admin can approve KYC                          │
│     ✓ Can start uploading products and scanning                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Database Schema Relationships

```
┌──────────────────────┐         ┌──────────────────────┐
│     users            │         │    merchants         │
├──────────────────────┤         ├──────────────────────┤
│ id (PK)              │         │ id (PK)              │
│ name                 │         │ name                 │
│ email                │         │ type                 │
│ phone                │         │ city                 │
│ role                 │◄────────│ ownerName            │
│ merchantId (FK)      │         │ address              │
│ accessLevel          │         │ kycStatus            │
│ passkeyEnabled       │         │ licenseNumber        │
│ createdAt            │         │ createdAt            │
└──────────────────────┘         └──────────────────────┘

User Roles:
├── ADMIN (Platform Owner)
├── VENDOR_OWNER (Store Owner) ← After onboarding
├── VENDOR_CLERK (Store Staff) ← Default from webhook
└── CONSUMER (Buyer) ← Week 15

Merchant Types:
├── KIRANA (Grocery)
└── MEDICAL (Pharmacy)

KYC Status:
├── PENDING (Default after onboarding)
├── APPROVED (After admin review)
├── REJECTED (Needs re-upload)
└── EXPIRED (Annual renewal needed)
```

---

## Environment Variable Flow

```
Clerk Dashboard (Get these)
├── NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
├── CLERK_SECRET_KEY
└── CLERK_WEBHOOK_SECRET ← Most important!

                 ↓ (Add to Vercel)

Vercel Environment Variables
├── Stored securely
├── Not in version control
└── Used by deployed Next.js app

                 ↓ (Read by application)

Next.js Application
├── Middleware uses CLERK_SECRET_KEY to verify auth
├── Webhook handler uses CLERK_WEBHOOK_SECRET
├── Server actions use DATABASE_URL
└── Client components use NEXT_PUBLIC_* variables
```

---

## Week 1 vs Week 2 Comparison

```
WEEK 1: AUTO-USER CREATION ✅
┌───────────────────────────────────┐
│ Webhook triggers automatically     │
│ User created in database           │
│ Onboarding form filled manually    │
│ Merchant created                   │
│                                    │
│ Manual steps: Upload license URL   │
│              (no file upload UI)   │
└───────────────────────────────────┘

                    ↓

WEEK 2: FILE UPLOADS + APPROVAL 🔄
┌───────────────────────────────────┐
│ Drag-drop license file upload      │
│ Upload to Cloudflare R2            │
│ Store URL in database              │
│ Admin sees pending KYC             │
│ Approve/Reject buttons             │
│ Email notification sent            │
│ Vendor gets approved email         │
└───────────────────────────────────┘
```

---

## Testing Checklist

```
LOCAL DEVELOPMENT (http://localhost:3000)
├── [ ] npm install (installs svix)
├── [ ] npm run dev (starts server)
├── [ ] Visit /marketplace (should load)
├── [ ] Click Sign In (goes to /sign-in)
├── [ ] Sign up with test email
└── [ ] Check database for new user

PRODUCTION (Vercel)
├── [ ] Webhook URL added to Clerk Dashboard
├── [ ] CLERK_WEBHOOK_SECRET in Vercel env vars
├── [ ] Redeploy triggered
├── [ ] Send test webhook from Clerk
├── [ ] Verify 200 response in Clerk logs
├── [ ] Check Neon database for new user
├── [ ] Sign up with real email
├── [ ] Verify webhook fires
├── [ ] Verify user created in database
├── [ ] Test /onboarding page loads
├── [ ] Complete 3-step wizard
└── [ ] Verify merchant created
```

---

## Success Flow Diagram

```
START: Visit Platform
    │
    ├─► Unauthenticated
    │   └─► See marketplace listings ✓
    │       └─► Click Sign In
    │
    ├─► Authenticated (via Clerk webhook)
    │   ├─► User record created ✓
    │   ├─► Redirect to marketplace
    │   ├─► See vendor console option
    │   │
    │   └─► Go to /onboarding
    │       ├─► Step 1: Store basics
    │       │   └─► Next
    │       │
    │       ├─► Step 2: KYC details
    │       │   └─► Next
    │       │
    │       ├─► Step 3: Confirmation
    │       │   └─► Go to Marketplace
    │       │
    │       └─► Merchant created ✓
    │           └─► User role upgraded ✓
    │
    └─► Success: Vendor dashboard ready
        (KYC pending admin approval)
```

---

**Architecture Version:** 1.0  
**Last Updated:** July 2, 2026  
**Phase:** A Week 1
