# InNeed - Android Deployment Guide

Deploy your InNeed app to Google Play Store in under 30 minutes.

---

## ⚡ Quick Deploy (5 minutes)

If you've already set up accounts:

```bash
# 1. Set environment variables
export SUPABASE_URL=https://your-project.supabase.co
export SUPABASE_ANON_KEY=your-anon-key
export STRIPE_PUBLISHABLE_KEY=pk_live_...

# 2. Deploy
./scripts/deploy-android.sh production
```

---

## 📋 Prerequisites

| Requirement | Cost | Link |
|-------------|------|------|
| Google Play Console | $25 one-time | [play.google.com/console](https://play.google.com/console) |
| Expo Account | Free | [expo.dev](https://expo.dev) |
| Supabase Account | Free tier | [supabase.com](https://supabase.com) |

---

## 🚀 First-Time Setup (20 minutes)

### Step 1: Install Tools

```bash
# Install Node.js 18+ from https://nodejs.org

# Install EAS CLI
npm install -g eas-cli

# Login to EAS
eas login
```

### Step 2: Configure Environment

```bash
# Copy template
cp .env.example .env

# Edit .env with your values:
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
STRIPE_PUBLISHABLE_KEY=pk_live_...
```

### Step 3: Configure Supabase

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. **Authentication → Providers → Enable Email**
3. **SQL Editor → Run:**

```sql
-- Create analytics events table
CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_name TEXT NOT NULL,
  properties JSONB DEFAULT '{}',
  user_id UUID REFERENCES auth.users(id),
  session_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX idx_analytics_events_name ON analytics_events(event_name);
CREATE INDEX idx_analytics_events_user ON analytics_events(user_id);
CREATE INDEX idx_analytics_events_created ON analytics_events(created_at);
```

### Step 4: Deploy Edge Functions

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link your project
supabase link --project-ref your-project-ref

# Deploy functions
supabase functions deploy send-push-notification
supabase functions deploy get-payment-sheet
supabase functions deploy process-payment-success
```

### Step 5: Set Edge Function Secrets

```bash
supabase secrets set STRIPE_SECRET_KEY=sk_live_xxx
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_xxx
```

---

## 📱 Google Play Console Setup

### Create Service Account

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. **IAM & Admin → Service Accounts**
3. Click **Create Service Account**
4. Name: `play-store-upload`
5. Role: **Service Account User**
6. Click **Done**
7. Click on the service account → **Keys** tab
8. **Add Key → Create new key → JSON**
9. Save as `credentials/google-services-key.json`

### Link to Play Console

1. Go to [Play Console](https://play.google.com/console)
2. **Settings → API access**
3. Link your Google Cloud project
4. Find your service account → Grant **Release Manager** access

### Create App

1. Click **Create app**
2. Fill in:
   - **App name:** InNeed
   - **Default language:** English
   - **App or game:** App
   - **Free or paid:** Free
3. Click **Create**

---

## 🔨 Build & Deploy

### Preview Build (Testing)

```bash
./scripts/deploy-android.sh preview
```

This creates an APK you can install directly on your device.

### Production Build (Play Store)

```bash
./scripts/deploy-android.sh production
```

This creates an AAB (Android App Bundle) for the Play Store.

---

## 📝 Complete Store Listing

### Required Assets

| Asset | Size | Format |
|-------|------|--------|
| App Icon | 512x512 | PNG |
| Feature Graphic | 1024x500 | PNG |
| Phone Screenshots | 16:9 or 9:16 | PNG/JPEG |

### Store Listing Text

**Short Description (80 chars max):**
```
Get help with anything or offer your skills to others in your community.
```

**Full Description:**
```
InNeed connects people who need help with those who can provide it.

Whether you need help moving furniture, fixing a leaky faucet, tutoring, 
or anything else - post your request and find local helpers ready to assist.

Want to earn extra money? Browse requests in your area and offer your help.

Features:
• Post help requests with your budget
• Browse and filter local requests
• Chat securely with helpers/requesters
• Boost your request for more visibility
• Subscribe for premium features
• Safe and secure payment processing

Download InNeed today and join your local helping community!
```

### Configure In-App Products

Go to **Monetization → Products → In-app products:**

| Product ID | Price | Description |
|------------|-------|-------------|
| boost_24h | $2.99 | 24-hour visibility boost |
| boost_48h | $4.99 | 48-hour visibility boost |
| boost_72h | $7.99 | 72-hour visibility boost |

Go to **Monetization → Subscriptions:**

| Product ID | Price | Description |
|------------|-------|-------------|
| pro_monthly | $9.99/mo | Pro membership with unlimited boosts |

---

## ✅ Pre-Launch Checklist

- [ ] Google Play Console account ($25)
- [ ] Service account key created
- [ ] App created in Play Console
- [ ] Store listing completed
- [ ] Privacy policy URL added
- [ ] Screenshots uploaded
- [ ] In-app products configured
- [ ] Supabase edge functions deployed
- [ ] EAS secrets configured
- [ ] Production build successful

---

## 🆘 Troubleshooting

### Build Fails

```bash
# Clear cache and rebuild
eas build --platform android --clear-cache

# Check build logs
eas build:view
```

### Play Store Rejection

Common issues:
- **Missing privacy policy** - Add privacy policy URL
- **Incomplete data safety form** - Complete in Play Console
- **Test account needed** - Provide login credentials in app review

### Stripe Not Working

1. Verify `STRIPE_PUBLISHABLE_KEY` is set in EAS secrets
2. Check edge functions are deployed: `supabase functions list`
3. Verify Google Pay enabled in Stripe Dashboard

---

## 📊 Timeline

| Step | Time |
|------|------|
| Account Setup | 5 min |
| Environment Config | 5 min |
| Play Console Setup | 10 min |
| First Build | 15-20 min |
| Store Listing | 15 min |
| Review | 1-3 days |
| **Total to Launch** | **~1 hour + review** |

---

## 🎯 Quick Commands

```bash
# Development
npm start

# Preview build (APK)
./scripts/deploy-android.sh preview

# Production build (AAB)
./scripts/deploy-android.sh production

# Submit to Play Store
eas submit --platform android --latest

# Check build status
eas build:list

# Install preview on device
eas build:run --platform android
```

---

**Ready to deploy! 🚀**