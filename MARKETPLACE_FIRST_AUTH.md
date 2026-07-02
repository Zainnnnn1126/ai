# Marketplace-First Authentication Flow

## Overview

OmniShelf AI now implements a **marketplace-first** authentication model:

1. **Unauthenticated users** land on `/` → can browse `/marketplace` or sign in
2. **Sign-in only** (no sign-up) via Clerk at `/sign-in`
3. **After sign-in** → automatically redirected to `/marketplace`
4. **Route protection** → middleware blocks direct access to `/admin` and `/vendor` without auth
5. **Sign-up disabled** → `/sign-up` redirects to `/sign-in`

---

## User Journey

```
Home (/) → [Unauthenticated?]
    ├─ YES: Browse Marketplace OR Sign In
    └─ NO: Redirect to /marketplace automatically

Sign In (/sign-in) → [Clerk Auth]
    └─ Success → /marketplace (authenticated)

Marketplace (/marketplace) → [Public access]
    ├─ Browse deals (all users)
    └─ If authenticated + VENDOR_OWNER:
        └─ See "Go to console" button → /vendor

Admin Console (/admin) → [Protected, requires ADMIN role]
Vendor Console (/vendor) → [Protected, requires VENDOR_OWNER/CLERK role]
```

---

## Key Changes

### 1. **New Middleware** (`src/middleware.ts`)
- ✅ Protects `/admin` and `/vendor` routes
- ✅ Redirects signed-in users away from `/sign-in` and `/sign-up`
- ✅ Allows public access to `/` and `/marketplace`

### 2. **Sign-Up Disabled** (`src/app/sign-up/[[...sign-up]]/page.tsx`)
- ✅ Any visit to `/sign-up` redirects to `/sign-in`
- ✅ No sign-up UI visible

### 3. **Home Page Updated** (`src/app/page.tsx`)
- ✅ Authenticated users auto-redirect to `/marketplace`
- ✅ Unauthenticated users see landing page

### 4. **Clerk Configuration** (`.env.local`)
- ✅ `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/marketplace`
- ✅ `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/marketplace` (unused but configured)
- ✅ Sign-up disabled in Clerk Dashboard (optional but recommended)

---

## Configuration Steps

### Step 1: Disable Sign-Up in Clerk Dashboard

1. Go to **https://dashboard.clerk.com**
2. Select your application
3. Go to **User & Authentication** → **Sign up options**
4. **Disable** "Allow users to sign up"
5. Save changes

This ensures users see sign-in only, not sign-up.

### Step 2: Configure Redirect URLs in Clerk

1. In Clerk Dashboard, go to **Paths**
2. Set:
   - **Sign-in URL**: `/sign-in`
   - **After sign-in URL**: `/marketplace` ← Important!
   - **After sign-up URL**: `/marketplace` (still needed internally)

### Step 3: Update `.env.local`

```bash
# Clerk keys
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_xxxxx
CLERK_SECRET_KEY=sk_live_xxxxx

# Clerk redirects - marketplace is default
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/marketplace
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/marketplace

# Database
DATABASE_URL=postgresql://...

# Session
SESSION_SECRET=xxxxx

NODE_ENV=production
```

### Step 4: Test Locally

```bash
npm run dev
# Visit http://localhost:3000
# Click "Browse Clearance Marketplace"
# Try to access http://localhost:3000/admin → should redirect to /sign-in
# Try to sign-in → should redirect to /marketplace
```

---

## Route Protection Summary

| Route | Auth Required | Redirect If Unauth |
|-------|---------------|--------------------|
| `/` | ❌ No | Redirects to `/marketplace` if auth |
| `/marketplace` | ❌ No | - |
| `/sign-in` | ❌ No | Redirects to `/marketplace` if auth |
| `/sign-up` | ❌ No | Always redirects to `/sign-in` |
| `/admin` | ✅ Yes (ADMIN) | Redirects to `/sign-in` |
| `/vendor` | ✅ Yes (VENDOR) | Redirects to `/sign-in` |
| `/login` | ❌ No | Redirects to `/sign-in` |

---

## User Types & Marketplace Access

### 1. **Unauthenticated User**
- ✅ Sees public marketplace
- ✅ Can browse clearance deals
- ✅ Cannot access admin/vendor consoles
- ✅ Must sign in to interact

### 2. **Authenticated Regular User**
- ✅ Sees marketplace (same items as unauthenticated)
- ✅ Can sign out
- ✅ **If VENDOR_OWNER**: Sees "Go to console" banner on marketplace
- ✅ **If ADMIN**: Sees admin console link in nav

### 3. **Vendor Owner**
- ✅ Lands on marketplace after sign-in
- ✅ Can visit `/vendor` from nav or marketplace banner
- ✅ Manages own inventory, KYC, compliance

### 4. **Platform Admin**
- ✅ Lands on marketplace after sign-in
- ✅ Can visit `/admin` from nav
- ✅ Manages vendors, KYC, compliance settings

---

## Future Enhancements

1. **Marketplace User Profiles**
   - Authenticated users can save favorites
   - Order history tracking
   - Wishlist management

2. **Checkout Flow**
   - Requires authentication
   - Creates orders in database
   - Integrates with vendor delivery

3. **Vendor Onboarding**
   - After first sign-in: guided KYC form
   - Redirect to onboarding if `kycStatus === "PENDING"`
   - Only show vendor console after onboarding

4. **Two-Factor Authentication**
   - Optional MFA via Clerk
   - SMS/Email confirmation for high-risk actions

---

## Troubleshooting

### Issue: Users not redirecting to marketplace after sign-in

**Solution:**
1. Check Clerk Dashboard → Paths → "After sign-in URL" is `/marketplace`
2. Clear browser cookies and cache
3. Verify `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` is set in `.env.local`

### Issue: Sign-up page still shows

**Solution:**
1. Disable sign-up in Clerk Dashboard (User & Authentication → Sign up options)
2. Clear Clerk cache: `rm -rf .clerk/`
3. Restart dev server: `npm run dev`

### Issue: Cannot access `/admin` or `/vendor`

**Solution:**
1. This is expected if not authenticated — sign in first
2. Check your role in Clerk Dashboard → Users → select user → scroll to "role" attribute
3. If role is missing, create custom attribute in Clerk (see Role-Based Access section)

---

## Database Schema for New Users

When users sign up through Clerk, a user record should be created:

```typescript
// src/db/schema.ts - users table
users {
  id: string;              // Clerk user_id
  name: string;            // From Clerk profile
  email: string;           // From Clerk profile (unique)
  phone: string | null;    // From Clerk profile (if available)
  role: "ADMIN" | "VENDOR_OWNER" | "VENDOR_CLERK"; // Custom claim
  merchantId: string | null; // Links to merchant they work for
  accessLevel: "SCAN_ONLY" | "BILLING" | "FULL" | null;
  passkeyEnabled: boolean;
  lastLogin: timestamp;
  createdAt: timestamp;
}
```

**Note:** Currently, user records must be created manually or via admin onboarding. Consider adding a Clerk webhook to auto-create user records on sign-up.

---

## Security Checklist

- ✅ Sign-up disabled
- ✅ Protected routes have middleware enforcement
- ✅ Marketplace is public (for discoverability)
- ✅ Admin/Vendor consoles require authentication + role
- ✅ Session cookies are HTTP-only and signed
- ✅ Clerk manages identity; database manages roles/permissions

---

## Support

For issues or questions:
1. Check [SETUP_CLERK_NEON.md](./SETUP_CLERK_NEON.md) for Clerk setup
2. Review this guide for routing details
3. Check [Clerk Docs](https://clerk.com/docs) for authentication questions
