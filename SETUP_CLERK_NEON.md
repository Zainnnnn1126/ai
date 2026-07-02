# OmniShelf AI - Clerk + Neon Setup Guide

This guide walks you through setting up **Clerk** for authentication and **Neon** for the PostgreSQL database to make your application production-ready.

## Prerequisites

- A [Clerk](https://clerk.com) account
- A [Neon](https://neon.tech) account
- Node.js 18+ and npm/yarn installed

---

## Step 1: Set Up Neon Database

### 1.1 Create a Neon Project

1. Go to [https://console.neon.tech](https://console.neon.tech)
2. Sign up or log in
3. Click **"Create a new project"**
4. Name it (e.g., `omnishelf-ai`)
5. Choose PostgreSQL version (latest recommended)
6. Click **Create**

### 1.2 Get Your Connection String

1. In your Neon project, go to **Connection string** tab
2. Select **Node.js** as the driver
3. Copy the connection string (looks like: `postgresql://user:password@ep-xxx.us-east-1.neon.tech/dbname?sslmode=require`)

### 1.3 Create Tables with Drizzle

1. Add your DATABASE_URL to `.env.local`:
   ```bash
   DATABASE_URL=postgresql://user:password@ep-xxx.us-east-1.neon.tech/dbname?sslmode=require
   ```

2. Run migrations:
   ```bash
   npx drizzle-kit push
   ```

   This creates all the required tables in your Neon database.

---

## Step 2: Set Up Clerk Authentication

### 2.1 Create a Clerk Application

1. Go to [https://dashboard.clerk.com](https://dashboard.clerk.com)
2. Sign up or log in
3. Click **"Create application"**
4. Name it (e.g., `OmniShelf AI`)
5. Choose your authentication methods (Email/Phone/Google/etc.)
6. Click **Create**

### 2.2 Get Your Clerk API Keys

1. In your Clerk dashboard, go to **API Keys** (or **Credentials**)
2. Copy:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`

### 2.3 Configure Allowed URLs

In your Clerk dashboard:

1. Go to **Settings** → **URLs**
2. Add your development URL: `http://localhost:3000`
3. Add your production URL (e.g., `https://yourdomain.com`)
4. Set **Sign-in URL**: `/sign-in`
5. Set **Sign-up URL**: `/sign-up`

---

## Step 3: Update Environment Variables

Create a `.env.local` file in your project root:

```bash
# Database (Neon)
DATABASE_URL=postgresql://user:password@ep-xxx.us-east-1.neon.tech/dbname?sslmode=require

# Clerk Keys
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_xxxxx
CLERK_SECRET_KEY=sk_live_xxxxx

# Clerk Redirect URLs
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/

# Session Security (generate with: openssl rand -hex 32)
SESSION_SECRET=your_random_session_secret_here

# Environment
NODE_ENV=production
```

**Never commit `.env.local` to git!** Add it to `.gitignore`.

---

## Step 4: Disable Demo Data Seeding

Demo data is automatically disabled in production. The `.env` file's `NODE_ENV=production` ensures demo accounts won't be created on first run.

### Check Current Settings

- **Development** (`NODE_ENV=development`): Demo data seeds automatically
- **Production** (`NODE_ENV=production`): Demo data seeding is disabled

---

## Step 5: Deploy to Vercel (Recommended)

### 5.1 Connect GitHub Repository

1. Push your code to GitHub
2. Go to [https://vercel.com](https://vercel.com)
3. Click **"Add New"** → **"Project"**
4. Select your repository
5. Click **Import**

### 5.2 Set Environment Variables

1. In Vercel, go to **Settings** → **Environment Variables**
2. Add your environment variables:
   - `DATABASE_URL`
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
   - `SESSION_SECRET`
   - `NODE_ENV=production`

### 5.3 Deploy

1. Click **Deploy**
2. Wait for deployment to complete
3. Your app is now live at `https://your-project.vercel.app`

---

## Step 6: Update Clerk Production Settings

After deploying to Vercel:

1. Go to Clerk Dashboard → **Settings** → **URLs**
2. Add your Vercel production URL (e.g., `https://your-project.vercel.app`)
3. Update redirect URLs to point to production

---

## Testing the Setup

### Local Testing
```bash
npm run dev
# Visit http://localhost:3000
```

### Production Testing
1. Visit your Vercel deployment URL
2. Test sign-up/sign-in with Clerk
3. Verify data is stored in Neon
4. Confirm no demo data is auto-seeded

---

## Troubleshooting

### Database Connection Issues
- **Error**: `ECONNREFUSED` or timeout
  - Verify DATABASE_URL format (must include `?sslmode=require`)
  - Check Neon project is running
  - Ensure IP whitelist allows your connection

### Clerk Issues
- **Error**: `Missing or invalid Clerk API key`
  - Verify keys are in `.env.local`
  - Check keys match your Clerk app
  - Restart dev server after updating env vars

### Demo Data Still Appearing
- Verify `NODE_ENV=production` is set in Vercel
- Check `.env.local` has correct NODE_ENV value

---

## Useful Commands

```bash
# Push schema changes to Neon
npx drizzle-kit push

# Generate migrations
npx drizzle-kit generate

# Open Drizzle Studio (local DB explorer)
npx drizzle-kit studio
```

---

## Next Steps

1. ✅ Connect Clerk authentication
2. ✅ Connect Neon database
3. ✅ Disable demo seeding
4. 🔄 Integrate real user data (sync from Clerk)
5. 🔄 Set up role-based access control (RBAC) with Clerk
6. 🔄 Configure compliance rules for production

---

## Support

- **Clerk Docs**: https://clerk.com/docs
- **Neon Docs**: https://neon.tech/docs
- **Drizzle Docs**: https://orm.drizzle.team
