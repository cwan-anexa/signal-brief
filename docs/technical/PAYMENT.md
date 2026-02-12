# Payment System - Stripe Integration

Complete guide to how Stripe subscription payments work in this project.

## Architecture Overview

### Payment Flow

```
User clicks "Upgrade" → Stripe Checkout Session → Payment Complete → Webhook → Tier Upgraded
```

**Detailed Steps:**

1. **User initiates upgrade** ([settings/page.tsx:86](../../src/app/(app)/settings/page.tsx#L86))
   - Free user clicks "Upgrade Plan" button
   - Redirects to `/pricing` page

2. **User selects tier** ([pricing/page.tsx](../../src/app/(marketing)/pricing/page.tsx))
   - User clicks upgrade button for Starter/Pro/Business
   - Frontend calls `POST /api/stripe/create-checkout-session`

3. **Checkout session created** ([create-checkout-session/route.ts](../../src/app/api/stripe/create-checkout-session/route.ts))
   - Creates Stripe Checkout session with:
     - `customer_email`: User's email
     - `line_items`: Selected tier price ID
     - `mode`: "subscription"
     - `metadata`: `{ user_id, tier }` ← **CRITICAL for webhook**
     - `success_url`: `/settings?upgrade_success=true`
     - `cancel_url`: `/pricing?upgrade_cancelled=true`
   - Returns checkout URL
   - Browser redirects to Stripe checkout page

4. **User completes payment** (on Stripe's checkout page)
   - Enters credit card details
   - Stripe processes payment
   - Stripe redirects back to `success_url`

5. **Stripe sends webhook** (asynchronously)
   - Event: `checkout.session.completed`
   - Contains session metadata (user_id, tier)
   - Sent to: `POST /api/webhooks/stripe`

6. **Webhook handler processes event** ([webhooks/stripe/route.ts:98-159](../../src/app/api/webhooks/stripe/route.ts#L98-L159))
   - Verifies webhook signature using `STRIPE_WEBHOOK_SECRET`
   - Extracts `user_id` and `tier` from metadata
   - Calls `getTierLimits(tier)` to get provisioning values
   - Updates `profiles` table with:
     - `subscription_tier`: "starter" | "pro" | "business"
     - `stripe_customer_id`: Stripe customer ID
     - `stripe_subscription_id`: Stripe subscription ID
     - `daily_slots`: Tier-specific automation slots
     - `weekly_slots`: Tier-specific automation slots
     - `flex_credits_remaining`: Monthly allowance
     - `flex_credits_monthly_allowance`: Monthly allowance
     - `history_retention_days`: Tier-specific retention
     - `credits_reset_date`: Next reset date (30 days from now)

7. **User sees upgraded tier** ([settings/page.tsx:82](../../src/app/(app)/settings/page.tsx#L82))
   - Settings page shows new tier
   - Slots and credits are provisioned
   - "Manage Subscription" button appears

### Key Files

| File | Purpose |
|------|---------|
| [src/app/api/stripe/create-checkout-session/route.ts](../../src/app/api/stripe/create-checkout-session/route.ts) | Creates Stripe checkout sessions |
| [src/app/api/webhooks/stripe/route.ts](../../src/app/api/webhooks/stripe/route.ts) | Handles Stripe webhook events |
| [src/lib/stripe/client.ts](../../src/lib/stripe/client.ts) | Stripe client config, price IDs, tier limits |
| [src/app/(app)/settings/page.tsx](../../src/app/(app)/settings/page.tsx) | Settings page with tier display |
| [src/app/(marketing)/pricing/page.tsx](../../src/app/(marketing)/pricing/page.tsx) | Pricing page with upgrade buttons |
| [src/components/SubscriptionManagement.tsx](../../src/components/SubscriptionManagement.tsx) | Customer portal integration |

### Webhook Events Handled

| Event | Handler | Action |
|-------|---------|--------|
| `checkout.session.completed` | `handleCheckoutCompleted()` | Provision new subscription tier |
| `customer.subscription.updated` | `handleSubscriptionUpdated()` | Handle tier changes/renewals |
| `customer.subscription.deleted` | `handleSubscriptionDeleted()` | Downgrade to free tier |

### Database Schema

**profiles table** (updated by webhooks):
```sql
subscription_tier              text       -- "free" | "starter" | "pro" | "business"
stripe_customer_id             text       -- Stripe customer ID (cus_...)
stripe_subscription_id         text       -- Stripe subscription ID (sub_...)
daily_slots                    integer    -- Daily automation slots
weekly_slots                   integer    -- Weekly automation slots
flex_credits_remaining         integer    -- Current flex credits balance
flex_credits_monthly_allowance integer    -- Monthly flex credits allowance
history_retention_days         integer    -- Days to retain digest history
credits_reset_date             timestamp  -- Next monthly reset date
```

---

## Local Development Setup

### Prerequisites

1. **Stripe CLI installed**
   ```bash
   # macOS
   brew install stripe/stripe-cli/stripe

   # Login to Stripe
   stripe login
   ```

2. **Environment variables configured** (`.env.local`)
   ```env
   # Stripe API Keys (Test Mode)
   STRIPE_SECRET_KEY=sk_test_...
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

   # Webhook Secret (from stripe listen)
   STRIPE_WEBHOOK_SECRET=whsec_...

   # Price IDs (from Stripe Dashboard → Products)
   STRIPE_STARTER_PRICE_ID=price_...
   STRIPE_PRO_PRICE_ID=price_...
   STRIPE_BUSINESS_PRICE_ID=price_...

   # App URL (for redirects)
   NEXT_PUBLIC_URL=http://localhost:3000
   ```

3. **Supabase running locally**
   ```bash
   supabase start
   ```

### Critical: Two Processes Required

**⚠️ IMPORTANT:** Stripe webhooks require TWO separate terminal processes running simultaneously:

#### Terminal 1: Dev Server
```bash
pnpm dev
```

#### Terminal 2: Stripe Webhook Listener
```bash
pnpm stripe:listen

# Or manually:
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

**Output should show:**
```
Ready! You are using Stripe API Version [2026-01-28].
Your webhook signing secret is whsec_...
```

**Why both are needed:**
- **Dev server**: Runs your Next.js app on `localhost:3000`
- **Webhook listener**: Forwards Stripe webhook events from Stripe's servers to your local dev server
- Without the webhook listener, payment completes in Stripe but your app never gets notified

### Webhook Secret Management

**Important:** Each time you run `stripe listen`, it generates a **NEW** webhook signing secret.

**If you restart the webhook listener:**
1. Copy the new `whsec_...` from terminal output
2. Update `.env.local`:
   ```env
   STRIPE_WEBHOOK_SECRET=whsec_<new_secret_here>
   ```
3. Restart your dev server to load new secret

**Symptom of mismatched secret:**
- Webhook events show `[400] Invalid signature`
- Tier upgrades don't happen
- Console shows: `Signature verification failed`

---

## Testing Payment Flow

### Test Cards

Use these Stripe test cards (never charged):

| Scenario | Card Number | Expiry | CVC | ZIP |
|----------|-------------|--------|-----|-----|
| **Success** | `4242 4242 4242 4242` | `12/34` | `123` | `12345` |
| Payment declined | `4000 0000 0000 0002` | Any future | Any | Any |
| Insufficient funds | `4000 0000 0000 9995` | Any future | Any | Any |
| 3D Secure required | `4000 0027 6000 3184` | Any future | Any | Any |

More test cards: https://stripe.com/docs/testing

### End-to-End Test Procedure

**Pre-test checklist:**
- ✅ Dev server running (`pnpm dev`)
- ✅ Stripe webhook listener running (`pnpm stripe:listen`)
- ✅ Supabase running (`supabase start`)
- ✅ Webhook secret in `.env.local` matches listener output
- ✅ Logged in as a free tier user

**Test steps:**

1. **Navigate to settings**
   ```
   http://localhost:3000/settings
   ```
   - Verify current tier shows: **Free**

2. **Click "Upgrade Plan"**
   - Should redirect to `/pricing`

3. **Select a tier (e.g., Pro)**
   - Click "Upgrade to Pro" button
   - Should redirect to Stripe checkout page

4. **Complete payment**
   - Email: Use your test user's email
   - Card: `4242 4242 4242 4242`
   - Expiry: `12/34`
   - CVC: `123`
   - ZIP: `12345`
   - Click "Subscribe"

5. **Monitor webhook listener** (Terminal 2)
   - Should show:
     ```
     --> checkout.session.completed [evt_...]
     <-- [200] POST http://localhost:3000/api/webhooks/stripe
     ```
   - `[200]` means success, `[400]` or `[500]` means error

6. **Verify redirect**
   - Should return to: `http://localhost:3000/settings?upgrade_success=true`

7. **Verify tier upgrade** (Settings page)
   - Current Plan: **Pro** (not Free)
   - Flex Credits: **1,500 / 1,500**
   - Daily Briefings: **5 slots**
   - Weekly Briefings: **20 slots**
   - "Manage Subscription" button appears

8. **Verify database** (optional)
   ```bash
   docker exec supabase_db_news-aggregator psql -U postgres -d postgres -c \
     "SELECT subscription_tier, stripe_customer_id, daily_slots, weekly_slots, flex_credits_remaining
      FROM profiles ORDER BY updated_at DESC LIMIT 1;"
   ```

   Should show:
   ```
   subscription_tier | stripe_customer_id | daily_slots | weekly_slots | flex_credits_remaining
   ------------------+--------------------+-------------+--------------+-----------------------
   pro               | cus_...            | 5           | 20           | 1500
   ```

### Test Subscription Management

1. **Click "Manage Subscription"** (in Settings)
   - Should open Stripe Customer Portal
   - URL: `billing.stripe.com/p/session/...`

2. **Test update payment method**
   - Add new test card: `4000 0566 5566 5556`
   - Verify it saves successfully

3. **Test subscription cancellation**
   - Click "Cancel subscription"
   - Choose cancellation reason
   - Confirm cancellation

4. **Verify downgrade webhook**
   - Terminal 2 should show:
     ```
     --> customer.subscription.deleted [evt_...]
     <-- [200] POST http://localhost:3000/api/webhooks/stripe
     ```

5. **Verify tier downgraded**
   - Refresh `/settings`
   - Current Plan: **Free**
   - Slots reset to 0
   - Credits cleared

---

## Troubleshooting

### Issue: Tier not upgrading after payment

**Symptoms:**
- Payment completes in Stripe
- User returns to `/settings?upgrade_success=true`
- Tier still shows "Free"

**Root cause:** Webhook listener not running

**Solution:**
1. Check Terminal 2 - is `stripe listen` running?
   ```bash
   # If not, start it:
   pnpm stripe:listen
   ```

2. Verify webhook secret matches:
   ```bash
   # Get secret from stripe listen output
   cat .env.local | grep STRIPE_WEBHOOK_SECRET

   # If different, update .env.local and restart dev server
   ```

3. Test webhook manually:
   ```bash
   stripe trigger checkout.session.completed
   ```

   Should see `[200]` response in Terminal 2

### Issue: Webhook returns [400] Invalid signature

**Root cause:** Webhook secret mismatch

**Solution:**
1. Copy the current webhook secret from Terminal 2 (stripe listen output)
2. Update `.env.local`:
   ```env
   STRIPE_WEBHOOK_SECRET=whsec_<copy_from_terminal>
   ```
3. Restart dev server: `Ctrl+C` then `pnpm dev`

### Issue: Webhook returns [500] Internal error

**Check server logs** for error details:
- Database connection issues
- Invalid tier limits
- Missing user profile

**Debug:**
1. Check server console for error stack trace
2. Verify user exists in database:
   ```bash
   docker exec supabase_db_news-aggregator psql -U postgres -d postgres -c \
     "SELECT user_id, subscription_tier FROM profiles WHERE user_id = '<user_id>';"
   ```
3. Check webhook event details:
   ```bash
   stripe events list --limit 5
   stripe events retrieve evt_<event_id>
   ```

### Issue: Stripe checkout page not loading

**Check:**
1. Is `STRIPE_SECRET_KEY` set correctly in `.env.local`?
2. Are price IDs correct?
   ```bash
   cat .env.local | grep STRIPE_.*_PRICE_ID
   ```
3. Browser console for errors
4. Server console for API errors

**Debug:**
```bash
# View Stripe API logs
stripe logs tail

# Trigger test checkout
curl -X POST http://localhost:3000/api/stripe/create-checkout-session \
  -H "Content-Type: application/json" \
  -d '{"tier": "pro"}'
```

### Issue: Common "it worked before, now it's broken"

**Checklist:**
- [ ] Restarted computer → webhook listener stopped
- [ ] Closed terminals → webhook listener stopped
- [ ] Ran `stripe listen` again → new webhook secret generated
- [ ] Forgot to update `.env.local` with new secret
- [ ] Forgot to restart dev server after updating `.env.local`

**Quick fix:**
```bash
# Terminal 1
pnpm dev

# Terminal 2
pnpm stripe:listen
# Copy the whsec_... secret, update .env.local, restart Terminal 1
```

---

## Production Deployment

### Webhook Endpoint Registration

In production, you don't use `stripe listen`. Instead, configure a webhook endpoint in Stripe Dashboard.

**Steps:**

1. **Go to Stripe Dashboard** → Developers → Webhooks
2. **Add endpoint:**
   - URL: `https://yourdomain.com/api/webhooks/stripe`
   - Events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`
3. **Copy signing secret** (whsec_...)
4. **Set in production env:**
   ```env
   STRIPE_WEBHOOK_SECRET=whsec_<production_secret>
   ```

### Production Environment Variables

```env
# Use LIVE keys (not test keys)
STRIPE_SECRET_KEY=sk_live_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_... (from production webhook endpoint)

# Production price IDs (create in live mode)
STRIPE_STARTER_PRICE_ID=price_... (live mode)
STRIPE_PRO_PRICE_ID=price_... (live mode)
STRIPE_BUSINESS_PRICE_ID=price_... (live mode)

# Production URL
NEXT_PUBLIC_URL=https://yourdomain.com
```

### Verification

1. **Test with real card** (you will be charged!)
2. **Check webhook logs** in Stripe Dashboard
3. **Monitor server logs** for errors
4. **Verify database updates**

---

## Tier Limits Reference

Defined in [src/lib/stripe/client.ts](../../src/lib/stripe/client.ts):

```typescript
export function getTierLimits(tier: string) {
  switch (tier) {
    case "starter":
      return {
        daily_slots: 1,
        weekly_slots: 4,
        flex_credits_remaining: 300,
        flex_credits_monthly_allowance: 300,
        history_retention_days: 90,
      };
    case "pro":
      return {
        daily_slots: 5,
        weekly_slots: 20,
        flex_credits_remaining: 1500,
        flex_credits_monthly_allowance: 1500,
        history_retention_days: 180,
      };
    case "business":
      return {
        daily_slots: 15,
        weekly_slots: 85,
        flex_credits_remaining: 5000,
        flex_credits_monthly_allowance: 5000,
        history_retention_days: 365,
      };
    default: // free
      return {
        daily_slots: 0,
        weekly_slots: 0,
        flex_credits_remaining: 50,
        flex_credits_monthly_allowance: 0,
        history_retention_days: 14,
      };
  }
}
```

---

## Resources

- **Stripe Setup Guide:** [docs/setup/STRIPE_SETUP.md](../setup/STRIPE_SETUP.md)
- **Stripe Dashboard:** https://dashboard.stripe.com
- **Stripe CLI Docs:** https://stripe.com/docs/stripe-cli
- **Test Cards:** https://stripe.com/docs/testing
- **Webhook Docs:** https://stripe.com/docs/webhooks
- **Customer Portal:** https://stripe.com/docs/billing/subscriptions/integrating-customer-portal

---

## Quick Reference Commands

```bash
# Start dev environment (requires 2 terminals)
pnpm dev                # Terminal 1
pnpm stripe:listen      # Terminal 2

# Check webhook secret
cat .env.local | grep STRIPE_WEBHOOK_SECRET

# Verify Supabase is running
docker ps --filter "name=supabase_db" --format "{{.Status}}"

# Check recent webhook events
stripe events list --limit 5

# Trigger test webhook
stripe trigger checkout.session.completed

# View Stripe API logs
stripe logs tail

# Query database for tier
docker exec supabase_db_news-aggregator psql -U postgres -d postgres -c \
  "SELECT subscription_tier, stripe_customer_id FROM profiles ORDER BY updated_at DESC LIMIT 3;"
```

---

## Security Notes

**Never commit to git:**
- ❌ `STRIPE_SECRET_KEY`
- ❌ `STRIPE_WEBHOOK_SECRET`
- ❌ Any `sk_live_*` keys

**Safe to expose:**
- ✅ `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (starts with `pk_`)
- ✅ Price IDs (starts with `price_`)

**Best practices:**
- Use test mode for all local development
- Use live mode only in production
- Rotate keys immediately if compromised
- Monitor Stripe Dashboard for anomalies
- Enable Stripe Radar for fraud detection
