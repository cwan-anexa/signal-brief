# UI/UX Changes for Daily Bundled Email System (M5.6)

## Overview

The implementation of subscription tiers and daily bundled email delivery introduces several new user-facing features that require UI/UX updates. This document outlines all necessary changes to facilitate the email bundling system.

---

## Priority 1: Critical (Required for System Function)

### 1. User Settings/Profile Page
**Location:** `/app/(app)/settings` or `/app/(app)/account`

**Purpose:** Central hub for user preferences and account management

**Key Sections:**
- **Subscription Tier Display**
  - Show current tier (Free/Pro)
  - For Free users: Display upgrade CTA leading to pricing/checkout
  - For Pro users: Display current status, manage subscription link

- **Email Delivery Preferences**
  - Toggle: "Enable daily email digest"
  - Info text: "Receive one consolidated email per day with all your tracker digests"
  - Last email sent date: "Your last digest was sent on [date]"
  - Clear call to action when disabled: "Enable daily emails above"

- **Tracker Management Section**
  - **Your Trackers:** List custom trackers owned by user
    - Each tracker shows: name, last digest date, action buttons (edit/delete)
  - **Followed Curated Trackers:** List of followed trackers
    - Each tracker shows: name, source/curator info, "Unfollow" button
  - **Discover Trackers:** Button/link to explore and follow more curated trackers

**Wireframe:**
```
┌─────────────────────────────────────┐
│  Account Settings                   │
├─────────────────────────────────────┤
│                                     │
│  Subscription Tier                  │
│  ─────────────────                  │
│  Current: Pro                       │
│  Plan expires: Feb 2025             │
│  [Manage Subscription →]            │
│                                     │
│  Email Delivery                     │
│  ──────────────────                 │
│  ☑ Enable daily email digest        │
│  Last digest: Feb 1, 2025           │
│                                     │
│  Your Trackers (3)                  │
│  ────────────────                   │
│  • Market News      [Edit] [Delete] │
│  • Competitor News  [Edit] [Delete] │
│  • Industry Trends  [Edit] [Delete] │
│  [+ Create Tracker]                 │
│                                     │
│  Followed Trackers (2)              │
│  ──────────────────                 │
│  • Tech Industry    [Unfollow]      │
│  • AI Trends        [Unfollow]      │
│  [+ Discover More]                  │
│                                     │
└─────────────────────────────────────┘
```

**User Actions:**
- Toggle email delivery on/off
- View subscription details
- Manage custom trackers
- Manage followed curated trackers
- Upgrade subscription (Free → Pro)

**Related Files to Create:**
- `src/app/(app)/settings/page.tsx` - Main settings page (server component)
- `src/app/(app)/settings/layout.tsx` - Settings layout with sidebar nav
- `src/components/settings/email-preferences.tsx` - Email toggle component
- `src/components/settings/subscription-tier.tsx` - Tier display + upgrade CTA
- `src/components/settings/tracker-list.tsx` - Custom trackers list
- `src/components/settings/followed-trackers.tsx` - Followed curated trackers list

---

### 2. Curated Trackers Discovery Page
**Location:** `/app/(app)/discover` or `/app/(app)/trackers`

**Purpose:** Allows users to explore and follow curated trackers

**Key Features:**
- **Browse Section**
  - Grid of available curated trackers
  - Each card shows: tracker name, description, category, follower count
  - For Free users: Show as "Pro feature" with upgrade prompt
  - For Pro users: "Follow" button on each card

- **Search/Filter**
  - Search by tracker name
  - Filter by category (optional, depends on data model)
  - Sort by: Most Popular, Recently Added

- **Personal Status**
  - Show checkmark for already-followed trackers
  - Show "Unfollow" instead of "Follow" for followed trackers

**Wireframe:**
```
┌──────────────────────────────────────┐
│  Discover Trackers                   │
├──────────────────────────────────────┤
│  [Search...] [Category ▼]            │
│                                      │
│  ┌─────────────┐  ┌─────────────┐   │
│  │ Tech News   │  │ Market      │   │
│  │ 2.4k follow │  │ 1.8k follow │   │
│  │ [Follow]    │  │ [Follow ✓]  │   │
│  └─────────────┘  └─────────────┘   │
│                                      │
│  ┌─────────────┐  ┌─────────────┐   │
│  │ AI Trends   │  │ Startup     │   │
│  │ 5.2k follow │  │ 890 follow  │   │
│  │ [Pro only]  │  │ [Unfollow]  │   │
│  └─────────────┘  └─────────────┘   │
│                                      │
└──────────────────────────────────────┘
```

**User Actions:**
- Browse available curated trackers
- Search for specific trackers
- Follow/unfollow curated trackers
- View follower counts
- See upgrade prompts (if Free tier)

**Related Files to Create:**
- `src/app/(app)/discover/page.tsx` - Discovery page
- `src/components/discover/tracker-card.tsx` - Tracker card component
- `src/components/discover/tracker-grid.tsx` - Grid layout with search/filter
- `src/lib/api/trackers.ts` - API hook for fetching public trackers

---

## Priority 2: Important (Enhances UX)

### 3. Email Preferences Modal/Sidebar
**Location:** Quick access from main navigation or account menu

**Purpose:** Quick on/off toggle without visiting settings page

**Features:**
- One-click toggle: "Enable/Disable Daily Email"
- Quick link to full settings: "Email Preferences >"
- Status indicator: Last email sent date
- Pro-only indicator for Free users

**Related Files to Create:**
- `src/components/email-preferences-popover.tsx` - Quick preferences popover

---

### 4. Subscription Upgrade CTA
**Location:** Throughout the app (especially for Free users)

**Purpose:** Encourage Free tier users to upgrade to Pro

**Placement:**
- Feed page: "Unlock daily email digests with Pro" banner
- Settings page: Prominent upgrade section
- Discover page: "Pro feature" overlay on curated trackers
- Create tracker: "Pro feature for unlimited custom trackers"

**Related Files to Create:**
- `src/components/upgrade-cta.tsx` - Reusable upgrade prompt component
- `src/components/pro-badge.tsx` - Badge indicating Pro-only features

---

### 5. Email Receipt/Confirmation View
**Location:** `/app/(app)/emails` or `/app/(app)/email-history`

**Purpose:** Show users their sent emails and allow preview

**Features:**
- List of sent emails with dates
- Preview email content before sending (for testing)
- Re-send email button (admin feature)
- Email status: Sent, Failed, Pending

**Related Files to Create:**
- `src/app/(app)/emails/page.tsx` - Email history page
- `src/components/email-preview.tsx` - Email content preview
- `src/lib/api/emails.ts` - API hook for email history

---

## Priority 3: Nice-to-Have (Polish & Future)

### 6. Tracker Subscription Management Improvements
**Location:** Existing tracker pages + settings

**Features:**
- "Edit Tracker" includes subscription tier visibility
- Show which subscription tier can use this tracker
- For shared trackers: Show "Follow this tracker" alongside "View digests"

---

### 7. Email Customization (Future)
**Location:** Settings page (email preferences subsection)

**Note:** Requires backend changes, not in M5.6 scope

**Future features:**
- Email frequency: Daily/Weekly (requires UI selection, DB changes, cron logic)
- Digest order: Alphabetical, Most Recent, Custom
- Story limits: Top 3 (current) → configurable (requires template changes)
- Unsubscribe categories: Choose which tracker categories to include

---

### 8. Onboarding Flow Updates
**Location:** `/app/onboarding`

**Purpose:** Include email preferences during signup

**New steps (for authenticated users only):**
1. Existing: Preferences (topics, locale, timeframe)
2. **NEW:** Subscription tier selection (Free/Pro upgrade)
3. **NEW:** Email delivery opt-in (toggle + info)
4. Complete onboarding

**Related Files to Create:**
- Update `src/app/(app)/onboarding/page.tsx` to include tier/email steps

---

## Data Model Alignment

### What Data Needs to Be Available to UI

**From `profiles` table:**
- `subscription_tier` - Display in settings, show tier-based features
- `email_delivery_enabled` - Control email toggle UI state
- `last_daily_email_sent_date` - Display "Last email sent" timestamp

**From `user_tracker_subscriptions` table:**
- List of followed tracker IDs - Populate "Followed Trackers" section
- Ability to insert/delete subscriptions - Enable Follow/Unfollow buttons

**From `digests` table:**
- `email_sent_at` - Show in email history, use for audit trail

**From `trackers` table:**
- `owner_user_id` - Differentiate custom vs curated trackers
- `is_active` - Filter out inactive trackers from feeds

---

## API Endpoints Needed

### New Endpoints Required

```typescript
// User Profile
GET  /api/user/profile                    // Get current user's profile
PATCH /api/user/profile                   // Update email preferences

// Tracker Subscriptions
GET  /api/user/subscriptions              // Get followed trackers
POST /api/user/subscriptions/:trackerId   // Follow a tracker
DELETE /api/user/subscriptions/:trackerId // Unfollow a tracker

// Curated Trackers
GET  /api/trackers/curated                // List all curated trackers
GET  /api/trackers/curated/:id            // Get single curated tracker

// Email History (optional)
GET  /api/emails                          // Get user's sent emails
GET  /api/emails/:id                      // Get single email content
```

### Zod Schemas Needed

```typescript
// Profile response
export const UserProfileSchema = z.object({
  userId: z.string().uuid(),
  subscriptionTier: z.enum(['free', 'pro']),
  emailDeliveryEnabled: z.boolean(),
  lastDailyEmailSentDate: z.string().date().nullable(),
  customTrackerCount: z.number(),
  subscribedTrackerCount: z.number(),
});

// Curated tracker card
export const CuratedTrackerCardSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string(),
  category: z.string().optional(),
  followerCount: z.number(),
  ownerName: z.string(),
});

// Subscription action
export const SubscriptionActionSchema = z.object({
  trackerId: z.string().uuid(),
  action: z.enum(['follow', 'unfollow']),
});
```

---

## Implementation Phases

### Phase 1: Core (M5.7)
- [ ] Create `/settings` page with email preferences toggle
- [ ] Add email delivery toggle functionality
- [ ] Create `/discover` page for curated trackers
- [ ] Implement Follow/Unfollow buttons
- [ ] Add subscription tier display throughout app

**Files:** ~8-10 new components, 2-3 new pages, 3-4 new API routes

### Phase 2: Enhancement (M5.8)
- [ ] Create email history/preview page
- [ ] Add email preferences popover
- [ ] Implement upgrade CTAs
- [ ] Update onboarding flow with tier selection

**Files:** ~4-5 new components, 1 new page, 2-3 API routes

### Phase 3: Polish (M5.9+)
- [ ] Email customization settings (frequency, order, etc.)
- [ ] Tracker analytics (views, engagements)
- [ ] Email performance metrics

---

## Design System & Styling

All new components should follow existing patterns:

- **Tailwind CSS 4** for styling
- **shadcn/ui** components for consistency
- **Mobile-first** design (1 col default, md: 2 cols, lg: 3 cols)
- **Dark mode** support via Tailwind
- **Icons** from existing icon library (lucide-react)

### New Component Examples

**Email Toggle:**
```tsx
<div className="flex items-center justify-between p-4 border rounded-lg">
  <div>
    <h3 className="font-semibold">Daily Email Digest</h3>
    <p className="text-sm text-gray-500">Receive one consolidated email per day</p>
  </div>
  <Switch
    checked={emailEnabled}
    onCheckedChange={handleToggle}
    disabled={!isPro}
  />
</div>
```

**Tracker Follow Button:**
```tsx
<Button
  variant={isFollowing ? "secondary" : "default"}
  onClick={() => toggleFollow(trackerId)}
  disabled={!isPro && !isFollowing}
>
  {isFollowing ? "Unfollow" : "Follow"}
</Button>
```

---

## Accessibility Considerations

- Email toggle should be keyboard accessible (Tab key navigation)
- ARIA labels for toggle switches: `aria-label="Enable email digests"`
- Color contrast: Follow WCAG AA standards
- Focus states visible on all interactive elements
- Settings page should be scrollable with sticky header
- Links to settings should be in user menu/account area

---

## Testing Considerations

### Manual Testing Checklist

**Settings Page:**
- [ ] Free user sees upgrade CTA
- [ ] Pro user sees email toggle
- [ ] Toggle correctly updates `email_delivery_enabled` in profiles table
- [ ] Last email sent date updates after actual email sent
- [ ] Custom trackers list shows owned trackers only
- [ ] Followed trackers list shows subscribed trackers

**Discover Page:**
- [ ] Free user sees "Pro only" badge on curated trackers
- [ ] Pro user can follow/unfollow trackers
- [ ] Search filters trackers correctly
- [ ] Followed trackers show "Unfollow" instead of "Follow"
- [ ] Follow button updates subscriptions table

**Email Delivery:**
- [ ] Email sent to Pro users only
- [ ] Email not sent to Free users
- [ ] Email not sent if `email_delivery_enabled=false`
- [ ] Email not sent twice same day (idempotency)

---

## Migration Path

### Rollout Strategy

1. **Phase 1 (M5.7):** Deploy settings + discover pages
   - All users see new pages
   - Free tier: No email toggle (disabled state)
   - Pro tier: Can enable/disable email, see discover page

2. **Phase 2 (M5.8+):** Add email history and enhancements
   - Email metrics visible to Pro users
   - Enhanced onboarding with tier selection

3. **Existing Data:** No migration needed
   - Existing Pro users automatically get email enabled
   - Existing Free users have email disabled

---

## Summary: What UI/UX Changes Are Required

**YES**, you need a new **User Settings/Profile page** to:
- Toggle email delivery on/off (critical for system function)
- Display subscription tier and manage subscriptions
- Manage custom and followed trackers

**Additionally needed:**
1. **Curated Trackers Discovery page** - so users can follow trackers
2. **Email preferences UI** - to control delivery settings
3. **Upgrade CTAs** - to encourage Free → Pro conversion
4. **New API endpoints** - to support profile/subscription management
5. **Onboarding updates** - to include tier and email selection

All changes maintain consistency with existing design system and follow SaaS best practices for tier gating and preference management.

