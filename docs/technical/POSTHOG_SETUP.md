# PostHog Analytics Setup (M7.2)

## Overview

PostHog is our product analytics platform for tracking user behavior and feature adoption. This complements Sentry (error tracking) by answering "what are users doing?" vs "what broke?".

## Setup Guide

### 1. Create PostHog Project

1. Go to [PostHog Cloud](https://app.posthog.com)
2. Create a new project
3. Navigate to **Project Settings → Project Variables**
4. Copy your **Project API Key** (starts with `phc_`)
5. Note your **API Host** (usually `https://us.posthog.com` or `https://eu.posthog.com`)

### 2. Configure Environment Variables

Add to `.env.local`:

```bash
# PostHog Configuration
NEXT_PUBLIC_POSTHOG_KEY=phc_your_key_here
NEXT_PUBLIC_POSTHOG_HOST=https://us.posthog.com
```

**Important Notes:**
- These are `NEXT_PUBLIC_` variables (safe for client-side)
- The API key is write-only and cannot be used to read data
- Missing credentials will disable analytics (graceful degradation)

### 3. Verify Installation

1. Start dev server: `pnpm dev`
2. Open browser console
3. Look for: `[PostHog] Initialized successfully`
4. Open PostHog dashboard → **Activity** → **Live Events**
5. Interact with app (generate digest, create share)
6. Verify events appear in real-time (within 5 seconds)

## Architecture

### Components

```
src/lib/analytics/
├── posthog.ts       # PostHog client initialization
├── events.ts        # Typed event helpers
├── index.ts         # Public API
└── __tests__/       # Unit tests
```

### Key Features

**Privacy-First Design:**
- No PII tracked (no emails, names, or user-generated content)
- Only internal IDs (UUIDs from database)
- IP anonymization enabled (`respect_dnt: true`)
- Text masking enabled for session recordings

**SSR-Safe:**
- All functions check `typeof window === "undefined"`
- Gracefully degrade on server-side
- No errors when PostHog unavailable

**Type-Safe Events:**
- TypeScript interfaces for event properties
- Const enums for event names
- Compile-time validation

## Events Tracked

### 1. Brief Generated (`brief_generated`)

**Trigger:** After successful digest generation

**Properties:**
```typescript
{
  tracker_id: string      // Internal tracker ID (UUID)
  digest_id: string       // Internal digest ID (UUID)
  story_count: number     // Number of stories in digest
  locale: string          // User's locale (e.g., "en-US")
  timeframe: string       // Timeframe (e.g., "24h", "7d")
  source_count: number    // Number of news sources used
}
```

**Location:** `src/app/(app)/feed/FeedContent.tsx` (after API success)

**Example:**
```typescript
trackBriefGenerated({
  tracker_id: "uuid-123",
  digest_id: "uuid-456",
  story_count: 5,
  locale: "en-US",
  timeframe: "24h",
  source_count: 10,
});
```

### 2. Share Created (`share_created`)

**Trigger:** After successful share link creation

**Properties:**
```typescript
{
  digest_id: string     // Internal digest ID (UUID)
  share_token: string   // Share token (not full URL)
  story_count: number   // Number of stories in shared digest
}
```

**Location:** `src/components/ShareButton.tsx` (after API success)

**Example:**
```typescript
trackShareCreated({
  digest_id: "uuid-789",
  share_token: "abc123def",
  story_count: 5,
});
```

## Usage Examples

### Tracking New Events

1. **Define event type** in `src/lib/analytics/events.ts`:

```typescript
// Add to AnalyticsEvent constant
export const AnalyticsEvent = {
  // ...existing events
  ONBOARDING_COMPLETED: "onboarding_completed",
} as const;

// Define properties interface
export interface OnboardingCompletedProperties {
  topic_count: number;
  locale: string;
  timeframe: string;
}

// Create helper function
export function trackOnboardingCompleted(
  properties: OnboardingCompletedProperties
): void {
  trackEvent(AnalyticsEvent.ONBOARDING_COMPLETED, properties);
}
```

2. **Export** from `src/lib/analytics/index.ts`:

```typescript
export {
  // ...existing exports
  trackOnboardingCompleted,
  type OnboardingCompletedProperties,
} from "./events";
```

3. **Use in component**:

```typescript
import { trackOnboardingCompleted } from "@/lib/analytics";

// After successful onboarding
trackOnboardingCompleted({
  topic_count: 3,
  locale: "en-US",
  timeframe: "24h",
});
```

### User Identification (Future)

Currently, user identification is disabled because we don't have client-side session management. When we add it:

```typescript
import { identifyUser } from "@/lib/analytics";

// After successful login
identifyUser(user.id, {
  subscription_tier: user.subscription_tier,
  locale: user.locale,
});

// On logout
import { resetUser } from "@/lib/analytics";
resetUser();
```

## PostHog Dashboard

### Useful Reports

**Brief Generation Volume:**
- Go to **Insights → Trends**
- Event: `brief_generated`
- Breakdown by: `locale`, `timeframe`, or `tracker_id`
- Time range: Last 30 days

**Share Conversion Rate:**
- Go to **Insights → Funnels**
- Steps:
  1. `brief_generated`
  2. `share_created`
- Shows: % of users who share after generating a brief

**Feature Adoption:**
- Go to **Insights → Lifecycle**
- Event: `brief_generated`
- Shows: New vs returning users over time

### Session Recordings

- Go to **Session Recordings**
- Filter by: event `brief_generated` or `share_created`
- Privacy: All text and inputs are masked

## Privacy & Compliance

### What We Track (Safe)
- ✅ Internal IDs (UUIDs from database)
- ✅ Enum values (locale, timeframe, tier)
- ✅ Aggregate metrics (story_count, source_count)
- ✅ Event timestamps

### What We DON'T Track (PII)
- ❌ Email addresses
- ❌ User names
- ❌ Tracker descriptions (free-form text)
- ❌ Prompt text or generated content
- ❌ IP addresses (anonymized)

### GDPR/CCPA Compliance

PostHog configuration:
- `respect_dnt: true` - Respects Do Not Track browser setting
- `mask_all_text: true` - Masks all text in session recordings
- `mask_all_element_attributes: true` - Masks HTML attributes
- No personal data collected (internal IDs only)

## Cost & Limits

### Free Tier
- **1M events/month** (very generous)
- **5K session recordings/month**
- Full feature access

### Expected Usage (First 6-12 Months)
- **~10K-50K events/month** (2 events × 5K-25K users)
- **Expected cost: $0/month**

### When to Upgrade
- After **500K+ monthly active users**
- Or **50M+ events/month**

## Troubleshooting

### Events Not Appearing

1. **Check PostHog initialization:**
   - Open browser console
   - Look for `[PostHog] Initialized successfully`
   - If not found, check environment variables

2. **Check API key:**
   - Verify `NEXT_PUBLIC_POSTHOG_KEY` is set
   - Verify key starts with `phc_`
   - Restart dev server after changing `.env.local`

3. **Check browser console:**
   - Look for PostHog errors
   - Check network tab for `posthog.com` requests
   - Verify no ad blockers blocking PostHog

### Development Mode

PostHog is enabled in development by default. To disable:

```typescript
// src/lib/analytics/posthog.ts
export function initPostHog(): void {
  if (typeof window === "undefined") return;
  if (posthog.__loaded) return;

  // Add this check to disable in development
  if (process.env.NODE_ENV === "development") return;

  // ...rest of init
}
```

### Testing Events Locally

Use PostHog toolbar (browser extension):
1. Install [PostHog Toolbar](https://posthog.com/docs/user-guides/toolbar)
2. Enable on `localhost:3000`
3. See live events as they fire
4. Inspect event properties

## Testing

Run analytics tests:

```bash
pnpm test -- src/lib/analytics
```

**Test Coverage:**
- ✅ PostHog initialization (SSR-safe)
- ✅ User identification
- ✅ Event tracking
- ✅ Graceful degradation (missing credentials)
- ✅ Type safety for event properties

## Comparison: PostHog vs Sentry

| Feature | PostHog | Sentry |
|---------|---------|--------|
| **Purpose** | Product analytics | Error tracking |
| **Question** | "What are users doing?" | "What broke?" |
| **Events** | User actions (clicks, views) | Errors, exceptions |
| **Use Case** | Feature adoption, funnels | Debugging, performance |
| **Cost** | $0-50/month | $0-26/month |
| **Setup** | M7.2 | M7.1 |

**Both are essential** for a production SaaS:
- **PostHog:** Understand user behavior → drive product decisions
- **Sentry:** Fix bugs faster → improve user experience

## Next Steps

### Immediate (M7.2)
- [x] Initialize PostHog client
- [x] Track `brief_generated` event
- [x] Track `share_created` event
- [x] Verify events in dashboard

### Future Milestones
- [ ] Add user identification (when client-side auth ready)
- [ ] Track `onboarding_completed` event
- [ ] Track `tracker_created` event (custom trackers)
- [ ] Track `story_viewed` event (detail page)
- [ ] Create custom dashboards for stakeholders
- [ ] Set up alerts for key metric drops

## Support

- **PostHog Docs:** https://posthog.com/docs
- **PostHog Community:** https://posthog.com/slack
- **Our Setup Issues:** Check `/docs/technical/tdd/.claude-tdd-reference.md`
