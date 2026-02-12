# Stripe Setup Guide

Complete guide to configure Stripe for the News Aggregator SaaS.

## Prerequisites

- Stripe account (https://dashboard.stripe.com)
- Access to this project's environment variables
- Admin access to deploy webhook endpoints

---

## Step 1: Create Subscription Products

### 1.1 Navigate to Products
1. Go to [Stripe Dashboard](https://dashboard.stripe.com)
2. Make sure you're in **Test Mode** (toggle in top-right)
3. Click **Products** in left sidebar
4. Click **+ Add product**

### 1.2 Create Starter Tier Product

**Product Details:**
- **Name:** `Starter Plan`
- **Description:** `Autopilot for your top priority - 5 trackers, 1 daily + 4 weekly briefings, 300 Flex Credits/month`
- **Image:** (optional)

**Pricing:**
- **Pricing model:** `Standard pricing`
- **Price:** `7.99`
- **Currency:** `USD`
- **Billing period:** `Monthly`
- **Payment behavior:** `Charge automatically`

**After creation:**
- Copy the **Price ID** (looks like `price_1Abc123...`)
- Save it as `STRIPE_STARTER_PRICE_ID`

### 1.3 Create Pro Tier Product

**Product Details:**
- **Name:** `Pro Plan`
- **Description:** `Your daily research stack - 25 trackers, 5 daily + 20 weekly briefings, 1,500 Flex Credits/month`

**Pricing:**
- **Price:** `19.99`
- **Currency:** `USD`
- **Billing period:** `Monthly`

**After creation:**
- Copy the **Price ID**
- Save it as `STRIPE_PRO_PRICE_ID`

### 1.4 Create Business Tier Product

**Product Details:**
- **Name:** `Business Plan`
- **Description:** `Team intelligence at scale - 100 trackers, 15 daily + 85 weekly briefings, 5,000 Flex Credits/month`

**Pricing:**
- **Price:** `49.99`
- **Currency:** `USD`
- **Billing period:** `Monthly`

**After creation:**
- Copy the **Price ID**
- Save it as `STRIPE_BUSINESS_PRICE_ID`

---

## Step 2: Get API Keys

### 2.1 Publishable Key
1. Go to **Developers** → **API keys**
2. Find **Publishable key** (starts with `pk_test_...`)
3. Click **Reveal test key**
4. Copy and save as `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`

### 2.2 Secret Key
1. In same page, find **Secret key** (starts with `sk_test_...`)
2. Click **Reveal test key**
3. **⚠️ IMPORTANT:** Keep this secret! Never commit to git
4. Copy and save as `STRIPE_SECRET_KEY`

---

## Step 3: Configure Webhooks

Webhooks allow Stripe to notify your app about subscription events.

### 3.1 Add Webhook Endpoint (Development)

For local development using Stripe CLI:

1. **Install Stripe CLI:**
   ```bash
   # macOS
   brew install stripe/stripe-cli/stripe

   # Or download from: https://stripe.com/docs/stripe-cli
   ```

2. **Login to Stripe:**
   ```bash
   stripe login
   ```

3. **Forward webhooks to local server:**
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

4. **Copy the webhook signing secret** (starts with `whsec_...`)
   - Save as `STRIPE_WEBHOOK_SECRET`

### 3.2 Add Webhook Endpoint (Production)

1. Go to **Developers** → **Webhooks**
2. Click **+ Add endpoint**
3. **Endpoint URL:** `https://yourdomain.com/api/webhooks/stripe`
4. **Description:** `Production webhook for subscription management`
5. **Events to listen to:**
   - Click **Select events**
   - Search and select:
     - ✅ `checkout.session.completed`
     - ✅ `customer.subscription.updated`
     - ✅ `customer.subscription.deleted`
   - Click **Add events**
6. Click **Add endpoint**
7. Copy the **Signing secret** (starts with `whsec_...`)
8. Save as `STRIPE_WEBHOOK_SECRET` in production environment

---

## Step 4: Configure Customer Portal

The Customer Portal lets users manage their subscriptions.

### 4.1 Enable Portal
1. Go to **Settings** → **Billing** → **Customer portal**
2. Click **Activate test link** (for test mode)

### 4.2 Configure Portal Settings

**Features to enable:**
- ✅ **Update payment method**
- ✅ **View invoices**
- ✅ **Cancel subscription**
- ✅ **Update subscription** (allow upgrades/downgrades)

**Subscription cancellation:**
- ☑️ Allow customers to cancel subscriptions
- **Cancellation behavior:** `At the end of billing period` (recommended)
- Optional: Add cancellation survey

**Invoice history:**
- ✅ Show invoice history

**Business information:**
- Add your business name
- Add support email
- Add terms of service URL (optional)
- Add privacy policy URL (optional)

Click **Save**

---

## Step 5: Update Environment Variables

### 5.1 Development (.env.local)

Add these to your `.env.local` file:

```env
# Stripe Payment Processing (Test Mode)
STRIPE_SECRET_KEY=sk_test_51Abc123...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_51Abc123...
STRIPE_WEBHOOK_SECRET=whsec_...

# Stripe Price IDs
STRIPE_STARTER_PRICE_ID=price_1Abc123...
STRIPE_PRO_PRICE_ID=price_1Def456...
STRIPE_BUSINESS_PRICE_ID=price_1Ghi789...

# App URL (for Stripe redirects)
NEXT_PUBLIC_URL=http://localhost:3000
```

### 5.2 Production

In your production environment (Vercel, Railway, etc.), add:

```env
# Use LIVE keys (sk_live_... and pk_live_...)
STRIPE_SECRET_KEY=sk_live_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_... (from production webhook)

# Production price IDs (create in live mode)
STRIPE_STARTER_PRICE_ID=price_...
STRIPE_PRO_PRICE_ID=price_...
STRIPE_BUSINESS_PRICE_ID=price_...

# Production URL
NEXT_PUBLIC_URL=https://yourdomain.com
```

---

## Step 6: Test the Integration

### 6.1 Start Development Environment

```bash
# Terminal 1: Start Next.js
pnpm dev

# Terminal 2: Forward Stripe webhooks
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

### 6.2 Test Checkout Flow

1. Navigate to `http://localhost:3000/pricing`
2. Click **Upgrade to Starter**
3. Use Stripe test card:
   - **Card number:** `4242 4242 4242 4242`
   - **Expiry:** Any future date (e.g., `12/34`)
   - **CVC:** Any 3 digits (e.g., `123`)
   - **ZIP:** Any 5 digits (e.g., `12345`)
4. Complete checkout
5. Verify redirect to `/settings?upgrade_success=true`
6. Check Terminal 2 for webhook event
7. Verify in `/settings` that tier is now **Starter**

### 6.3 Test Subscription Management

1. Go to `http://localhost:3000/settings`
2. Click **Manage Subscription**
3. Verify Stripe portal opens
4. Test updating payment method (use another test card)
5. Test canceling subscription
6. Verify webhook triggers on cancellation
7. Check that tier downgrades to **Free**

### 6.4 Verify Database Changes

```bash
# Connect to database
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres

# Check profile was updated
SELECT
  subscription_tier,
  stripe_customer_id,
  stripe_subscription_id,
  daily_slots,
  weekly_slots,
  flex_credits_remaining,
  flex_credits_monthly_allowance
FROM profiles
LIMIT 5;
```

Should show:
- `subscription_tier`: `starter` (or `pro`/`business`)
- `stripe_customer_id`: `cus_...`
- `stripe_subscription_id`: `sub_...`
- Slots and credits provisioned according to tier

---

## Step 7: Go Live Checklist

When ready to accept real payments:

### 7.1 Switch to Live Mode
1. In Stripe Dashboard, toggle to **Live Mode**
2. Repeat steps 1-4 in live mode
3. Create live products and prices
4. Configure live webhook endpoint
5. Get live API keys

### 7.2 Update Production Environment
- Replace all `sk_test_` and `pk_test_` keys with live keys
- Update `STRIPE_WEBHOOK_SECRET` with live webhook secret
- Update price IDs with live price IDs

### 7.3 Verify Production
- Test with real credit card (will be charged!)
- Verify webhooks are received
- Check database updates
- Test subscription management portal

### 7.4 Business Setup
- Verify business information in Stripe
- Enable payout schedule
- Connect bank account
- Review tax settings
- Set up email receipts

---

## Troubleshooting

### Webhook Not Receiving Events

**Check:**
1. Is `stripe listen` running? (development)
2. Is webhook endpoint URL correct? (production)
3. Is webhook signing secret correct in `.env.local`?
4. Check webhook logs in Stripe Dashboard → Developers → Webhooks

**Test webhook manually:**
```bash
stripe trigger checkout.session.completed
```

### Checkout Session Not Creating

**Check:**
1. Is `STRIPE_SECRET_KEY` correct?
2. Are price IDs correct?
3. Check browser console for errors
4. Check server logs for API errors

**Debug:**
```bash
# View Stripe API logs
stripe logs tail
```

### Tier Not Provisioning

**Check:**
1. Did webhook fire? (check Terminal 2)
2. Did webhook signature verify? (check server logs)
3. Is user profile being found in database?
4. Check `getTierLimits()` is returning correct values

**Manual verification:**
```bash
# Check webhook event details
stripe events list --limit 5
stripe events retrieve evt_...
```

---

## Test Cards

Use these for testing different scenarios:

| Scenario | Card Number | CVC | Date |
|----------|-------------|-----|------|
| Success | 4242 4242 4242 4242 | Any 3 digits | Any future |
| Decline | 4000 0000 0000 0002 | Any 3 digits | Any future |
| Insufficient funds | 4000 0000 0000 9995 | Any 3 digits | Any future |
| Expired card | 4000 0000 0000 0069 | Any 3 digits | Any past |
| 3D Secure | 4000 0027 6000 3184 | Any 3 digits | Any future |

More test cards: https://stripe.com/docs/testing

---

## Resources

- **Stripe Documentation:** https://stripe.com/docs
- **Stripe CLI:** https://stripe.com/docs/stripe-cli
- **Test Cards:** https://stripe.com/docs/testing
- **Webhooks Guide:** https://stripe.com/docs/webhooks
- **Customer Portal:** https://stripe.com/docs/billing/subscriptions/integrating-customer-portal
- **Dashboard:** https://dashboard.stripe.com

---

## Security Notes

⚠️ **Never commit these to git:**
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- Any `sk_live_` keys

✅ **Safe to expose:**
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (starts with `pk_`)
- Price IDs (starts with `price_`)

🔒 **Best practices:**
- Use test mode for development
- Use live mode only in production
- Rotate keys if compromised
- Monitor Stripe logs regularly
- Enable fraud detection in Stripe Radar
