# Implementation Plan: Tier System & Freemium Model

**Document Version:** 1.0
**Date:** February 10, 2026
**Status:** Draft for Review
**Author:** UX Design Review

---

## Executive Summary

This document outlines the implementation plan to transform the current MVP into a production-ready freemium SaaS with proper tier-based feature gating, Flex Credits system, automation scheduling, and conversion funnels.

**Current State:** MVP has content generation and email delivery working, but zero tier enforcement and no business model.

**Target State:** Functional freemium SaaS with:
- 4-tier system (Anonymous, Free, Starter, Pro, Business)
- Flex Credits for usage metering
- Automation slots as core paid value
- Curated trackers for free tier value
- Clear conversion levers throughout UX

**Timeline:** 6-8 weeks across 3 phases

---

## Tier Structure (Source of Truth)

| Tier | Price | Trackers | Automation | Flex Credits | History | Key Value |
|------|-------|----------|------------|--------------|---------|-----------|
| **Anonymous** | Free | 0 | None | 0 | None | Landing page only - CTA to sign up |
| **Free** | $0 | 1 | **None** | 40 lifetime | 14 days | Try it, prove value, no automation |
| **Starter** | $7.99/mo | 5 | 1 daily + 4 weekly | 300/month | 90 days | Autopilot for top priority |
| **Pro** | $19.99/mo | 25 | 5 daily + 20 weekly | 1,500/month | 1 year | Full research stack |
| **Business** | $49.99/mo | 100 | 15 daily + 85 weekly | 5,000/month | 2 years | Team intelligence |

### Core Concepts

1. **Trackers Saved** - How many topics user can create and save
2. **Automation (Daily/Weekly Slots)** - Scheduled generation that doesn't consume credits (core paid value)
3. **Flex Credits** - Currency for manual actions:
   - Ask question (evidence-only): ~1 credit
   - Manual refresh: ~8 credits
   - Ask with Live Web: ~10 credits
4. **Free tier has ZERO automation** - Must manually trigger with lifetime credits (this is the conversion lever)

---

## Phase 1: Foundation (Must Have for Launch)

**Duration:** 2-3 weeks
**Goal:** Make the tier system functional with basic automation

### 1.1 Update Database Schema

**New fields in `profiles` table:**
```sql
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS
  subscription_tier VARCHAR(20) DEFAULT 'free'
    CHECK (subscription_tier IN ('free', 'starter', 'pro', 'business')),
  flex_credits_remaining INTEGER DEFAULT 40,
  flex_credits_monthly_allowance INTEGER DEFAULT 0,
  daily_slots INTEGER DEFAULT 0,
  weekly_slots INTEGER DEFAULT 0,
  credits_reset_date TIMESTAMP,
  history_retention_days INTEGER DEFAULT 14;
```

**New table: `credit_transactions`**
```sql
CREATE TABLE credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  action_type VARCHAR(50) NOT NULL
    CHECK (action_type IN ('ask', 'manual_refresh', 'ask_live_web')),
  related_id UUID,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_credit_transactions_user_id ON credit_transactions(user_id);
CREATE INDEX idx_credit_transactions_created_at ON credit_transactions(created_at DESC);
```

**New table: `automation_slots`**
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

**Data migration:**
```sql
-- Migrate existing users to free tier
UPDATE profiles
SET subscription_tier = 'free',
    flex_credits_remaining = 40,
    flex_credits_monthly_allowance = 0,
    daily_slots = 0,
    weekly_slots = 0,
    history_retention_days = 14
WHERE subscription_tier IS NULL OR subscription_tier = 'free';
```

### 1.2 Implement Flex Credits System

**API Endpoints:**

```typescript
// GET /api/credits/balance
// Returns current credit balance and reset date
{
  remaining: 120,
  monthly_allowance: 300,
  resets_at: "2026-03-01T00:00:00Z",
  tier: "starter"
}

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

**UI Components:**

```typescript
// src/components/CreditBalance.tsx
// Header component showing current credit balance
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

**Credit Reset Cron Job:**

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
  { cron: "0 0 * * *" }, // Daily at midnight UTC
  async ({ event, step }) => {
    const usersToReset = await step.run("find-users", async () => {
      return db.profiles.findMany({
        where: {
          subscription_tier: { in: ['starter', 'pro', 'business'] },
          credits_reset_date: { lte: new Date() }
        }
      });
    });

    for (const user of usersToReset) {
      await step.run(`reset-${user.id}`, async () => {
        await db.profiles.update({
          where: { id: user.id },
          data: {
            flex_credits_remaining: user.flex_credits_monthly_allowance,
            credits_reset_date: addMonths(new Date(), 1)
          }
        });

        await db.creditTransactions.create({
          data: {
            user_id: user.id,
            amount: user.flex_credits_monthly_allowance,
            action_type: 'monthly_reset',
            metadata: { reset_date: new Date() }
          }
        });
      });
    }
  }
);
```

### 1.3 Build Tracker Management UI

**Current Issue:** Feed page loads ONE set of preferences from localStorage (ephemeral, not saved)

**New Architecture:**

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

**Tracker Card Component:**

```typescript
// src/components/TrackerCard.tsx
interface TrackerCardProps {
  tracker: Tracker;
  slotType: 'daily' | 'weekly' | 'manual';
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

**API Endpoints:**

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

### 1.4 Implement Slot Assignment System

**Slot Assignment UI:**

```typescript
// src/components/SlotAssignment.tsx
// Modal or inline component for assigning tracker to slot

interface SlotAssignmentProps {
  tracker: Tracker;
  currentSlot: 'daily' | 'weekly' | 'manual';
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

**API Endpoint:**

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

**Cron Job Updates:**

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
          slot_type: 'daily',
          is_active: true
        },
        include: { tracker: true, user: true }
      });
    });

    // Fan out digest generation for each slot
    await step.sendEvent("fan-out-digests",
      slots.map(slot => ({
        name: "digest/generate.requested",
        data: {
          tracker_id: slot.tracker_id,
          user_id: slot.user_id,
          triggered_by: 'daily_cron'
        }
      }))
    );

    return { processed: slots.length };
  }
);

// Similar update for weekly cron (Monday 6 AM)
```

### 1.5 Auth Gate for Anonymous Users

**Middleware:**

```typescript
// src/middleware.ts
import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();
  const supabase = createMiddlewareClient({ req, res });
  const { data: { session } } = await supabase.auth.getSession();

  const publicPaths = [
    '/',
    '/landing',
    '/login',
    '/signup',
    '/forgot-password',
    '/reset-password',
    '/pricing',
    '/explore',
  ];

  const isPublicPath = publicPaths.some(path =>
    req.nextUrl.pathname === path ||
    req.nextUrl.pathname.startsWith('/share/')
  );

  // Redirect unauthenticated users trying to access app
  if (!session && !isPublicPath) {
    const redirectUrl = new URL('/', req.url);
    redirectUrl.searchParams.set('redirect', req.nextUrl.pathname);
    return NextResponse.redirect(redirectUrl);
  }

  return res;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
```

**Landing Page:**

```typescript
// src/app/(marketing)/landing/page.tsx
// Public marketing page for anonymous users

export default function LandingPage() {
  return (
    <div>
      <Hero
        headline="Stay on top of what matters—without checking 20 tabs"
        subheadline="Create trackers in plain English. Get daily or weekly briefings with cited sources."
        primaryCTA={{ text: "Start Free", href: "/signup" }}
        secondaryCTA={{ text: "See Examples", href: "/explore" }}
      />

      <HowItWorks steps={[
        { title: "Create a tracker", example: "Competitor pricing changes in Canada" },
        { title: "Get briefings", description: "daily or weekly digests with sources" },
        { title: "Ask questions", example: "What changed? Who's impacted?" }
      ]} />

      <ValueProps items={[
        "Competitive intel without manual monitoring",
        "Policy/reg updates summarized with citations",
        "Market signals in readable daily brief",
        "Faster decisions with Ask grounded to sources"
      ]} />

      <Pricing highlightTier="starter" />

      <FAQ />

      <FinalCTA />
    </div>
  );
}
```

**Authentication Flows:**

```
1. SIGNUP FLOW (New Users)
Anonymous → Lands on / → Sees landing page → Clicks "Start Free"
          → /signup
          → Options:
             a) Google OAuth → Auth callback → Create user
             b) Email/Password → Enter email, password, confirm → Create user
          → Supabase creates user with default profile:
             - subscription_tier: 'free'
             - flex_credits_remaining: 40
             - daily_slots: 0
             - weekly_slots: 0
          → Redirect to /trackers (empty state)
          → Prompt: "Create your first tracker"
          → After creation: "Upgrade to Starter to schedule daily briefings"

2. LOGIN FLOW (Existing Users)
User → /login
     → Options:
        a) Google OAuth → Auth callback → Dashboard
        b) Email/Password → Enter credentials → Validate → Dashboard
        c) Forgot password? → /forgot-password (see flow 3)

3. PASSWORD RESET FLOW
User → /login → Click "Forgot password?"
     → /forgot-password
     → Enter email → Submit
     → Server:
        - Generate secure reset token (expires in 1 hour)
        - Send email with reset link
        - Store token in database with user_id and expiry
     → User receives email
     → Click reset link → /reset-password?token=xxx
     → Server validates token:
        - Token exists and not expired?
        - Token not already used?
     → If valid: Show password reset form
        - Enter new password + confirm
        - Submit → Update password in database
        - Mark token as used
        - Redirect to /login with success message
     → If invalid/expired: Show error + link to request new reset
```

### 1.6 Authentication System Implementation

**Purpose:** Implement email/password authentication alongside Google OAuth with password recovery functionality.

#### Database Schema Updates

**Add password reset tokens table:**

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

#### API Endpoints

```typescript
// POST /api/auth/signup
// Body: { email, password }
// 1. Validate email format and password strength
// 2. Check if email already exists
// 3. Create user in Supabase Auth
// 4. Create profile with free tier defaults
// 5. Send welcome email (optional)
// Returns: { success: true, user: { id, email } }

// POST /api/auth/login
// Body: { email, password }
// 1. Validate credentials with Supabase Auth
// 2. Create session
// 3. Return session token
// Returns: { success: true, session: { ... } }

// POST /api/auth/forgot-password
// Body: { email }
// 1. Find user by email
// 2. Generate secure random token (crypto.randomBytes)
// 3. Store token with expiry (1 hour from now)
// 4. Send email with reset link
// 5. Always return success (prevent email enumeration)
// Returns: { success: true, message: "Reset email sent if account exists" }

// POST /api/auth/reset-password
// Body: { token, new_password }
// 1. Validate token exists and not expired
// 2. Validate token not already used
// 3. Validate new password strength
// 4. Update user password in Supabase Auth
// 5. Mark token as used
// 6. Invalidate all existing sessions (optional)
// Returns: { success: true, message: "Password reset successful" }

// GET /api/auth/verify-reset-token?token=xxx
// 1. Check if token exists
// 2. Check if token is expired
// 3. Check if token already used
// Returns: { valid: true } or { valid: false, reason: 'expired' | 'used' | 'not_found' }
```

#### Password Requirements

```typescript
// src/lib/auth/password-validation.ts
export const PASSWORD_REQUIREMENTS = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecialChar: false, // Optional for "Strong" rating
};

export function validatePassword(password: string): {
  valid: boolean;
  strength: 'weak' | 'medium' | 'strong';
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < PASSWORD_REQUIREMENTS.minLength) {
    errors.push(`Password must be at least ${PASSWORD_REQUIREMENTS.minLength} characters`);
  }

  if (PASSWORD_REQUIREMENTS.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push('Password must include at least one uppercase letter');
  }

  if (PASSWORD_REQUIREMENTS.requireLowercase && !/[a-z]/.test(password)) {
    errors.push('Password must include at least one lowercase letter');
  }

  if (PASSWORD_REQUIREMENTS.requireNumber && !/\d/.test(password)) {
    errors.push('Password must include at least one number');
  }

  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  const strength =
    password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password)
      ? hasSpecialChar
        ? 'strong'
        : 'medium'
      : 'weak';

  return {
    valid: errors.length === 0,
    strength,
    errors,
  };
}
```

#### Reset Token Security

```typescript
// src/lib/auth/password-reset.ts
import crypto from 'crypto';

export function generateResetToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function getTokenExpiry(): Date {
  const expiry = new Date();
  expiry.setHours(expiry.getHours() + 1); // 1 hour from now
  return expiry;
}

export async function createResetToken(userId: string): Promise<string> {
  const token = generateResetToken();
  const expiresAt = getTokenExpiry();

  await db.passwordResetTokens.create({
    data: {
      user_id: userId,
      token,
      expires_at: expiresAt,
    },
  });

  return token;
}

export async function validateResetToken(token: string): Promise<{
  valid: boolean;
  reason?: 'not_found' | 'expired' | 'already_used';
  userId?: string;
}> {
  const resetToken = await db.passwordResetTokens.findUnique({
    where: { token },
  });

  if (!resetToken) {
    return { valid: false, reason: 'not_found' };
  }

  if (resetToken.used_at) {
    return { valid: false, reason: 'already_used' };
  }

  if (new Date() > resetToken.expires_at) {
    return { valid: false, reason: 'expired' };
  }

  return { valid: true, userId: resetToken.user_id };
}
```

#### Email Templates

```typescript
// src/lib/email/templates/password-reset.tsx
export function PasswordResetEmail({ resetLink, expiresInMinutes = 60 }: {
  resetLink: string;
  expiresInMinutes?: number;
}) {
  return (
    <Html>
      <Head />
      <Body>
        <Container>
          <Heading>Reset Your Password</Heading>
          <Text>
            You requested to reset your password. Click the button below to set a new password.
          </Text>
          <Button href={resetLink}>Reset Password</Button>
          <Text>
            This link will expire in {expiresInMinutes} minutes.
          </Text>
          <Text>
            If you didn't request this, you can safely ignore this email.
          </Text>
          <Hr />
          <Text>
            Or copy and paste this link into your browser:
            <br />
            {resetLink}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
```

#### Rate Limiting

```typescript
// Apply rate limiting to password reset endpoint
// Max 3 reset requests per 15 minutes per IP
// Max 5 reset requests per hour per email

// src/app/api/auth/forgot-password/route.ts
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

const ipRatelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(3, '15 m'),
  analytics: true,
});

const emailRatelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, '1 h'),
  analytics: true,
});

export async function POST(req: Request) {
  const { email } = await req.json();
  const ip = req.headers.get('x-forwarded-for') || 'unknown';

  // Check IP rate limit
  const ipCheck = await ipRatelimit.limit(`reset_ip_${ip}`);
  if (!ipCheck.success) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429 }
    );
  }

  // Check email rate limit
  const emailCheck = await emailRatelimit.limit(`reset_email_${email}`);
  if (!emailCheck.success) {
    // Still return success to prevent email enumeration
    return NextResponse.json({
      success: true,
      message: 'Reset email sent if account exists',
    });
  }

  // ... rest of password reset logic
}
```

#### Security Checklist

- [ ] Passwords hashed with bcrypt (handled by Supabase Auth)
- [ ] Reset tokens are cryptographically secure random bytes
- [ ] Reset tokens expire in 1 hour
- [ ] Reset tokens are single-use only
- [ ] Rate limiting on reset requests (IP and email)
- [ ] Email enumeration prevented (always show success)
- [ ] HTTPS enforced in production
- [ ] Password requirements enforced on client AND server
- [ ] Tokens stored with indexes for fast lookup and cleanup
- [ ] Old/expired tokens cleaned up via cron job (optional)

#### Acceptance Criteria

- [ ] Users can sign up with email/password
- [ ] Users can sign up with Google OAuth
- [ ] Users can log in with email/password
- [ ] Users can log in with Google OAuth
- [ ] Users can request password reset from login page
- [ ] Reset email sent within 30 seconds
- [ ] Reset link expires in 1 hour
- [ ] Reset link is single-use only
- [ ] Invalid/expired tokens show appropriate error
- [ ] Password strength indicator works correctly
- [ ] Password requirements enforced on submission
- [ ] Rate limiting prevents abuse
- [ ] No email enumeration vulnerability
- [ ] All auth pages mobile-responsive
- [ ] All auth pages accessible (WCAG AA)

---

### 1.7 Tier-Based Feature Gating

**Profile Context Provider:**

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

**Feature Gates:**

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

**Acceptance Criteria for Phase 1:**

**Authentication:**
- [ ] Users can sign up with email/password
- [ ] Users can sign up with Google OAuth
- [ ] Users can log in with email/password
- [ ] Users can log in with Google OAuth
- [ ] Password reset flow works end-to-end
- [ ] Reset tokens expire correctly
- [ ] Rate limiting prevents abuse

**Authorization & Gating:**
- [ ] Anonymous users cannot access /trackers or /settings (redirected to /)
- [ ] Anonymous users CAN access /explore (public)
- [ ] After signup, users land on /trackers with 0 trackers
- [ ] Free users can create 1 tracker maximum (blocked from 2nd with upgrade prompt)
- [ ] Free users cannot assign trackers to daily/weekly slots (only "Manual Only")

**Credits & Generation:**
- [ ] Clicking "Generate Now" checks credits >= 8 and shows cost
- [ ] After manual generation, credits deduct correctly (40 → 32)
- [ ] Credit balance displays in header
- [ ] When credits = 0, "Generate Now" disabled with upgrade prompt

**Automation:**
- [ ] Paid users (after Stripe in Phase 2) can assign trackers to slots per tier limits
- [ ] Daily/weekly cron jobs only generate for trackers in automation_slots (not all)
- [ ] Email delivery only sends to paid tier users
- [ ] All upgrade prompts show correct target tier and pricing

---

## Phase 2: Free Tier Value & Conversion

**Duration:** 2-3 weeks
**Goal:** Give free users value to explore before asking them to pay

### 2.1 Explore Section & Curated Trackers

**Purpose:** Shared, read-only tracker "channels" that provide free value while teaching users how to craft their own trackers

**Key Insight:** Curated trackers are generated ONCE per cadence (typically weekly) and shared across all users. This provides:
- Free value boost with near-zero marginal cost
- Tracker education (doubles as templates users can clone)
- Maintains positioning: "The product is your custom automation, not categories"

**Database Schema Updates:**

```sql
-- Add curated tracker fields to trackers table
ALTER TABLE trackers ADD COLUMN IF NOT EXISTS
  is_curated BOOLEAN DEFAULT false,
  generation_cadence VARCHAR(10) CHECK (generation_cadence IN ('daily', 'weekly')),
  is_featured BOOLEAN DEFAULT false,
  template_category VARCHAR(50),
  template_outcome TEXT;

-- Create user_tracker_clones table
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

**Seed Curated Trackers:**

```sql
-- Insert 10-20 system-owned curated trackers
INSERT INTO trackers (owned_by_user_id, title, topics, locale, timeframe, is_curated, generation_cadence, template_category, template_outcome) VALUES
  (NULL, 'AI & Machine Learning', ARRAY['artificial intelligence', 'machine learning', 'AI breakthroughs'], 'en-US', '7d', true, 'weekly', 'Technology', 'Track AI breakthroughs and research developments'),
  (NULL, 'Climate Tech & Clean Energy', ARRAY['climate technology', 'clean energy', 'sustainability'], 'en-US', '7d', true, 'weekly', 'Climate', 'Monitor clean energy innovations and climate policy'),
  (NULL, 'Competitor Pricing Changes', ARRAY['competitor pricing', 'pricing announcements', 'discount strategies'], 'en-US', '7d', true, 'weekly', 'Competitive Intel', 'Track competitor pricing updates and promotions'),
  (NULL, 'SaaS Market Trends', ARRAY['SaaS market', 'B2B software', 'enterprise software'], 'en-US', '7d', true, 'weekly', 'Market Intelligence', 'Stay current on SaaS industry trends'),
  (NULL, 'BC Housing Policy', ARRAY['BC housing policy', 'Vancouver real estate', 'zoning changes'], 'en-CA', '7d', true, 'weekly', 'Regulation Watch', 'Monitor housing policy updates in BC'),
  (NULL, 'Tech Layoffs & Hiring', ARRAY['tech layoffs', 'hiring freezes', 'tech recruiting'], 'en-US', '7d', true, 'weekly', 'Job Market', 'Track tech industry employment trends'),
  (NULL, 'Security Advisories', ARRAY['security vulnerabilities', 'CVE', 'security patches'], 'en-US', '7d', true, 'weekly', 'Product Updates', 'Stay informed on critical security issues'),
  (NULL, 'Startup Funding Rounds', ARRAY['startup funding', 'venture capital', 'Series A'], 'en-US', '7d', true, 'weekly', 'Market Signals', 'Monitor startup investment activity'),
  -- Add 10-12 more...
  ;

-- Mark featured trackers
UPDATE trackers SET is_featured = true
WHERE title IN ('AI & Machine Learning', 'Climate Tech & Clean Energy', 'Competitor Pricing Changes', 'SaaS Market Trends')
  AND is_curated = true;
```

**Explore Page:**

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

// src/components/CuratedTrackerCard.tsx
interface CuratedTrackerCardProps {
  tracker: CuratedTracker;
  latestDigest?: Digest;
}

// Card shows:
// - Title + icon
// - 1-line outcome/description
// - Cadence badge ("Weekly")
// - Last generated date
// - [Preview Latest Brief] button
// - [Use as My Tracker] button (primary CTA)
```

**Curated Tracker Detail Page:**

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

**Clone Flow:**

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

**API Endpoints:**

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

**Weekly Cron for Curated Trackers:**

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
          generation_cadence: 'weekly'
        }
      });
    });

    // Generate digest for each curated tracker (shared across all users)
    await step.sendEvent("fan-out-curated-digests",
      curatedTrackers.map(tracker => ({
        name: "digest/generate.requested",
        data: {
          tracker_id: tracker.id,
          user_id: null, // No user - system-generated
          triggered_by: 'curated_cron',
          is_curated: true
        }
      }))
    );

    return { processed: curatedTrackers.length };
  }
);
```

### 2.2 Navigation Update

**Header Navigation:**

```
Before: Feed | Settings | Profile
After:  Explore | My Trackers | Settings
```

```typescript
// src/components/Navigation.tsx
const NAV_ITEMS = [
  { label: 'Explore', href: '/explore', icon: CompassIcon },
  { label: 'My Trackers', href: '/trackers', icon: LayersIcon },
  { label: 'Settings', href: '/settings', icon: SettingsIcon },
];

// Mobile: Bottom tab navigation
// Desktop: Horizontal nav in header
```

**Route Rename:**

```bash
# Rename /feed to /trackers
mv src/app/(app)/feed src/app/(app)/trackers

# Update all internal links from /feed to /trackers
# Update redirect in middleware if needed
```

### 2.3 Pricing Page

**Purpose:** Clear tier comparison emphasizing automation as key differentiator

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

**Pricing Copy (from tiering doc):**

- **Free:** "Try one tracker with lifetime credits" - "Generate real digests and ask questions. Upgrade for automation."
- **Starter:** "Autopilot for your top priority" - "1 daily briefing + weekly tracking for the rest."
- **Pro:** "Your daily research stack" - "5 daily briefings, 25 trackers, and deeper Ask."
- **Business:** "Team intelligence at scale" - "More daily briefings, more trackers, and shared workflows."

### 2.4 Stripe Integration

**Stripe Setup:**

1. Create Stripe products:
   - Starter: $7.99/month (recurring)
   - Pro: $19.99/month (recurring)
   - Business: $49.99/month (recurring)

2. Store product IDs in environment variables:
```env
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_STARTER_PRICE_ID=price_...
STRIPE_PRO_PRICE_ID=price_...
STRIPE_BUSINESS_PRICE_ID=price_...
```

**API Endpoints:**

```typescript
// POST /api/stripe/create-checkout-session
// Body: { tier: 'starter' | 'pro' | 'business' }

export async function POST(req: Request) {
  const { tier } = await req.json();
  const user = await getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const priceId = {
    starter: process.env.STRIPE_STARTER_PRICE_ID,
    pro: process.env.STRIPE_PRO_PRICE_ID,
    business: process.env.STRIPE_BUSINESS_PRICE_ID,
  }[tier];

  const session = await stripe.checkout.sessions.create({
    customer_email: user.email,
    line_items: [{ price: priceId, quantity: 1 }],
    mode: 'subscription',
    success_url: `${process.env.NEXT_PUBLIC_URL}/settings?upgrade_success=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_URL}/pricing?upgrade_cancelled=true`,
    metadata: {
      user_id: user.id,
      tier: tier,
    },
  });

  return NextResponse.json({ url: session.url });
}

// POST /api/webhooks/stripe
// Handles Stripe webhook events

export async function POST(req: Request) {
  const body = await req.text();
  const sig = req.headers.get('stripe-signature')!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  switch (event.type) {
    case 'checkout.session.completed':
      await handleCheckoutCompleted(event.data.object);
      break;
    case 'customer.subscription.updated':
      await handleSubscriptionUpdated(event.data.object);
      break;
    case 'customer.subscription.deleted':
      await handleSubscriptionDeleted(event.data.object);
      break;
  }

  return NextResponse.json({ received: true });
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const { user_id, tier } = session.metadata!;

  // Update user's profile with new tier
  await db.profiles.update({
    where: { id: user_id },
    data: {
      subscription_tier: tier,
      stripe_customer_id: session.customer as string,
      stripe_subscription_id: session.subscription as string,
      ...getTierLimits(tier), // daily_slots, weekly_slots, credits, etc.
      credits_reset_date: addMonths(new Date(), 1),
    },
  });

  // Send confirmation email
  await sendEmail({
    to: session.customer_email!,
    subject: `Welcome to ${tier.charAt(0).toUpperCase() + tier.slice(1)}!`,
    template: 'upgrade-confirmation',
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

### 2.5 Settings/Profile Page

**Purpose:** User dashboard for tier info, credit management, and preferences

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

**API Endpoints:**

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

**Acceptance Criteria for Phase 2:**

- [ ] Navigation shows: Explore | My Trackers | Settings
- [ ] /explore shows Featured Briefs with 10-20 curated trackers
- [ ] Clicking curated tracker shows full digest (free to view, no credit cost)
- [ ] "Ask About This Brief" deducts 1 credit correctly
- [ ] "Use as My Tracker" opens clone modal with pre-filled prompt
- [ ] Clone modal enforces tracker limits (blocks or offers replacement)
- [ ] Clone modal enforces schedule limits (Free can only do Manual)
- [ ] Cloned tracker appears in "My Trackers" and counts toward limit
- [ ] Weekly cron generates curated digests (shared, not per-user)
- [ ] Template categories and search work correctly
- [ ] Pricing page shows 4 tiers with correct features and pricing
- [ ] Clicking "Upgrade" initiates Stripe checkout
- [ ] Successful payment updates tier and provisions slots/credits
- [ ] Settings page displays tier, slots, credits, and preferences
- [ ] Users can update email delivery preferences
- [ ] Users can view credit usage history

---

## Phase 3: Polish & Additional Features

**Duration:** 1-2 weeks
**Goal:** Complete the MVP experience with sharing and real chat

### 3.1 Share Feature

**Implementation:**

```typescript
// src/components/ShareButton.tsx
// Triggers share modal

// src/components/ShareModal.tsx
// Tabs: Short, Bullets, Markdown
// Copy to clipboard for each format
// "Create Shareable Link" button

// POST /api/shares
// Body: { digest_id, format: 'short' | 'bullets' | 'markdown' }
// Creates share record with token
// Returns: { token, url: `/share/${token}`, expires_at }

// src/app/share/[token]/page.tsx
// Public page (no auth required)
// Fetches share record and digest
// Displays digest in read-only view
// CTA: "Create your own tracker"
```

### 3.2 Real Chat/Q&A

**Implementation:**

```typescript
// POST /api/chat/ask
// Body: { digest_id, story_id, question, conversation_history? }
// 1. Check flex_credits_remaining >= 1
// 2. Reserve 1 credit
// 3. Call OpenAI with system prompt + story sources
// 4. Deduct actual credit cost
// 5. Log transaction
// 6. Return { answer, sources_used, credits_used }

// Optional: POST /api/chat/ask-live-web
// Same as above but uses web_search tool (~10 credits)
```

**Acceptance Criteria for Phase 3:**

- [ ] Share button opens modal with 3 format tabs
- [ ] Each format can be copied to clipboard
- [ ] "Create Link" generates shareable URL
- [ ] Public /share/[token] page displays digest without auth
- [ ] Ask feature uses real OpenAI API
- [ ] Asking a question deducts 1 credit
- [ ] Answers are grounded to story sources
- [ ] Conversation history persists within session

---

## Implementation Notes

### Architecture Principles

1. **Server-Side Validation** - Never trust client. Always validate tier limits on server.
2. **Pessimistic Locking** - Check limits before allowing actions (fail-fast).
3. **Optimistic Reservations** - Reserve credits before expensive operations, settle after.
4. **Audit Trail** - Log all credit transactions for transparency and debugging.
5. **Fail-Safe Defaults** - Default to most restrictive tier (Free) on errors.

### Testing Strategy

**Phase 1 Testing:**
- [ ] Create test users for each tier (Free, Starter, Pro, Business)
- [ ] Verify tier limits enforced in UI and API
- [ ] Test credit deduction accuracy
- [ ] Test slot assignment and cron job filtering
- [ ] Test auth gate redirects
- [ ] Test upgrade prompts show correct messaging

**Phase 2 Testing:**
- [ ] Verify curated tracker generation (weekly cron)
- [ ] Test clone flow with various limit scenarios
- [ ] Test Ask on curated briefs (credit deduction)
- [ ] Test Stripe checkout flow (use test mode)
- [ ] Verify tier provisioning after payment
- [ ] Test settings page displays correct data

**Phase 3 Testing:**
- [ ] Test share link generation and expiry
- [ ] Test public share page without auth
- [ ] Test real chat with credit deduction
- [ ] Load test curated tracker viewing (should scale well)

### Performance Considerations

1. **Curated Trackers** - Cache aggressively (weekly generation, read-heavy)
2. **Credit Balance** - Cache per request, invalidate on transaction
3. **Profile Context** - Fetch once per page load, cache in React context
4. **Slot Queries** - Index on (user_id, is_active, slot_type)
5. **Cron Jobs** - Use step functions for large fan-outs (Inngest handles this)

### Security Considerations

1. **Tier Bypass** - Always validate tier on server, never trust client state
2. **Credit Manipulation** - Use database transactions for credit operations
3. **Slot Overflow** - Check slot limits in transaction with row locking
4. **Public Shares** - Rate limit public share endpoints (10 req/min per IP)
5. **Stripe Webhooks** - Verify signature, use idempotency keys

---

## Success Metrics

### Phase 1 (Foundation)
- [ ] 0 anonymous users accessing /trackers (auth gate working)
- [ ] Free users hit tracker limit (conversion opportunity)
- [ ] Manual generation credit deductions accurate (100%)
- [ ] Cron jobs only generate for slotted trackers (not all)

### Phase 2 (Conversion)
- [ ] Free users view curated trackers (engagement)
- [ ] Clone rate from curated → My Trackers (conversion funnel)
- [ ] Free users hit limits after cloning (upgrade prompt shown)
- [ ] Paid upgrades completed via Stripe (revenue)
- [ ] Tier provisioning success rate (100%)

### Phase 3 (Polish)
- [ ] Share links created and clicked (virality)
- [ ] Ask questions answered by real AI (feature adoption)
- [ ] Credit usage per tier matches expectations (cost control)

---

## File Reference

### Critical New Files

**Phase 1:**

**Database Migrations:**
- `migrations/001_add_tier_fields.sql`
- `migrations/002_create_credit_transactions.sql`
- `migrations/003_create_automation_slots.sql`
- `migrations/004_create_password_reset_tokens.sql`

**Auth Pages:**
- `src/app/login/page.tsx` (updated with email/password)
- `src/app/signup/page.tsx` (new)
- `src/app/forgot-password/page.tsx` (new)
- `src/app/reset-password/page.tsx` (new)

**Auth API Endpoints:**
- `src/app/api/auth/signup/route.ts`
- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/forgot-password/route.ts`
- `src/app/api/auth/reset-password/route.ts`
- `src/app/api/auth/verify-reset-token/route.ts`

**Auth Utilities:**
- `src/lib/auth/password-validation.ts`
- `src/lib/auth/password-reset.ts`
- `src/lib/email/templates/password-reset.tsx`

**App Structure:**
- `src/middleware.ts` (updated with new public paths)
- `src/app/(marketing)/landing/page.tsx`
- `src/app/(app)/trackers/page.tsx` (rename from feed)

**API Endpoints:**
- `src/app/api/credits/balance/route.ts`
- `src/app/api/digest/generate-manual/route.ts`
- `src/app/api/trackers/[id]/schedule/route.ts`

**Components:**
- `src/components/CreditBalance.tsx`
- `src/components/UpgradePrompt.tsx`
- `src/components/PasswordStrengthIndicator.tsx` (new)

**Contexts:**
- `src/contexts/ProfileContext.tsx`

**Background Jobs:**
- `src/inngest/functions/credit-reset.ts`
- `src/inngest/functions/cleanup-expired-tokens.ts` (optional)

**Phase 2:**
- `migrations/004_add_curated_tracker_fields.sql`
- `migrations/005_create_user_tracker_clones.sql`
- `migrations/006_seed_curated_trackers.sql`
- `src/app/(app)/explore/page.tsx`
- `src/app/(app)/explore/[id]/page.tsx`
- `src/app/(marketing)/pricing/page.tsx`
- `src/app/(app)/settings/page.tsx`
- `src/app/api/explore/featured/route.ts`
- `src/app/api/explore/[id]/route.ts`
- `src/app/api/explore/[id]/clone/route.ts`
- `src/app/api/explore/[id]/ask/route.ts`
- `src/app/api/stripe/create-checkout-session/route.ts`
- `src/app/api/webhooks/stripe/route.ts`
- `src/app/api/profile/route.ts`
- `src/components/CuratedTrackerCard.tsx`
- `src/components/CloneTrackerModal.tsx`
- `src/components/PricingTable.tsx`
- `src/inngest/functions/curated-cron.ts`

**Phase 3:**
- `src/app/share/[token]/page.tsx`
- `src/app/api/shares/route.ts`
- `src/app/api/chat/ask/route.ts`
- `src/components/ShareModal.tsx`
- `migrations/007_create_chat_sessions.sql`

### Files to Modify

**Phase 1:**
- `src/app/(app)/feed/*` → Rename to `src/app/(app)/trackers/*`
- `src/inngest/functions/daily-cron.ts` - Update to query automation_slots
- `src/inngest/functions/send-daily-user-emails.ts` - Check paid tiers only
- `database/schema.sql` - Add new tables and fields
- `src/lib/repositories/profile.ts` - Add tier query methods

**Phase 2:**
- `src/components/Navigation.tsx` - Add Explore tab
- `src/app/layout.tsx` - Wrap with ProfileProvider
- Update all `/feed` links to `/trackers`

---

## Rollout Plan

### Pre-Launch
1. Deploy Phase 1 to staging
2. Test with internal users (each tier)
3. Fix critical bugs
4. Deploy Phase 2 to staging
5. Test Stripe in test mode
6. Seed curated trackers

### Launch
1. Deploy Phase 1 + 2 to production
2. Migrate existing users to Free tier (40 credits)
3. Enable Stripe live mode
4. Monitor error rates and performance
5. Deploy Phase 3 one week later

### Post-Launch
1. Monitor conversion rates (Free → Paid)
2. Track credit usage per tier
3. Optimize curated tracker topics based on engagement
4. Adjust tier limits if needed (see tiering doc section 8)

---

## Appendix: Tier Limits Quick Reference

| Limit | Free | Starter | Pro | Business |
|-------|------|---------|-----|----------|
| Trackers | 1 | 5 | 25 | 100 |
| Daily Slots | 0 | 1 | 5 | 15 |
| Weekly Slots | 0 | 4 | 20 | 85 |
| Flex Credits | 40 lifetime | 300/month | 1,500/month | 5,000/month |
| History | 14 days | 90 days | 1 year | 2 years |
| Email | No | Yes | Yes | Yes |
| Priority Queue | No | No | Yes | Yes |

---

## Document History

- **v1.0** (2026-02-10): Initial implementation plan based on UX design review
