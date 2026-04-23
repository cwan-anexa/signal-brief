# Implementation Plan: Tier System & Freemium Model

**Document Version:** 2.0
**Date:** February 10, 2026
**Status:** Clean Slate Implementation
**Author:** UX Design Review

> **⚠️ PARTIALLY SUPERSEDED — 2026-04-22**
>
> [`docs/design/ux/app-positioning-v3-workflow-pivot.md`](../design/ux/app-positioning-v3-workflow-pivot.md) supersedes this doc's tier-structure sections (§Tier Structure, §Section 4 Tracker Management & Slots, §Section 5 Tier-Based Feature Gating limits, §Section 6 Curated Trackers cadence, §Section 7 Pricing page content, daily-cron logic).
>
> **Still valid in this doc:**
>
> - §Section 1 Authentication System (Clerk now, not Supabase Auth, but flow logic holds)
> - §Section 2 Database Schema (structure mostly; specific slot-type values updated in v3)
> - §Section 3 Flex Credits System architecture (rename to "Credits"; credit-action mapping updated in v3 §4.3)
> - §Section 7 Stripe webhook handling (prices unchanged; webhook flow unchanged)
>
> **Do NOT implement from:** the tier limit tables, daily-cron code snippets, or 1/5/25/100 topic caps in this doc. Pull those numbers from v3 §4.2.

---

## Executive Summary

This document outlines the implementation plan to build a production-ready freemium SaaS with proper tier-based feature gating, Flex Credits system, automation scheduling, authentication, and conversion funnels.

**Approach:** Clean slate implementation. No backwards compatibility needed—we can start the database fresh and change whatever is necessary.

**Target State:** Functional freemium SaaS with:

- Complete authentication system (Email/Password + Google OAuth with password recovery)
- 4-tier system (Anonymous, Free, Starter, Pro, Business)
- Flex Credits for usage metering
- Automation slots as core paid value
- Curated trackers for free tier value
- Clear conversion levers throughout UX

**Timeline:** 4-6 weeks for complete implementation

---

## Tier Structure (Source of Truth)

| Tier          | Price     | Trackers | Automation           | Flex Credits | History | Key Value                          |
| ------------- | --------- | -------- | -------------------- | ------------ | ------- | ---------------------------------- |
| **Anonymous** | Free      | 0        | None                 | 0            | None    | Landing page only - CTA to sign up |
| **Free**      | $0        | 1        | **None**             | 40 lifetime  | 14 days | Try it, prove value, no automation |
| **Starter**   | $7.99/mo  | 5        | 1 daily + 4 weekly   | 300/month    | 90 days | Autopilot for top priority         |
| **Pro**       | $19.99/mo | 25       | 5 daily + 20 weekly  | 1,500/month  | 1 year  | Full research stack                |
| **Business**  | $49.99/mo | 100      | 15 daily + 85 weekly | 5,000/month  | 2 years | Team intelligence                  |

### Core Concepts

1. **Trackers Saved** - How many topics user can create and save
2. **Automation (Daily/Weekly Slots)** - Scheduled generation that doesn't consume credits (core paid value)
3. **Flex Credits** - Currency for manual actions:
   - Ask question (evidence-only): ~1 credit
   - Manual refresh: ~8 credits
   - Ask with Live Web: ~10 credits
4. **Free tier has ZERO automation** - Must manually trigger with lifetime credits (this is the conversion lever)

---

## Implementation Overview

### Section 1: Authentication System

Complete email/password + OAuth authentication with password recovery

### Section 2: Database Schema

Clean database schema with all tier-related tables

### Section 3: Flex Credits System

Credit balance, transactions, reset logic, and UI components

### Section 4: Tracker Management & Slots

Tracker CRUD with slot assignment (daily/weekly/manual)

### Section 5: Tier-Based Feature Gating

Enforcement, upgrade prompts, and profile context

### Section 6: Curated Trackers & Explore

Free value through shared curated content and templates

### Section 7: Pricing & Stripe Integration

Payment processing and subscription management

### Section 8: Settings & User Dashboard

Account management, credits, email preferences

---

## Section 1: Authentication System

### 1.1 Authentication Methods

**Supported Methods:**

- Google OAuth (SSO)
- Email/Password with secure password requirements
- Password recovery flow with secure tokens

### 1.2 Password Requirements

All password fields enforce:

- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 number
- Optional: Special characters for "Strong" rating

### 1.3 Password Reset Token System

**Database Schema:**

```sql
CREATE TABLE password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token VARCHAR(255) UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_password_reset_tokens_token ON password_reset_tokens(token);
CREATE INDEX idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);
CREATE INDEX idx_password_reset_tokens_expires_at ON password_reset_tokens(expires_at);
```

### 1.4 Authentication Pages

**Login Page** (`/login`):

- Email/password form
- Google OAuth button
- "Forgot password?" link
- "Don't have an account? Sign up" link
- Contextual messages based on source (from=create, from=ask, etc.)

**Signup Page** (`/signup`):

- Email/password form with confirmation
- Password strength indicator (weak/medium/strong)
- Google OAuth button
- Terms of Service acceptance
- "Already have an account? Sign in" link

**Forgot Password Page** (`/forgot-password`):

- Email input
- Send reset link button
- Success state with instructions
- Resend with 60-second cooldown
- "Remember your password? Sign in" link

**Reset Password Page** (`/reset-password?token=xxx`):

- Token validation on load
- New password input with strength indicator
- Confirm password input
- Success state with redirect to login
- Invalid/expired token handling

### 1.5 Authentication API Endpoints

```typescript
// POST /api/auth/signup
// Body: { email, password }
// Creates user account with free tier defaults

// POST /api/auth/login
// Body: { email, password }
// Validates credentials and creates session

// POST /api/auth/forgot-password
// Body: { email }
// Generates reset token and sends email

// POST /api/auth/reset-password
// Body: { token, new_password }
// Validates token and updates password

// GET /api/auth/verify-reset-token?token=xxx
// Validates token without using it
```

### 1.6 Password Validation Utility

```typescript
// src/lib/auth/password-validation.ts
export const PASSWORD_REQUIREMENTS = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecialChar: false,
};

export function validatePassword(password: string): {
  valid: boolean;
  strength: "weak" | "medium" | "strong";
  errors: string[];
};
```

### 1.7 Password Reset Security

```typescript
// src/lib/auth/password-reset.ts
import crypto from "crypto";

export function generateResetToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function getTokenExpiry(): Date {
  const expiry = new Date();
  expiry.setHours(expiry.getHours() + 1); // 1 hour
  return expiry;
}
```

### 1.8 Route Protection Middleware

```typescript
// src/middleware.ts
const publicPaths = [
  "/",
  "/landing",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/pricing",
  "/explore",
];

// Redirect unauthenticated users trying to access app
if (!session && !isPublicPath) {
  const redirectUrl = new URL("/", req.url);
  redirectUrl.searchParams.set("redirect", req.nextUrl.pathname);
  return NextResponse.redirect(redirectUrl);
}
```

### 1.9 Rate Limiting for Password Reset

```typescript
// Max 3 reset requests per 15 minutes per IP
// Max 5 reset requests per hour per email
// Prevents abuse and email enumeration
```

### 1.10 UI Components

**Password Strength Indicator:**

- Visual progress bar
- Color coding (red/yellow/green)
- Strength label (Weak/Medium/Strong)
- Real-time feedback as user types

**Components to Build:**

- `src/components/PasswordInput.tsx` - Password field with show/hide toggle
- `src/components/PasswordStrengthIndicator.tsx` - Strength visualization
- `src/app/login/page.tsx` - Login page
- `src/app/signup/page.tsx` - Signup page
- `src/app/forgot-password/page.tsx` - Forgot password page
- `src/app/reset-password/page.tsx` - Reset password page

---

## Section 2: Database Schema

### 2.1 Profiles Table

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Subscription & Tier
  subscription_tier VARCHAR(20) DEFAULT 'free'
    CHECK (subscription_tier IN ('free', 'starter', 'pro', 'business')),
  stripe_customer_id VARCHAR(255),
  stripe_subscription_id VARCHAR(255),

  -- Flex Credits
  flex_credits_remaining INTEGER DEFAULT 40,
  flex_credits_monthly_allowance INTEGER DEFAULT 0,
  credits_reset_date TIMESTAMP,

  -- Automation Slots
  daily_slots INTEGER DEFAULT 0,
  weekly_slots INTEGER DEFAULT 0,

  -- Email & History
  email_delivery_enabled BOOLEAN DEFAULT false,
  email_send_time VARCHAR(5) DEFAULT '07:00',
  last_daily_email_sent_date DATE,
  history_retention_days INTEGER DEFAULT 14,

  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_profiles_user_id ON profiles(user_id);
CREATE INDEX idx_profiles_tier ON profiles(subscription_tier);
CREATE INDEX idx_profiles_email_date ON profiles(last_daily_email_sent_date);
```

### 2.2 Credit Transactions Table

```sql
CREATE TABLE credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  action_type VARCHAR(50) NOT NULL
    CHECK (action_type IN ('ask', 'manual_refresh', 'ask_live_web', 'monthly_reset')),
  related_id UUID,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_credit_transactions_user_id ON credit_transactions(user_id);
CREATE INDEX idx_credit_transactions_created_at ON credit_transactions(created_at DESC);
```

### 2.3 Automation Slots Table

```sql
CREATE TABLE automation_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tracker_id UUID NOT NULL REFERENCES trackers(id) ON DELETE CASCADE,
  slot_type VARCHAR(10) NOT NULL CHECK (slot_type IN ('daily', 'weekly')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, tracker_id, slot_type)
);

CREATE INDEX idx_automation_slots_user_tracker ON automation_slots(user_id, tracker_id);
CREATE INDEX idx_automation_slots_active ON automation_slots(is_active, slot_type);
```

### 2.4 Curated Trackers Schema Updates

```sql
-- Add curated tracker fields to existing trackers table
ALTER TABLE trackers ADD COLUMN IF NOT EXISTS
  is_curated BOOLEAN DEFAULT false,
  generation_cadence VARCHAR(10) CHECK (generation_cadence IN ('daily', 'weekly')),
  is_featured BOOLEAN DEFAULT false,
  template_category VARCHAR(50),
  template_outcome TEXT;

-- User follows of curated trackers
CREATE TABLE user_tracker_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tracker_id UUID NOT NULL REFERENCES trackers(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, tracker_id)
);

CREATE INDEX idx_user_tracker_subscriptions_user ON user_tracker_subscriptions(user_id);
CREATE INDEX idx_user_tracker_subscriptions_tracker ON user_tracker_subscriptions(tracker_id);

-- Track clones from curated trackers
CREATE TABLE user_tracker_clones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cloned_from_curated_tracker_id UUID NOT NULL REFERENCES trackers(id),
  user_tracker_id UUID NOT NULL REFERENCES trackers(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_user_tracker_clones_user ON user_tracker_clones(user_id);
CREATE INDEX idx_user_tracker_clones_curated ON user_tracker_clones(cloned_from_curated_tracker_id);
```

### 2.5 Seed Curated Trackers

```sql
-- Insert 10-20 system-owned curated trackers
INSERT INTO trackers (
  owned_by_user_id,
  title,
  topics,
  locale,
  timeframe,
  is_curated,
  generation_cadence,
  template_category,
  template_outcome
) VALUES
  (NULL, 'AI & Machine Learning',
   ARRAY['artificial intelligence', 'machine learning', 'AI breakthroughs'],
   'en-US', '7d', true, 'weekly', 'Technology',
   'Track AI breakthroughs and research developments'),

  (NULL, 'Climate Tech & Clean Energy',
   ARRAY['climate technology', 'clean energy', 'sustainability'],
   'en-US', '7d', true, 'weekly', 'Climate',
   'Monitor clean energy innovations and climate policy'),

  (NULL, 'Competitor Pricing Changes',
   ARRAY['competitor pricing', 'pricing announcements', 'discount strategies'],
   'en-US', '7d', true, 'weekly', 'Competitive Intel',
   'Track competitor pricing updates and promotions'),

  (NULL, 'SaaS Market Trends',
   ARRAY['SaaS market', 'B2B software', 'enterprise software'],
   'en-US', '7d', true, 'weekly', 'Market Intelligence',
   'Stay current on SaaS industry trends'),

  (NULL, 'BC Housing Policy',
   ARRAY['BC housing policy', 'Vancouver real estate', 'zoning changes'],
   'en-CA', '7d', true, 'weekly', 'Regulation Watch',
   'Monitor housing policy updates in BC'),

  (NULL, 'Tech Layoffs & Hiring',
   ARRAY['tech layoffs', 'hiring freezes', 'tech recruiting'],
   'en-US', '7d', true, 'weekly', 'Job Market',
   'Track tech industry employment trends'),

  (NULL, 'Security Advisories',
   ARRAY['security vulnerabilities', 'CVE', 'security patches'],
   'en-US', '7d', true, 'weekly', 'Product Updates',
   'Stay informed on critical security issues'),

  (NULL, 'Startup Funding Rounds',
   ARRAY['startup funding', 'venture capital', 'Series A'],
   'en-US', '7d', true, 'weekly', 'Market Signals',
   'Monitor startup investment activity');

-- Mark featured trackers
UPDATE trackers SET is_featured = true
WHERE title IN ('AI & Machine Learning', 'Climate Tech & Clean Energy', 'Competitor Pricing Changes', 'SaaS Market Trends')
  AND is_curated = true;
```

### 2.6 Profile Creation Trigger

```sql
-- Auto-create profile when new user signs up
CREATE OR REPLACE FUNCTION create_profile_for_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (user_id, subscription_tier, flex_credits_remaining, daily_slots, weekly_slots)
  VALUES (NEW.id, 'free', 40, 0, 0);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_profile_for_new_user();
```

---

## Section 3: Flex Credits System

### 3.1 Credit Balance API

```typescript
// GET /api/credits/balance
// Returns current credit balance and reset date
{
  remaining: 120,
  monthly_allowance: 300,
  resets_at: "2026-03-01T00:00:00Z",
  tier: "starter"
}
```

### 3.2 Manual Digest Generation with Credits

```typescript
// POST /api/digest/generate-manual
// Body: { tracker_id: UUID }
// 1. Check if tracker belongs to user
// 2. Check tier limits (can only generate manually if no slot assigned)
// 3. Check credits >= 8
// 4. Reserve 8 credits (optimistic locking)
// 5. Generate digest
// 6. Deduct actual cost (6-10 credits based on usage)
// 7. Log transaction in credit_transactions
// 8. Return { digest, credits_used, credits_remaining }
```

### 3.3 Credit Transactions API

```typescript
// GET /api/credits/transactions?limit=50&offset=0
// Returns recent credit usage history with pagination
{
  transactions: [
    {
      id, amount, action_type, related_id, created_at,
      metadata: { digest_id, tracker_name, ... }
    }
  ],
  total: 150,
  limit: 50,
  offset: 0
}
```

### 3.4 Credit Reset Cron Job

```typescript
// src/inngest/functions/credit-reset.ts
// Runs daily at midnight UTC
// For each paid tier user where credits_reset_date <= today:
// 1. Reset flex_credits_remaining = flex_credits_monthly_allowance
// 2. Set credits_reset_date = today + 1 month
// 3. Log reset transaction
// Free tier users: NEVER reset (lifetime credits only)

export const creditResetCron = inngest.createFunction(
  { id: "credit-reset", name: "Reset monthly credits" },
  { cron: "0 0 * * *" },
  async ({ event, step }) => {
    const usersToReset = await step.run("find-users", async () => {
      return db.profiles.findMany({
        where: {
          subscription_tier: { in: ["starter", "pro", "business"] },
          credits_reset_date: { lte: new Date() },
        },
      });
    });

    for (const user of usersToReset) {
      await step.run(`reset-${user.id}`, async () => {
        await db.profiles.update({
          where: { id: user.id },
          data: {
            flex_credits_remaining: user.flex_credits_monthly_allowance,
            credits_reset_date: addMonths(new Date(), 1),
          },
        });

        await db.creditTransactions.create({
          data: {
            user_id: user.id,
            amount: user.flex_credits_monthly_allowance,
            action_type: "monthly_reset",
            metadata: { reset_date: new Date() },
          },
        });
      });
    }
  },
);
```

### 3.5 UI Components

**Credit Balance Header Component:**

```typescript
// src/components/CreditBalance.tsx
// Shows current credit balance in app header
// - Shows "X / Y credits" with progress bar
// - Tooltip with reset date (paid tiers only)
// - Free tier shows "X lifetime credits remaining"
// - Click to view usage history

// Usage in layout:
<Header>
  <Logo />
  <Navigation />
  <CreditBalance />
  <UserMenu />
</Header>
```

---

## Section 4: Tracker Management & Slots

### 4.1 Tracker Management Page

```typescript
// src/app/(app)/trackers/page.tsx
// "My Trackers" page (renamed from /feed)
// Shows all user's saved trackers with slot assignments

export default async function TrackersPage() {
  const user = await getUser();
  const profile = await getUserProfile(user.id);
  const trackers = await getMyTrackers(user.id);
  const slots = await getAutomationSlots(user.id);

  return (
    <div>
      <TrackerLimits
        used={trackers.length}
        max={profile.trackers_max}
        tier={profile.tier}
      />

      <DailySlots
        trackers={slots.daily}
        used={slots.daily.length}
        max={profile.daily_slots}
      />

      <WeeklySlots
        trackers={slots.weekly}
        used={slots.weekly.length}
        max={profile.weekly_slots}
      />

      <ManualTrackers
        trackers={slots.manual}
        creditsRemaining={profile.flex_credits_remaining}
      />

      <CreateTrackerButton
        disabled={trackers.length >= profile.trackers_max}
      />
    </div>
  );
}
```

### 4.2 Tracker API Endpoints

```typescript
// GET /api/trackers
// Returns all user's trackers with slot assignments
{
  trackers: [
    {
      id, title, topics, locale, timeframe,
      slot_type: 'daily' | 'weekly' | 'manual',
      last_digest: { id, generated_at, status },
      created_at, updated_at
    }
  ],
  limits: {
    trackers_used: 3,
    trackers_max: 5,
    daily_slots_used: 1,
    daily_slots_max: 1,
    weekly_slots_used: 2,
    weekly_slots_max: 4
  }
}

// POST /api/trackers
// Body: { title, topics, locale, timeframe }
// 1. Check if user at tracker limit
// 2. Create tracker (owned_by_user_id = user.id)
// 3. Return tracker (default slot_type = 'manual')

// DELETE /api/trackers/[id]
// 1. Check ownership
// 2. Delete automation_slots entries
// 3. Delete tracker (cascades to digests via foreign key)
```

### 4.3 Slot Assignment System

```typescript
// POST /api/trackers/[id]/schedule
// Body: { slot_type: 'daily' | 'weekly' | 'manual' }
// 1. Validate ownership
// 2. If slot_type !== 'manual':
//    a. Check tier allows slot_type
//    b. Count current slots used
//    c. Return error if at limit
// 3. Delete existing automation_slots for this tracker
// 4. If slot_type !== 'manual', create new automation_slot
// 5. Return updated slot assignments

Response:
{
  success: true,
  slot_type: 'daily',
  slots: {
    daily: { used: 1, max: 1 },
    weekly: { used: 3, max: 4 }
  }
}
```

### 4.4 Tracker Card Component

```typescript
// src/components/TrackerCard.tsx
interface TrackerCardProps {
  tracker: Tracker;
  slotType: "daily" | "weekly" | "manual";
  lastDigest?: Digest;
  creditsRemaining?: number;
}

// Shows:
// - Tracker name and topics
// - Last generated date/status
// - Slot badge ("Daily", "Weekly", "Manual Only")
// - Actions:
//   - View latest digest
//   - Generate Now (manual only, shows credit cost)
//   - Settings (reassign slot, edit, delete)
```

### 4.5 Slot Assignment UI

```typescript
// src/components/SlotAssignment.tsx
// Modal or inline component for assigning tracker to slot

interface SlotAssignmentProps {
  tracker: Tracker;
  currentSlot: "daily" | "weekly" | "manual";
  availableSlots: {
    daily: { used: number; max: number };
    weekly: { used: number; max: number };
  };
  tier: string;
  onUpdate: (newSlot: string) => void;
}

// UI:
// ○ Manual Only (uses Flex Credits, ~8 credits per generation)
// ○ Daily Briefing (1 of 1 slots used) [disabled if at limit]
// ○ Weekly Briefing (2 of 4 slots used) [disabled if at limit]
//
// If slot unavailable:
// - Show "Upgrade to Starter for 1 daily briefing" (Free user)
// - Show "Upgrade to Pro for 5 daily briefings" (Starter user)
```

### 4.6 Cron Job Updates

```typescript
// src/inngest/functions/daily-cron.ts
// REPLACE current logic that generates for ALL trackers

export const dailyCron = inngest.createFunction(
  { id: "daily-cron", name: "Daily digest generation" },
  { cron: "0 6 * * *" }, // 6 AM Vancouver time
  async ({ event, step }) => {
    // Query ONLY trackers with daily slots
    const slots = await step.run("find-daily-slots", async () => {
      return db.automationSlots.findMany({
        where: {
          slot_type: "daily",
          is_active: true,
        },
        include: { tracker: true, user: true },
      });
    });

    // Fan out digest generation for each slot
    await step.sendEvent(
      "fan-out-digests",
      slots.map((slot) => ({
        name: "digest/generate.requested",
        data: {
          tracker_id: slot.tracker_id,
          user_id: slot.user_id,
          triggered_by: "daily_cron",
        },
      })),
    );

    return { processed: slots.length };
  },
);

// Similar update for weekly cron (Monday 6 AM)
```

---

## Section 5: Tier-Based Feature Gating

### 5.1 Profile Context Provider

```typescript
// src/contexts/ProfileContext.tsx
// Global context providing user's tier and limits

interface ProfileContextValue {
  tier: 'free' | 'starter' | 'pro' | 'business';
  limits: {
    trackers_max: number;
    trackers_used: number;
    daily_slots_max: number;
    daily_slots_used: number;
    weekly_slots_max: number;
    weekly_slots_used: number;
    credits_remaining: number;
    credits_monthly_allowance: number;
  };
  refresh: () => Promise<void>;
}

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<ProfileContextValue | null>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  return (
    <ProfileContext.Provider value={profile}>
      {children}
    </ProfileContext.Provider>
  );
}
```

### 5.2 Upgrade Prompt Component

```typescript
// src/components/UpgradePrompt.tsx
// Reusable upgrade prompt component

interface UpgradePromptProps {
  feature: 'trackers' | 'daily_slots' | 'weekly_slots' | 'credits';
  currentTier: string;
  targetTier: 'starter' | 'pro' | 'business';
  message?: string;
}

// Example usage in tracker creation:
{trackers_used >= trackers_max && (
  <UpgradePrompt
    feature="trackers"
    currentTier={tier}
    targetTier={tier === 'free' ? 'starter' : 'pro'}
    message={`You've reached your tracker limit (${trackers_max}). Upgrade for more.`}
  />
)}

// Example in slot assignment:
{daily_slots_used >= daily_slots_max && (
  <UpgradePrompt
    feature="daily_slots"
    currentTier={tier}
    targetTier={tier === 'free' ? 'starter' : 'pro'}
    message={tier === 'free'
      ? "Upgrade to Starter for 1 daily briefing"
      : "Upgrade to Pro for 5 daily briefings"}
  />
)}

// Example in manual generation:
{credits_remaining < 8 && (
  <UpgradePrompt
    feature="credits"
    currentTier={tier}
    targetTier="starter"
    message="You've used all your lifetime credits. Upgrade for 300 monthly credits + automation."
  />
)}
```

### 5.3 Server-Side Tier Enforcement

```typescript
// src/lib/tier/limits.ts
export const TIER_LIMITS = {
  free: {
    trackers_max: 1,
    daily_slots: 0,
    weekly_slots: 0,
    credits_monthly: 0, // lifetime only
    history_days: 14,
  },
  starter: {
    trackers_max: 5,
    daily_slots: 1,
    weekly_slots: 4,
    credits_monthly: 300,
    history_days: 90,
  },
  pro: {
    trackers_max: 25,
    daily_slots: 5,
    weekly_slots: 20,
    credits_monthly: 1500,
    history_days: 365,
  },
  business: {
    trackers_max: 100,
    daily_slots: 15,
    weekly_slots: 85,
    credits_monthly: 5000,
    history_days: 730,
  },
};

// Always validate on server before allowing actions
export function canCreateTracker(
  profile: Profile,
  currentCount: number,
): boolean {
  return currentCount < TIER_LIMITS[profile.subscription_tier].trackers_max;
}

export function canAssignSlot(
  profile: Profile,
  slotType: "daily" | "weekly",
  currentCount: number,
): boolean {
  const limits = TIER_LIMITS[profile.subscription_tier];
  return slotType === "daily"
    ? currentCount < limits.daily_slots
    : currentCount < limits.weekly_slots;
}
```

---

## Section 6: Curated Trackers & Explore

### 6.1 Explore Page

```typescript
// src/app/(app)/explore/page.tsx
// Two sections: Featured Briefs + Template Library

export default async function ExplorePage() {
  const featuredTrackers = await getFeaturedCuratedTrackers();
  const templateCategories = await getTemplateCategories();

  return (
    <div>
      <PageHeader
        title="Explore"
        subtitle="Browse featured briefs and use templates to create your own trackers"
      />

      <FeaturedSection trackers={featuredTrackers} />

      <TemplateCategoryTabs categories={templateCategories} />

      <TemplateGrid category={selectedCategory} />
    </div>
  );
}
```

### 6.2 Curated Tracker Detail Page

```typescript
// src/app/(app)/explore/[id]/page.tsx
// Shows full digest + clone option

export default async function CuratedTrackerDetailPage({ params }: { params: { id: string } }) {
  const curatedTracker = await getCuratedTracker(params.id);
  const latestDigest = await getLatestDigest(curatedTracker.id);
  const user = await getUser();
  const profile = await getUserProfile(user.id);

  return (
    <div>
      <CuratedTrackerHeader tracker={curatedTracker} />

      {/* Free to view - no credit cost */}
      <DigestView digest={latestDigest} />

      <AskSection
        curatedTrackerId={curatedTracker.id}
        digestId={latestDigest.id}
        creditsRemaining={profile.flex_credits_remaining}
        exampleQuestions={[
          "What changed this week?",
          "Who's affected by these developments?",
          "What's the likely business impact?"
        ]}
      />

      <CloneTrackerButton
        tracker={curatedTracker}
        profile={profile}
      />
    </div>
  );
}
```

### 6.3 Clone Tracker Flow

```typescript
// src/components/CloneTrackerModal.tsx
// Opens when "Use as My Tracker" clicked

interface CloneTrackerModalProps {
  curatedTracker: CuratedTracker;
  profile: UserProfile;
  onSuccess: (newTracker: Tracker) => void;
}

// Modal content:
// 1. Name field (pre-filled, editable)
// 2. Prompt/Topics (pre-filled, editable)
// 3. Schedule selector:
//    - Daily (disabled if no daily slots, shows "Upgrade for daily")
//    - Weekly (disabled if no weekly slots)
//    - Manual (always available)
// 4. If at tracker limit:
//    - Show "Replace existing tracker" dropdown OR
//    - "Upgrade for more trackers" button

async function handleClone() {
  // POST /api/explore/[id]/clone
  // Body: { name, topics, schedule, replacement_tracker_id? }
  // Server logic:
  // 1. Check user's tracker limit
  // 2. If replacement_tracker_id provided, delete old tracker
  // 3. If at limit with no replacement, return error
  // 4. Check if schedule allowed by tier
  // 5. Create new tracker in "My Trackers"
  // 6. Create automation_slot if schedule !== 'manual'
  // 7. Create user_tracker_clone record
  // 8. Return new tracker
}
```

### 6.4 Curated Tracker API Endpoints

```typescript
// GET /api/explore/featured
// Returns featured curated trackers with latest digest preview
{
  trackers: [
    {
      id, title, template_outcome, generation_cadence,
      latest_digest: { id, generated_at, story_count }
    }
  ]
}

// GET /api/explore/templates?category=competitive-intel
// Returns curated trackers filtered by category
{
  categories: ['Competitive Intel', 'Regulation Watch', 'Market Signals', ...],
  trackers: [...]
}

// GET /api/explore/[id]
// Returns full curated tracker + latest digest + example questions
{
  tracker: { id, title, topics, template_outcome, ... },
  latest_digest: { /* full digest content */ },
  example_questions: ['What changed?', 'Who's affected?', ...]
}

// POST /api/explore/[id]/clone
// Body: { name, topics, schedule: 'daily' | 'weekly' | 'manual', replacement_tracker_id? }
// 1. Validate tracker limit (with optional replacement)
// 2. Validate schedule allowed by tier
// 3. Create tracker + slot + clone record
// Returns: { success: true, tracker: { id, ... } }

// POST /api/explore/[id]/ask
// Body: { question: string }
// 1. Check flex_credits_remaining >= 1
// 2. Use cached evidence from curated digest (no web search)
// 3. Deduct 1 credit
// 4. Log transaction
// Returns: { answer, sources_used, credits_used, credits_remaining }
```

### 6.5 Weekly Curated Cron Job

```typescript
// src/inngest/functions/curated-cron.ts
// Runs Monday 6 AM (or separate from daily cron)

export const curatedCron = inngest.createFunction(
  { id: "curated-cron", name: "Weekly curated digest generation" },
  { cron: "0 6 * * 1" }, // Monday 6 AM
  async ({ event, step }) => {
    const curatedTrackers = await step.run("find-curated", async () => {
      return db.trackers.findMany({
        where: {
          is_curated: true,
          generation_cadence: "weekly",
        },
      });
    });

    // Generate digest for each curated tracker (shared across all users)
    await step.sendEvent(
      "fan-out-curated-digests",
      curatedTrackers.map((tracker) => ({
        name: "digest/generate.requested",
        data: {
          tracker_id: tracker.id,
          user_id: null, // No user - system-generated
          triggered_by: "curated_cron",
          is_curated: true,
        },
      })),
    );

    return { processed: curatedTrackers.length };
  },
);
```

---

## Section 7: Pricing & Stripe Integration

### 7.1 Pricing Page

```typescript
// src/app/(marketing)/pricing/page.tsx

export default async function PricingPage() {
  const user = await getUser();
  const currentTier = user ? (await getUserProfile(user.id)).tier : null;

  return (
    <div>
      <PageHeader
        title="Choose Your Plan"
        subtitle="Start free. Upgrade for automation."
      />

      <PricingTable
        currentTier={currentTier}
        tiers={[
          {
            name: 'Free',
            price: '$0',
            period: 'forever',
            description: 'Create one tracker + explore templates',
            features: [
              '1 tracker',
              '0 automation (manual only)',
              '40 lifetime Flex Credits',
              'Browse curated briefs (free)',
              'Ask about briefs (1 credit)',
              '14 days history',
              'Share links'
            ],
            cta: currentTier === null ? 'Start Free' : 'Current Plan',
            ctaHref: currentTier === null ? '/signup' : null,
            highlight: false
          },
          {
            name: 'Starter',
            price: '$7.99',
            period: 'per month',
            description: 'Autopilot for your top priority',
            features: [
              '5 trackers',
              '1 daily + 4 weekly briefings',
              '300 Flex Credits / month',
              'Email delivery',
              '90 days history',
              'All Free features'
            ],
            cta: 'Upgrade to Starter',
            ctaHref: '/api/stripe/create-checkout-session?tier=starter',
            highlight: true // Recommended
          },
          {
            name: 'Pro',
            price: '$19.99',
            period: 'per month',
            description: 'Your daily research stack',
            features: [
              '25 trackers',
              '5 daily + 20 weekly briefings',
              '1,500 Flex Credits / month',
              'Priority generation queue',
              '1 year history',
              'All Starter features'
            ],
            cta: 'Upgrade to Pro',
            ctaHref: '/api/stripe/create-checkout-session?tier=pro',
            highlight: false
          },
          {
            name: 'Business',
            price: '$49.99',
            period: 'per month',
            description: 'Team intelligence at scale',
            features: [
              '100 trackers',
              '15 daily + 85 weekly briefings',
              '5,000 Flex Credits / month',
              'Shared workspaces',
              '2 years history',
              'All Pro features'
            ],
            cta: 'Contact Sales',
            ctaHref: '/contact',
            highlight: false
          }
        ]}
      />

      <PricingFAQ />
    </div>
  );
}
```

### 7.2 Stripe Setup

**Environment Variables:**

```env
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_STARTER_PRICE_ID=price_...
STRIPE_PRO_PRICE_ID=price_...
STRIPE_BUSINESS_PRICE_ID=price_...
```

### 7.3 Stripe Checkout Endpoint

```typescript
// POST /api/stripe/create-checkout-session
// Body: { tier: 'starter' | 'pro' | 'business' }

export async function POST(req: Request) {
  const { tier } = await req.json();
  const user = await getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const priceId = {
    starter: process.env.STRIPE_STARTER_PRICE_ID,
    pro: process.env.STRIPE_PRO_PRICE_ID,
    business: process.env.STRIPE_BUSINESS_PRICE_ID,
  }[tier];

  const session = await stripe.checkout.sessions.create({
    customer_email: user.email,
    line_items: [{ price: priceId, quantity: 1 }],
    mode: "subscription",
    success_url: `${process.env.NEXT_PUBLIC_URL}/settings?upgrade_success=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_URL}/pricing?upgrade_cancelled=true`,
    metadata: {
      user_id: user.id,
      tier: tier,
    },
  });

  return NextResponse.json({ url: session.url });
}
```

### 7.4 Stripe Webhook Handler

```typescript
// POST /api/webhooks/stripe
// Handles Stripe webhook events

export async function POST(req: Request) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (err) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
      await handleCheckoutCompleted(event.data.object);
      break;
    case "customer.subscription.updated":
      await handleSubscriptionUpdated(event.data.object);
      break;
    case "customer.subscription.deleted":
      await handleSubscriptionDeleted(event.data.object);
      break;
  }

  return NextResponse.json({ received: true });
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const { user_id, tier } = session.metadata!;

  // Update user's profile with new tier
  await db.profiles.update({
    where: { user_id },
    data: {
      subscription_tier: tier,
      stripe_customer_id: session.customer as string,
      stripe_subscription_id: session.subscription as string,
      ...getTierLimits(tier),
      credits_reset_date: addMonths(new Date(), 1),
    },
  });

  // Send confirmation email
  await sendEmail({
    to: session.customer_email!,
    subject: `Welcome to ${tier.charAt(0).toUpperCase() + tier.slice(1)}!`,
    template: "upgrade-confirmation",
    data: { tier, limits: getTierLimits(tier) },
  });
}

function getTierLimits(tier: string) {
  return {
    starter: {
      daily_slots: 1,
      weekly_slots: 4,
      flex_credits_remaining: 300,
      flex_credits_monthly_allowance: 300,
      history_retention_days: 90,
    },
    pro: {
      daily_slots: 5,
      weekly_slots: 20,
      flex_credits_remaining: 1500,
      flex_credits_monthly_allowance: 1500,
      history_retention_days: 365,
    },
    business: {
      daily_slots: 15,
      weekly_slots: 85,
      flex_credits_remaining: 5000,
      flex_credits_monthly_allowance: 5000,
      history_retention_days: 730,
    },
  }[tier];
}
```

---

## Section 8: Settings & User Dashboard

### 8.1 Settings Page

```typescript
// src/app/(app)/settings/page.tsx

export default async function SettingsPage() {
  const user = await getUser();
  const profile = await getUserProfile(user.id);
  const recentTransactions = await getCreditTransactions(user.id, { limit: 10 });

  return (
    <div>
      <PageHeader title="Settings" />

      <SettingsSection title="Account">
        <AccountInfo
          email={user.email}
          tier={profile.subscription_tier}
          billingCycle={profile.billing_cycle_end}
        />
        {profile.subscription_tier !== 'business' && (
          <UpgradeButton tier={profile.subscription_tier} />
        )}
      </SettingsSection>

      <SettingsSection title="Flex Credits">
        <CreditBalance
          remaining={profile.flex_credits_remaining}
          monthlyAllowance={profile.flex_credits_monthly_allowance}
          resetsAt={profile.credits_reset_date}
          tier={profile.subscription_tier}
        />
        <CreditUsageHistory transactions={recentTransactions} />
      </SettingsSection>

      <SettingsSection title="Email Delivery">
        <EmailPreferences
          enabled={profile.email_delivery_enabled}
          sendTime={profile.email_send_time}
          tier={profile.subscription_tier}
          onUpdate={handleEmailPreferencesUpdate}
        />
      </SettingsSection>

      <SettingsSection title="Automation Slots">
        <SlotsSummary
          daily={{ used: profile.daily_slots_used, max: profile.daily_slots }}
          weekly={{ used: profile.weekly_slots_used, max: profile.weekly_slots }}
        />
        <Link href="/trackers">Manage Trackers →</Link>
      </SettingsSection>

      {profile.stripe_customer_id && (
        <SettingsSection title="Subscription">
          <SubscriptionManagement
            customerId={profile.stripe_customer_id}
            subscriptionId={profile.stripe_subscription_id}
            tier={profile.subscription_tier}
          />
        </SettingsSection>
      )}
    </div>
  );
}
```

### 8.2 Profile API Endpoint

```typescript
// GET /api/profile
// Returns user's profile with all tier info and limits
{
  email: "user@example.com",
  tier: "starter",
  trackers_count: 3,
  trackers_max: 5,
  daily_slots: 1,
  daily_slots_max: 1,
  daily_slots_used: 1,
  weekly_slots: 4,
  weekly_slots_max: 4,
  weekly_slots_used: 2,
  credits_remaining: 187,
  credits_monthly_allowance: 300,
  credits_reset_date: "2026-03-01T00:00:00Z",
  email_delivery_enabled: true,
  email_send_time: "07:00",
  history_retention_days: 90,
  stripe_customer_id: "cus_...",
  stripe_subscription_id: "sub_..."
}

// PATCH /api/profile
// Body: { email_delivery_enabled?, email_send_time? }
// Updates user preferences
// Returns updated profile
```

---

## Testing Strategy

### Authentication Testing

- [ ] Email/password signup creates user with free tier
- [ ] Google OAuth signup creates user with free tier
- [ ] Login with email/password works
- [ ] Login with Google OAuth works
- [ ] Password reset request sends email
- [ ] Password reset link validates correctly
- [ ] Password reset link expires after 1 hour
- [ ] Password reset link is single-use only
- [ ] Rate limiting prevents password reset abuse
- [ ] Invalid credentials show appropriate errors
- [ ] All auth pages are mobile-responsive
- [ ] All auth pages meet WCAG AA accessibility

### Tier System Testing

- [ ] Free users can create 1 tracker maximum
- [ ] Free users cannot assign trackers to daily/weekly slots
- [ ] Paid users can create trackers up to tier limit
- [ ] Paid users can assign trackers to slots per tier limits
- [ ] Slot assignment enforces tier limits server-side
- [ ] Manual generation checks credits >= 8
- [ ] Manual generation deducts credits correctly
- [ ] Credit balance displays correctly in header
- [ ] Credit reset cron runs correctly for paid tiers
- [ ] Free tier credits never reset (lifetime)
- [ ] Upgrade prompts show correct tier and pricing

### Automation Testing

- [ ] Daily cron only generates for trackers in automation_slots
- [ ] Weekly cron only generates for trackers in automation_slots
- [ ] Email delivery only sends to paid tier users
- [ ] Curated trackers generate weekly
- [ ] System-generated digests don't consume user credits

### Curated Trackers Testing

- [ ] Explore page shows featured curated trackers
- [ ] Curated tracker detail page shows full digest
- [ ] Ask on curated tracker deducts 1 credit
- [ ] Clone enforces tracker limits (blocks or offers replacement)
- [ ] Clone enforces schedule limits (Free can only do Manual)
- [ ] Cloned tracker appears in "My Trackers"
- [ ] Template categories filter correctly

### Stripe Testing

- [ ] Checkout session creates correctly
- [ ] Successful payment updates tier
- [ ] Successful payment provisions slots/credits
- [ ] Webhook signature validation works
- [ ] Subscription updates handled correctly
- [ ] Subscription cancellation handled correctly

---

## File Reference

### Authentication Files

- `supabase/migrations/001_password_reset_tokens.sql`
- `src/app/login/page.tsx`
- `src/app/signup/page.tsx`
- `src/app/forgot-password/page.tsx`
- `src/app/reset-password/page.tsx`
- `src/app/api/auth/signup/route.ts`
- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/forgot-password/route.ts`
- `src/app/api/auth/reset-password/route.ts`
- `src/app/api/auth/verify-reset-token/route.ts`
- `src/lib/auth/password-validation.ts`
- `src/lib/auth/password-reset.ts`
- `src/lib/email/templates/password-reset.tsx`
- `src/components/PasswordInput.tsx`
- `src/components/PasswordStrengthIndicator.tsx`
- `src/middleware.ts` (updated with auth paths)

### Database Schema Files

- `supabase/migrations/002_profiles_table.sql`
- `supabase/migrations/003_credit_transactions.sql`
- `supabase/migrations/004_automation_slots.sql`
- `supabase/migrations/005_curated_trackers.sql`
- `supabase/migrations/006_user_tracker_subscriptions.sql`
- `supabase/migrations/007_seed_curated_trackers.sql`

### API Endpoints

- `src/app/api/credits/balance/route.ts`
- `src/app/api/credits/transactions/route.ts`
- `src/app/api/digest/generate-manual/route.ts`
- `src/app/api/trackers/route.ts`
- `src/app/api/trackers/[id]/route.ts`
- `src/app/api/trackers/[id]/schedule/route.ts`
- `src/app/api/explore/featured/route.ts`
- `src/app/api/explore/templates/route.ts`
- `src/app/api/explore/[id]/route.ts`
- `src/app/api/explore/[id]/clone/route.ts`
- `src/app/api/explore/[id]/ask/route.ts`
- `src/app/api/stripe/create-checkout-session/route.ts`
- `src/app/api/webhooks/stripe/route.ts`
- `src/app/api/profile/route.ts`

### Pages

- `src/app/(marketing)/landing/page.tsx`
- `src/app/(marketing)/pricing/page.tsx`
- `src/app/(app)/trackers/page.tsx` (renamed from feed)
- `src/app/(app)/explore/page.tsx`
- `src/app/(app)/explore/[id]/page.tsx`
- `src/app/(app)/settings/page.tsx`

### Components

- `src/components/CreditBalance.tsx`
- `src/components/TrackerCard.tsx`
- `src/components/SlotAssignment.tsx`
- `src/components/UpgradePrompt.tsx`
- `src/components/CuratedTrackerCard.tsx`
- `src/components/CloneTrackerModal.tsx`
- `src/components/PricingTable.tsx`
- `src/contexts/ProfileContext.tsx`

### Background Jobs

- `src/inngest/functions/credit-reset.ts`
- `src/inngest/functions/daily-cron.ts` (updated)
- `src/inngest/functions/weekly-cron.ts` (updated)
- `src/inngest/functions/curated-cron.ts`

### Utilities

- `src/lib/tier/limits.ts`
- `src/lib/db/repositories/profile-repository.ts`
- `src/lib/db/repositories/automation-slot-repository.ts`
- `src/lib/db/repositories/credit-transaction-repository.ts`

---

## Tier Limits Quick Reference

| Limit          | Free        | Starter   | Pro         | Business    |
| -------------- | ----------- | --------- | ----------- | ----------- |
| Trackers       | 1           | 5         | 25          | 100         |
| Daily Slots    | 0           | 1         | 5           | 15          |
| Weekly Slots   | 0           | 4         | 20          | 85          |
| Flex Credits   | 40 lifetime | 300/month | 1,500/month | 5,000/month |
| History        | 14 days     | 90 days   | 1 year      | 2 years     |
| Email          | No          | Yes       | Yes         | Yes         |
| Priority Queue | No          | No        | Yes         | Yes         |

---

## Success Criteria

### Authentication

- [ ] Users can sign up with email/password
- [ ] Users can sign up with Google OAuth
- [ ] Users can log in with email/password
- [ ] Users can log in with Google OAuth
- [ ] Password reset flow works end-to-end
- [ ] Reset tokens expire correctly (1 hour)
- [ ] Rate limiting prevents abuse
- [ ] All auth pages are accessible (WCAG AA)

### Tier Enforcement

- [ ] Free users blocked from creating 2nd tracker
- [ ] Free users cannot assign daily/weekly slots
- [ ] Manual generation checks and deducts credits
- [ ] Credit balance displays in header
- [ ] When credits = 0, "Generate Now" disabled with upgrade prompt
- [ ] Paid users can assign trackers to slots per tier limits
- [ ] All upgrade prompts show correct target tier

### Automation

- [ ] Daily/weekly crons only generate for slotted trackers
- [ ] Email delivery only sends to paid tier users
- [ ] Curated trackers generate weekly
- [ ] System-generated digests don't consume user credits

### Conversion

- [ ] Free users can view curated trackers
- [ ] Clone enforces limits (replacement or upgrade)
- [ ] Free users hit limits after cloning (upgrade prompt shown)
- [ ] Paid upgrades complete via Stripe
- [ ] Tier provisioning success rate 100%

---

## Document History

- **v1.0** (2026-02-10): Initial implementation plan with phased rollout
- **v2.0** (2026-02-10): Clean slate version with complete auth system, no backwards compatibility
