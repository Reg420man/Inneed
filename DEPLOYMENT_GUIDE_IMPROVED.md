# InNeed App - Complete Deployment Guide

A comprehensive guide for deploying your InNeed community help app to production.

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Quick Start](#quick-start)
3. [Environment Setup](#environment-setup)
4. [Development Workflow](#development-workflow)
5. [Building for Production](#building-for-production)
6. [App Store Submission](#app-store-submission)
7. [Post-Deployment](#post-deployment)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Accounts

| Service | Purpose | Cost | Link |
|---------|---------|------|------|
| Google Play Console | Android distribution | $25 one-time | [play.google.com/console](https://play.google.com/console) |
| Apple Developer | iOS distribution | $99/year | [developer.apple.com](https://developer.apple.com) |
| Expo Account | Build & deployment | Free tier | [expo.dev](https://expo.dev) |
| Supabase | Backend & database | Free tier | [supabase.com](https://supabase.com) |
| Stripe | Payments | Transaction fees | [stripe.com](https://stripe.com) |

### Required Software

- **Node.js** 18+ ([Download](https://nodejs.org))
- **Git** ([Download](https://git-scm.com))
- **Watchman** (macOS: `brew install watchman`)

---

## Quick Start

```bash
# 1. Clone and setup
git clone <your-repo>
cd inneed-app
./scripts/setup.sh

# 2. Configure environment
cp .env.example .env
# Edit .env with your values

# 3. Start development
npm start

# 4. Build for preview
eas build --platform android --profile preview
```

---

## Environment Setup

### 1. Configure Environment Variables

```bash
# Copy template
cp .env.example .env

# Required variables to set:
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
STRIPE_PUBLISHABLE_KEY=pk_live_...
```

### 2. Configure EAS Secrets

```bash
# Set secrets for production builds
eas secret:create --name SUPABASE_URL --value "your-url"
eas secret:create --name SUPABASE_ANON_KEY --value "your-key"
eas secret:create --name STRIPE_PUBLISHABLE_KEY --value "pk_live_xxx"
```

### 3. Configure Supabase

#### Enable Email Authentication
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Navigate to **Authentication → Providers**
3. Enable **Email** provider
4. Configure email templates (optional)

#### Enable Google OAuth (Recommended)
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create/select project
3. Enable **Google Sign-In API**
4. Create OAuth 2.0 credentials (Android/iOS)
5. Add redirect URI: `https://YOUR_PROJECT.supabase.co/auth/v1/callback`
6. In Supabase, add Client ID and Secret

#### Deploy Edge Functions
```bash
supabase functions deploy send-push-notification
supabase functions deploy get-payment-sheet
supabase functions deploy get-subscription-sheet
supabase functions deploy process-payment-success
supabase functions deploy cancel-subscription
```

#### Set Edge Function Secrets
```bash
supabase secrets set STRIPE_SECRET_KEY=sk_live_xxx
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_xxx
```

---

## Development Workflow

### Running Locally

```bash
# Start Expo development server
npm start

# Run on specific platform
npm run android
npm run ios
npm run web
```

### Testing Builds

```bash
# Development build (includes debugging)
eas build --profile development --platform android

# Preview build (production-like, for testing)
eas build --profile preview --platform android

# Install on device
adb install build-xxx.apk
```

### Code Quality Checks

```bash
# TypeScript check
npx tsc --noEmit

# Lint
npx eslint . --ext .ts,.tsx

# Format
npx prettier --write .
```

---

## Building for Production

### Android

#### Step 1: Create Service Account
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. **IAM & Admin → Service Accounts**
3. Create service account: `play-store-upload`
4. Grant role: **Service Account User**
5. Create JSON key
6. Save as `credentials/google-services-key.json`

#### Step 2: Link to Play Console
1. Go to [Play Console](https://play.google.com/console)
2. **Settings → API access**
3. Link Google Cloud project
4. Grant **Release Manager** access to service account

#### Step 3: Build Production AAB
```bash
# Build Android App Bundle
eas build --platform android --profile production

# Or use the deploy script
./scripts/deploy.sh production android
```

### iOS

#### Step 1: App Store Connect Setup
1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Create new app with bundle ID
3. Fill in app information

#### Step 2: Create API Key
1. **Users and Access → Keys**
2. Create key with **App Manager** role
3. Download `.p8` file
4. Save as `credentials/AuthKey_XXXXXXXXXX.p8`

#### Step 3: Update eas.json
```json
{
  "submit": {
    "production": {
      "ios": {
        "ascAppId": "1234567890",
        "ascApiKeyPath": "./credentials/AuthKey_XXXXXXXXXX.p8",
        "ascApiKeyIssuerId": "YOUR_ISSUER_ID",
        "ascApiKeyId": "YOUR_KEY_ID"
      }
    }
  }
}
```

#### Step 4: Build
```bash
eas build --platform ios --profile production
```

---

## App Store Submission

### Google Play Store

#### Create App Listing

**Required Assets:**
| Asset | Size | Format |
|-------|------|--------|
| App Icon | 512x512 | PNG |
| Feature Graphic | 1024x500 | PNG |
| Screenshots | Various | PNG/JPEG |
| Short Description | ≤80 chars | Text |
| Full Description | ≤4000 chars | Text |

**Store Listing Checklist:**
- [ ] App name and description
- [ ] Screenshots (phone + tablet)
- [ ] Privacy policy URL
- [ ] Content rating questionnaire
- [ ] Data safety form
- [ ] Target audience settings

#### Configure In-App Products

**One-time Purchases:**
| Product ID | Price | Description |
|------------|-------|-------------|
| boost_24h | $2.99 | 24-hour visibility boost |
| boost_48h | $4.99 | 48-hour visibility boost |
| boost_72h | $7.99 | 72-hour visibility boost |

**Subscriptions:**
| Product ID | Price | Description |
|------------|-------|-------------|
| pro_monthly | $9.99/mo | Pro membership |
| business_monthly | $29.99/mo | Business membership |

### Apple App Store

#### App Information
- **Name:** InNeed
- **Subtitle:** Get help, offer help
- **Category:** Lifestyle
- **Price:** Free with In-App Purchases

#### App Review Information
- **Demo Account:** Provide test credentials
- **Notes:** Explain app functionality
- **Contact:** Your contact information

---

## Post-Deployment

### Monitoring

#### Set Up Analytics
```typescript
// Track key events
trackEvent('request_created', { category: 'home' });
trackEvent('offer_sent', { price: 50 });
trackEvent('premium_subscribed', { plan: 'monthly' });
```

#### Error Tracking
- Integrate Sentry for crash reporting
- Monitor Supabase logs
- Set up alerts for edge function failures

### Updates

```bash
# Publish OTA update
 eas update --branch production --message "Bug fixes"

# Check update status
 eas update:list
```

### Performance Monitoring

Key metrics to track:
- App launch time
- Screen load times
- API response times
- Crash rates
- User retention

---

## Troubleshooting

### Build Failures

```bash
# Clear cache and rebuild
eas build --platform android --clear-cache

# Check build logs
eas build:view

# Local debugging
expo start --android
```

### Common Issues

| Issue | Solution |
|-------|----------|
| `SUPABASE_URL not set` | Check EAS secrets |
| Stripe payments fail | Verify publishable key |
| Push notifications don't work | Check FCM/APNS credentials |
| App crashes on launch | Review crash logs in Play Console |
| OTA updates fail | Check runtime version |

### Getting Help

- [Expo Documentation](https://docs.expo.dev)
- [Supabase Documentation](https://supabase.com/docs)
- [Stripe Documentation](https://stripe.com/docs)
- [Expo Discord](https://chat.expo.dev)

---

## Revenue Projections

Based on similar community apps with 1,000-5,000 active users:

| Revenue Stream | Monthly Potential |
|----------------|-------------------|
| Boosted Listings | $500 - $2,000 |
| Premium Subscriptions | $2,000 - $10,000 |
| Transaction Fees (5%) | $500 - $2,500 |
| **Total Potential** | **$3,000 - $14,500** |

---

## Security Checklist

- [ ] Environment variables in EAS secrets
- [ ] Supabase RLS policies configured
- [ ] Stripe webhook signatures verified
- [ ] Input validation on all forms
- [ ] Rate limiting on API endpoints
- [ ] HTTPS only for API calls
- [ ] Sensitive data encrypted at rest

---

## Timeline Estimates

| Phase | Duration |
|-------|----------|
| Account Setup | 1-2 days |
| Environment Configuration | 1 day |
| First Build | 15-30 minutes |
| Store Listing | 2-4 hours |
| App Review | 3-7 days (Android), 1-3 days (iOS) |
| **Total to Launch** | **1-2 weeks** |

---

**Good luck with your launch! 🚀**

For questions or issues, refer to the documentation links above or contact support.
