# Phase A Week 1: Clerk Webhook Setup Guide

## Overview

This guide walks you through setting up real vendor signups using Clerk webhooks. New users are automatically created in the database when they sign up through Clerk.

**What happens:**
1. User signs up via Clerk (/sign-in)
2. Clerk sends webhook event to your server
3. Your server verifies the webhook signature
4. User record created automatically in database
5. User redirected to onboarding flow

---

## Step 1: Get Webhook Signing Secret from Clerk Dashboard

### Option A: Using Clerk Dashboard

1. Go to [https://dashboard.clerk.com](https://dashboard.clerk.com)
2. Sign in to your account
3. Select your application (OmniShelf)
4. Go to **Webhooks** in the left sidebar
5. Click **+ Create Endpoint**
6. Fill in:
   - **Endpoint URL:** `https://your-domain.vercel.app/api/webhooks/clerk`
   - **Events:** Select:
     - ✓ user.created
     - ✓ user.updated
     - (Optional) user.deleted
7. Click **Create Endpoint**
8. You'll see the signing secret - **copy it** (starts with `whsec_`)

### Option B: Using Clerk CLI (Advanced)

```bash
# Install Clerk CLI
npm install -g @clerk/cli

# List your environments
clerk env list

# Get webhook secret programmatically
clerk webhooks get
```

---

## Step 2: Add Webhook Secret to Environment Variables

### For Local Development

1. Create `.env.local` in project root:
```bash
# Copy from .env.example
CLERK_WEBHOOK_SECRET=whsec_your_secret_here
```

2. Restart dev server:
```bash
npm run dev
```

### For Production (Vercel)

1. Go to [https://vercel.com](https://vercel.com)
2. Select your project (omnishelf-ai-architecture-blueprint)
3. Go to **Settings → Environment Variables**
4. Click **Add New**
5. Key: `CLERK_WEBHOOK_SECRET`
6. Value: `whsec_xxx...` (paste from Clerk Dashboard)
7. Environments: Select **Production** (or all)
8. Click **Save**
9. Trigger a redeploy:
   - Go to **Deployments** → Click **Redeploy** on latest deployment

---

## Step 3: Verify Webhook Implementation

The webhook handler is already implemented at:
- `src/app/api/webhooks/clerk/route.ts`

**What it does:**
- ✅ Verifies webhook signature (prevents spoofing)
- ✅ Listens for `user.created` events
- ✅ Extracts user data from Clerk
- ✅ Creates user record in Neon database
- ✅ Sets default role to `VENDOR_CLERK`
- ✅ Handles `user.updated` events (syncs profile changes)
- ✅ Logs all events for debugging

**Code location:** [src/app/api/webhooks/clerk/route.ts](src/app/api/webhooks/clerk/route.ts)

---

## Step 4: Install svix (Local Development)

Run in your terminal:

```bash
npm install svix
```

This is already added to `package.json`, so:

```bash
npm install  # Install all dependencies
```

---

## Step 5: Test the Webhook (Local Development)

### Using Clerk Testing Tools

1. Go to Clerk Dashboard → **Webhooks** → Select your endpoint
2. Click **Testing** tab
3. Click **Send Sample** to trigger a test event
4. Check your terminal for webhook logs

**Expected output:**
```
POST /api/webhooks/clerk 200
✓ User created: user_2abc... (John Doe)
```

### Using curl (Advanced)

```bash
# Get your webhook secret
WEBHOOK_SECRET="whsec_xxx"

# Create test payload
BODY='{"type":"user.created","data":{"id":"user_test123","first_name":"John","last_name":"Doe","email_addresses":[{"email_address":"john@test.com"}],"phone_numbers":[{"phone_number":"+919876543210"}]}}'

# Sign the payload (requires svix CLI)
# See: https://docs.svix.com/webhooks/signing

# Send to local server
curl -X POST http://localhost:3000/api/webhooks/clerk \
  -H "Content-Type: application/json" \
  -H "svix-id: test_123" \
  -H "svix-timestamp: $(date +%s)" \
  -d "$BODY"
```

---

## Step 6: Test the Full Flow (Production)

### Test Signup → Database Entry

1. **Go to your production domain:** `https://your-domain.vercel.app`
2. **Click Sign In**
3. **Sign up with a test email:**
   - Email: `test+week1@example.com`
   - Password: `Test123!@#`
4. **After signup, check two things:**

#### Check 1: Clerk Dashboard Webhooks

1. Go to Clerk Dashboard → **Webhooks** → Select your endpoint
2. Click **Logs** or **Endpoint Logs**
3. You should see `user.created` event with status `✓ 200`

**Expected response:**
```json
{
  "type": "user.created",
  "data": {
    "id": "user_xxx",
    "first_name": "Test",
    "email_addresses": [{"email_address": "test+week1@example.com"}]
  }
}
```

#### Check 2: Neon Database

1. Go to [https://console.neon.tech](https://console.neon.tech)
2. Select your project (OmniShelf)
3. Click **SQL Editor**
4. Run query:
```sql
SELECT id, name, email, phone, role FROM users 
WHERE email = 'test+week1@example.com' 
LIMIT 1;
```

**Expected result:**
```
id        | name     | email                      | phone | role
----------|----------|---------------------------|-------|----------
user_xxx  | Test     | test+week1@example.com    | null  | VENDOR_CLERK
```

---

## Step 7: Verify Onboarding Redirect

### Configuration

The sign-up callback is already configured in `.env.example`:

```env
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/onboarding
```

### Test Flow

1. **Sign up as new user** → Redirected to `/sign-in` (Clerk default)
2. **After authentication** → Auto-redirect to `/marketplace`
3. **Check database** → User record created ✓

**Note:** Clerk sign-up redirect happens AFTER verification. Currently:
- Sign-up → Clerk auth → Marketplace
- Then manually navigate to `/onboarding` or update Clerk sign-up page

---

## Step 8: Next Steps (Week 2)

After confirming webhook works:

1. **Enhance Clerk sign-up experience:**
   - Add phone number field during signup
   - Collect store type preference
   - Redirect to `/onboarding` instead of marketplace

2. **Complete store onboarding:**
   - `src/app/onboarding/page.tsx` (already created)
   - Full 3-step wizard implemented
   - Creates merchant record + links user

3. **Test full flow:**
   - Sign up → Webhook creates user ✓
   - Redirect to onboarding → Create store ✓
   - Merchant created in database ✓
   - User role changed to VENDOR_OWNER ✓

---

## Troubleshooting

### Webhook Not Firing

**Problem:** Sign up but no webhook event in Clerk Dashboard

**Solutions:**
1. **Check webhook URL is correct:**
   - Should be: `https://your-vercel-domain.vercel.app/api/webhooks/clerk`
   - Not: `http://localhost:3000/api/webhooks/clerk` (localhost won't work)

2. **Check database connection:**
   ```sql
   -- In Neon console
   SELECT COUNT(*) FROM users;
   ```

3. **Check Vercel logs:**
   - Go to Vercel → Your Project → **Logs** → **Runtime Logs**
   - Look for POST /api/webhooks/clerk errors

4. **Verify webhook secret:**
   - `echo $CLERK_WEBHOOK_SECRET` (should not be empty)
   - Should match exactly what's in Clerk Dashboard

### Webhook Verification Failed

**Error:** `Invalid signature` or `Webhook signature verification failed`

**Solutions:**
1. **Secret mismatch:**
   - Copy webhook secret EXACTLY from Clerk Dashboard
   - No extra spaces or characters
   - Paste into Vercel env vars
   - Redeploy Vercel

2. **Clock skew:**
   - Svix verifies timestamp within 5 minutes
   - Check server clock is synchronized
   - Usually not an issue on Vercel

### User Not Created in Database

**Error:** Webhook fires (200 response) but no database entry

**Solutions:**
1. **Check database connection:**
   ```bash
   # In Vercel logs, look for database errors
   # DATABASE_URL might be empty or incorrect
   ```

2. **Check user already exists:**
   ```sql
   SELECT * FROM users WHERE id = 'user_xxx';
   ```

3. **Check Neon database status:**
   - Go to https://console.neon.tech
   - Check for connection limit errors
   - Check for storage quota errors

4. **Increase Neon auto-scaling:**
   - Settings → Connection Pooling → Increase limit

### Redirect Not Working

**Problem:** Sign-up works but user not redirected to marketplace

**Solution:** This is expected Clerk behavior:
- After signup verification, user lands on your app
- Middleware redirects to `/marketplace`
- Currently working as designed

---

## Success Checklist

- [ ] Webhook secret copied from Clerk Dashboard
- [ ] `CLERK_WEBHOOK_SECRET` added to Vercel env vars
- [ ] `svix` added to package.json
- [ ] `npm install` run locally
- [ ] Webhook URL verified in Clerk Dashboard
- [ ] Test webhook sent from Clerk Dashboard
- [ ] User created in Neon database
- [ ] User role set to `VENDOR_CLERK`
- [ ] Full signup flow tested end-to-end
- [ ] No errors in Vercel logs

---

## Next Week Plan

After webhook is confirmed working:

### Week 2: Store Creation Wizard
- [ ] Test `/onboarding` page loads
- [ ] Complete 3-step form (basics → KYC → confirmation)
- [ ] Verify merchant created in database
- [ ] Verify user role changed to `VENDOR_OWNER`
- [ ] Test redirect to marketplace
- [ ] Test with 5 different vendors

### Success Metric
- 5+ vendors successfully completed onboarding
- All have merchant records in database
- All have role VENDOR_OWNER

---

## Reference

**Clerk Docs:**
- [Clerk Webhooks](https://clerk.com/docs/webhooks)
- [Webhook Events](https://clerk.com/docs/webhooks/events)
- [Svix Verification](https://docs.svix.com/webhooks/signing)

**Files Created/Modified:**
- ✅ `src/app/api/webhooks/clerk/route.ts` - Webhook handler
- ✅ `src/lib/store-actions.ts` - Merchant creation actions
- ✅ `src/app/onboarding/page.tsx` - Onboarding wizard
- ✅ `src/middleware.ts` - Route protection
- ✅ `.env.example` - Environment variables
- ✅ `package.json` - Added svix dependency

**Next Files for Week 2:**
- `src/app/api/upload/route.ts` - File upload handler
- `src/components/FileUpload.tsx` - Upload component

---

## Support

Questions? Check:
1. [Clerk Documentation](https://clerk.com/docs)
2. [Neon Documentation](https://neon.tech/docs)
3. [Next.js Documentation](https://nextjs.org/docs)
4. Vercel Logs: https://vercel.com/dashboard → Your Project → Logs

**Last Updated:** July 2, 2026
