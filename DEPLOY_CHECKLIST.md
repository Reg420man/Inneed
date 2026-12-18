# InNeed - Quick Deploy Checklist

## Pre-Deploy (Do Once)

### Accounts
- [ ] Google Play Console ($25) - https://play.google.com/console
- [ ] Expo Account (Free) - https://expo.dev
- [ ] Supabase Account (Free) - https://supabase.com

### Setup
```bash
# 1. Run setup
./scripts/setup-android.sh

# 2. Edit environment
cp .env.example .env
# Fill in your keys

# 3. Configure Supabase
# - Enable Email auth
# - Run SQL for analytics table
# - Deploy edge functions
```

---

## Deploy (Every Time)

### 1. Set Environment
```bash
export SUPABASE_URL=https://your-project.supabase.co
export SUPABASE_ANON_KEY=your-anon-key
export STRIPE_PUBLISHABLE_KEY=pk_live_...
```

### 2. Build & Deploy
```bash
# Preview (testing)
./scripts/deploy-android.sh preview

# Production (Play Store)
./scripts/deploy-android.sh production
```

---

## Play Store Setup (Do Once)

### Service Account
- [ ] Create in Google Cloud Console
- [ ] Download JSON key to `credentials/google-services-key.json`
- [ ] Grant "Release Manager" in Play Console

### App Listing
- [ ] Create app in Play Console
- [ ] Upload 512x512 icon
- [ ] Upload 1024x500 feature graphic
- [ ] Upload 2-8 screenshots
- [ ] Add short description
- [ ] Add full description
- [ ] Add privacy policy URL

### In-App Products
- [ ] Create `boost_24h` - $2.99
- [ ] Create `boost_48h` - $4.99
- [ ] Create `boost_72h` - $7.99
- [ ] Create `pro_monthly` - $9.99/mo subscription

---

## Common Commands

```bash
# Development
npm start

# Preview build
./scripts/deploy-android.sh preview

# Production build
./scripts/deploy-android.sh production

# Submit to Play Store
eas submit --platform android --latest

# Check builds
eas build:list

# View logs
eas build:view
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Build fails | `eas build --clear-cache` |
| TypeScript errors | `npx tsc --noEmit` |
| Secrets not set | `eas secret:create --name NAME --value "value"` |
| Play Store reject | Check privacy policy, data safety form |

---

**Total setup time: ~30 minutes**
**Build time: ~15-20 minutes**
**Play Store review: 1-3 days**