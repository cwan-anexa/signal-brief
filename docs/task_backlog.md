# Task Backlog & Progress Tracker

**Last Updated:** 2026-02-11
**Current Branch:** main
**Project Status:** Phase 5 Complete ✅

---

## ✅ Completed Phases

### Phase 1-4: Foundation & Core Features
- ✅ Authentication (Email/Password + Google OAuth)
- ✅ Database schema (profiles, trackers, digests)
- ✅ Flex Credits system
- ✅ Tracker management with slot assignment
- ✅ Tier-based feature gating
- ✅ RLS policies and security

**Merged:** Multiple PRs (#1-42)
**Status:** Production-ready foundation

---

### Phase 5: Stripe Integration ✅
**PR:** #43
**Merged:** 2026-02-11
**Branch:** `feature/phase-5-stripe-integration` (deleted after merge)

**Completed:**
- ✅ Stripe SDK integration (`stripe@18.6.1`)
- ✅ Pricing page (`/pricing`) with tier comparison
- ✅ Checkout flow (`/api/stripe/create-checkout-session`)
- ✅ Webhook handler (`/api/webhooks/stripe`) for subscription events
- ✅ Customer portal integration (`/api/stripe/create-portal-session`)
- ✅ Settings page (`/settings`) with subscription management
- ✅ Service role client for webhook RLS bypass
- ✅ Database migrations (5 total):
  - RLS policies for profiles
  - Service role permissions for webhooks
  - Profile creation trigger fixes
- ✅ 36 passing tests (100% coverage for Stripe endpoints)

**Key Files:**
- `src/lib/stripe/client.ts` - Stripe config & tier limits
- `src/lib/supabase/server.ts` - Added `createServiceRoleClient()`
- `src/app/api/webhooks/stripe/route.ts` - Webhook handlers
- `src/app/(marketing)/pricing/page.tsx` - Public pricing page
- `src/app/(app)/settings/page.tsx` - User settings & subscription
- `src/components/PricingTable.tsx` - Tier comparison component
- `src/components/SubscriptionManagement.tsx` - Manage subscription UI

**Bug Fixes:**
- Fixed webhook RLS permissions (service role client)
- Removed race condition with `customer.subscription.created` handler
- Fixed post-login redirect from `/feed` to `/trackers`
- Added CSP for local Supabase development
- Fixed Google OAuth configuration for local development

**Environment Variables Added:**
```env
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
STRIPE_STARTER_PRICE_ID=price_xxx
STRIPE_PRO_PRICE_ID=price_xxx
STRIPE_BUSINESS_PRICE_ID=price_xxx
NEXT_PUBLIC_URL=http://localhost:3000
```

---

## 🚧 Next Steps

### Immediate: Test Phase 5 Fix
**Priority:** HIGH
**Before proceeding to Phase 6**

The service role client fix needs verification:
1. Restart dev server: `pnpm dev`
2. Restart Stripe CLI: `stripe listen --forward-to http://localhost:3000/api/webhooks/stripe`
3. Complete checkout flow (Starter or Pro tier)
4. Verify in Supabase Studio (http://localhost:54323):
   - `stripe_customer_id` populated ✅
   - `stripe_subscription_id` populated ✅
   - `subscription_tier` upgraded ✅
   - Credits/slots provisioned correctly ✅
5. Check webhook logs for successful provisioning

**Expected Outcome:** User tier upgrades immediately after Stripe checkout completion.

---

### Phase 6: Curated Trackers & Explore (Planned)
**Status:** Not started
**Estimated:** 1-2 weeks

**Scope:**
- Curated tracker templates (50+ trackers for free tier)
- Explore page for discovering trackers
- Follow/unfollow curated trackers
- Public tracker sharing
- Tracker categories/tags

**Reference:** `docs/design/ux/implementation-plan-tier-system.md` Section 6

---

### Phase 7: Email Delivery System (Planned)
**Status:** Not started
**Estimated:** 1-2 weeks

**Scope:**
- Daily digest email bundling (7 AM cron)
- Digest generation cron (6 AM cron)
- Email templates (`daily-digest.tsx`)
- Idempotency (`last_daily_email_sent_date`)
- Pro tier email delivery gating

**Reference:** CLAUDE.md "Subscription Tiers & Email Delivery" section

---

### Phase 8: Production Deployment (Planned)
**Status:** Not started
**Estimated:** 1 week

**Scope:**
- Production Supabase setup
- Production Stripe configuration
- Environment variable management
- DNS/domain configuration
- Monitoring (Sentry, PostHog production config)
- CI/CD pipeline
- Database migrations for production

---

## 📝 Technical Debt & Known Issues

### High Priority
- [ ] Test webhook flow end-to-end (Phase 5 verification)
- [ ] Add error handling for Stripe API failures
- [ ] Add retry logic for failed webhook events
- [ ] when user upgrade mid cycle, what should we do with token? should we add them together? 


### Medium Priority
- [ ] Remove test endpoints (`/api/test-auth`, `/api/test-upgrade`) before production
- [ ] Add webhook event logging to database (audit trail)
- [ ] Implement customer portal for plan changes
- [ ] make stripe keys and other env keys not optional. In staging/production failure to access those keys should fail tests and deployment

### Low Priority
- [ ] Add metrics/analytics for conversion funnel
- [ ] Optimize bundle size (Stripe SDK is large)
- [ ] Add loading states for checkout redirect

---

## 🎯 Success Metrics (Phase 5)

- [x] User can upgrade from free to paid tier
- [x] Stripe checkout redirects to settings page
- [x] Webhook provisions tier, credits, and slots
- [x] Settings page shows current subscription
- [x] Customer portal allows cancellation
- [ ] **PENDING:** End-to-end test with real Stripe checkout

---

## 📚 Reference Documents

- **Implementation Plan:** `docs/design/ux/implementation-plan-tier-system.md`
- **Technical Design:** `docs/technical/tdd/ai_intelligence_briefing_tdd_mvp.md`
- **Quick Reference:** `docs/technical/tdd/.claude-tdd-reference.md`
- **Project Instructions:** `CLAUDE.md`

---

## 🔄 Branch Management

**Main Branch:** `main` (production-ready code)
**Feature Branches:** Deleted after merge
**Naming Convention:** `feature/phase-N-description`

**Recent Merges:**
- `feature/phase-5-stripe-integration` → `main` (2026-02-11)

---

## 💡 Notes for Next Session

**Context for Phase 6:**
- Phase 5 Stripe integration is complete and merged
- Service role client fix needs end-to-end verification
- Once verified, ready to start curated trackers implementation
- Database schema already supports trackers (owned vs curated distinction)
- Free tier should have access to ~50 curated trackers per CLAUDE.md

**Key Learning from Phase 5:**
- Webhooks need service role client (no user session)
- Always verify Stripe webhook signatures before processing
- Test with Stripe CLI before production deployment
- RLS policies must allow service_role for webhook operations
