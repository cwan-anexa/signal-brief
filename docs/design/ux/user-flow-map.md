# User Flow Mapping for E2E Test Planning

## Purpose
Map all user flows for 3 user types (anonymous, free-tier, paid) to generate automated E2E test cases confirming golden path flows.

**Known gaps:** See [user-flow-gap.md](../../technical/user-flow-gap.md) for implementation gaps identified during this mapping.

---

## 1. User Types & Auth States

| User Type | Auth State | Token Cached | Onboarded | Tier |
|-----------|-----------|-------------|-----------|------|
| Anonymous | Not signed in | No | N/A | N/A |
| Free Tier | Signed in | Yes (Clerk token) | Yes | Free |
| Paid (Pro+) | Signed in | Yes (Clerk token) | Yes | Pro/Business |

**Auth redirect behavior** (Source: [proxy.ts:67-71, 134-164](../../src/proxy.ts)):
- Authenticated users on `/`, `/sign-in`, `/sign-up` → redirected to `/trackers` (or `/onboarding` if `onboarding-complete` cookie is not set)
- Authenticated users on protected routes (except `/onboarding`) without `onboarding-complete` cookie → redirected to `/onboarding`
- Unauthenticated users on protected routes → redirected to `/sign-in?redirect_url={path}`

**Protected routes** (Source: [proxy.ts:52-62](../../src/proxy.ts)):
`/feed`, `/trackers`, `/settings`, `/onboarding`, `/watch`, `/tracker/create`

**Public routes (anon-accessible with sign-up CTAs):**
`/explore`, `/explore/[id]`, `/digest/[id]`, `/development/[id]`

---

## 2. User Flows by Type

### 2.1 Anonymous User Flows

#### Flow A1: Landing → Explore (Browse Only)
```
/ (Landing Page)
  → Click "Explore Briefs" in hero or final CTA
  → /explore
```
**Source:** [landing-page-design.md §Section 1](landing-page-design.md) — Hero CTAs: `Explore Briefs → /explore`; [landing-page-design.md §Section 4](landing-page-design.md) — Final CTA: `Explore Curated Briefs → /explore`

#### Flow A2: Landing → Sign Up → Onboarding → Watches
```
/ (Landing Page)
  → Click "Get Started Free" in hero, recipe showcase, or final CTA
  → /sign-up (Clerk signup page)
  → Complete signup
  → /onboarding (proxy detects has_completed_onboarding === false)
    → Step 1: Profile (optional, skip or fill)
    → Step 2: Watch creation (mandatory, ≥10 chars in both textareas)
    → Success state (AI-generated title + rename option)
    → Click "Go to My Watches →"
    → PATCH profile { hasCompletedOnboarding: true }
  → /trackers (first watch visible)
```
**Source:** [landing-page-design.md §Section 1](landing-page-design.md) — `Get Started Free → /signup`; [onboarding-page-design.md §Flow Overview](onboarding-page-design.md) — full onboarding flow with redirect to `/trackers`

#### Flow A3: Landing → Sign Up with Watch Description
```
/ (Landing Page)
  → Type watch description in "or describe your own" input
  → Click "Get Started"
  → /sign-up?description={input} (URL encoded)
  → Complete signup
  → /onboarding (description pre-fills watch form)
  → ... (same as A2 from onboarding)
```
**Source:** [landing-page-design.md §Section 2](landing-page-design.md) — Recipe showcase: "describe your own" input + "Get Started" → `/signup?description={input}`

#### Flow A4: Landing → Sign In (Returning User)
```
/ (Landing Page)
  → Click "Sign In" in header
  → /sign-in
  → Complete sign-in (cached token)
  → Proxy detects auth + checks onboarding cookie
  → /trackers (if onboarded) or /onboarding (if not)
```
**Source:** [landing-page-design.md §Section 0](landing-page-design.md) — Header: `Sign In: Button variant="ghost"`; [proxy.ts:134-141](../../src/proxy.ts) — auth redirect logic

#### Flow A5: Landing → Explore → View Brief (Curated)
```
/ (Landing Page)
  → Click recipe card "View Latest Brief"
  → /explore/[id] (brief detail page, full content visible)
```
**Source:** [landing-page-design.md §Section 2](landing-page-design.md) — Recipe cards link to `/explore/[id]`

#### Flow A6: Explore → Brief → Signal Detail (Anonymous Deep Drill)
```
/explore (Explore page)
  → Browse catalog, filter by category, search
  → Click "View Latest Brief" on card
  → /explore/[id] or /digest/[id] (brief page, 100% content visible)
  → Click signal card
  → /development/[id]?digestId=[digestId] (signal detail, 100% content visible)
  → Click Intelligence Assist prompt
  → Sign-up overlay appears (contextual, not aggressive)
  → Click sign-up → /sign-in with returnUrl + ?prompt={promptKey}
  → After auth → redirected back with prompt auto-fired
```
**Source:** [explore-page-design.md §Anonymous User Flow](explore-page-design.md); [signal-detail-page-design-v2.md §7](signal-detail-page-design-v2.md) — Anonymous: "100% content visible, Intelligence Assist triggers sign-up overlay"

#### Flow A7: Explore → Follow → Sign-In Redirect
```
/explore
  → Click "Follow" on a tracker card
  → Redirect to /sign-in?redirect_url=/explore/[id]
  → After auth → redirected back to /explore/[id]
```
**Source:** [explore-page-design.md §ExploreTrackerCard](explore-page-design.md) — Follow button anonymous: "clicking triggers sign-in redirect"

#### Flow A8: Shared Link → Signal Detail (Anonymous)
```
Shared URL → /development/[id]?digestId=[digestId]
  → Signal detail page (100% content visible)
  → Header shows: SignalBrief logo + Sign Up + Sign In
  → No "Back to Brief" link (no source context)
  → Bottom CTA: Watch recipe + "Explore more watches" + "Sign up free"
```
**Source:** [signal-detail-page-design-v2.md §3 Anonymous User](signal-detail-page-design-v2.md); [signal-detail-page-design-v2.md §7](signal-detail-page-design-v2.md) — anonymous variant table

#### Flow A9: Shared Link → Brief Page (Anonymous)
```
Shared URL → /digest/[id]
  → Brief page (100% content visible)
  → Header shows: SignalBrief logo + Sign Up + Sign In
  → Inline CTA after 2nd card (anonymous only)
  → Bottom CTA with watch recipe
```
**Source:** [digest-page-design-v2.md §7](digest-page-design-v2.md) — "Same `DigestViewContext` architecture. Same behavior per context."

#### Flow A10: Share Token → Authenticated Smart Redirect
```
Shared URL → /share/{token}
  → Server detects authenticated user (Clerk auth())
  → If share.development_id present:
      redirect to /development/[id]?digestId=[digestId]
  → If digest-level share (no development_id):
      redirect to /digest/[trackerId]
```
**User types:** Free tier, Paid tier | **Source:** `src/app/share/[token]/page.tsx` — auth check + smart redirect for authenticated users

---

### 2.2 Free Tier User Flows

#### Flow F1: Returning User → Watches (Cached Token)
```
Visit site (token cached from previous session)
  → / (Landing Page)
  → Proxy detects auth + onboarding-complete cookie
  → Auto-redirect to /trackers
  → Watches dashboard (status line + custom watches + followed curated)
```
**Source:** [proxy.ts:134-141](../../src/proxy.ts) — authenticated users on `/` redirect to `/trackers`; [watches-design-v3.md §3](watches-design-v3.md) — user flow

#### Flow F2: Watches → View Brief → Signal Detail
```
/trackers (Watches dashboard)
  → Click watch card (or "View Brief" CTA)
  → /digest/[id] (Brief page)
  → Scan executive summary (BOTTOM LINE, WHY IT MATTERS, ACTION NEEDED, WATCH FOR)
  → Click signal card (HIGH IMPACT or UPDATES)
  → /development/[id]?digestId=[digestId] (Signal detail)
  → Scan: Title → Importance → Significance (BLUF) → Action teaser
  → Scroll: SITUATION → IMPACT → ACTION → OUTLOOK → SOURCES
  → Use Intelligence Assist (costs 1 credit per instant query)
  → Click "← Back to Brief" to return
```
**Source:** [watches-design-v3.md §3](watches-design-v3.md) — user flow step 5: "View Brief"; [digest-page-design-v2.md §3](digest-page-design-v2.md) — card click → `/development/[id]?digestId=...`; [signal-detail-page-design-v2.md §3](signal-detail-page-design-v2.md) — authenticated user flow

#### Flow F3: Watches → Explore → Follow Curated Watch
```
/trackers
  → Click "[Browse Watches]" in "My Custom Watches" section header
  → /explore
  → Browse catalog, filter by category, search
  → Click "Follow" on tracker card → instant follow (optimistic update)
  → Followed tracker appears in "Following" shelf
  → Click "View All" in Following shelf → /trackers (curated section)
```
**Source:** [watches-design-v3.md §4](watches-design-v3.md) — section header has `[Browse Watches]`; [explore-page-design.md §Free Authenticated User Flow](explore-page-design.md)

#### Flow F4: Watches → Create Watch
```
/trackers
  → Click "[Create Watch]" button in header
  → /watch/create (standalone watch creation page)
  → Fill enriched form (same as onboarding Step 2)
  → Success state with AI-generated title
  → Navigate back to /trackers
```
**Source:** [watches-design-v3.md §5.1](watches-design-v3.md) — header has "Create Watch" button; [watch-create-page-design.md](watch-create-page-design.md) — standalone creation page at `/watch/create`

#### Flow F5: Watches → Generate Brief (Manual)
```
/trackers
  → Click "···" dropdown on watch card → "Generate Now"
  → Brief generation (first brief free, subsequent costs credits)
  → Brief appears, card updates with new signal count
```
**Source:** [watches-design-v3.md §5.2](watches-design-v3.md) — card dropdown actions: "Edit, Delete, Generate Now"

#### Flow F6: Signal Detail → Intelligence Assist → Profile Collection
```
/development/[id] (Signal detail)
  → Click "Impact on my industry" in Intelligence Assist
  → If no profile set: inline 3-dropdown form appears (Industry, Role, Company Size)
  → Fill form → Click "Get Analysis" (saves profile + runs query)
  → OR Click "Skip" (uses watch description as fallback)
  → Structured response: ANALYSIS → IMPLICATIONS → BOTTOM LINE
  → Optional: "Deepen with web research · 10 credits"
```
**Source:** [signal-detail-page-design-v2.md §5 Section 9](signal-detail-page-design-v2.md) — Profile collection inline UX

#### Flow F7: Signal Detail → Share
```
/development/[id] (Signal detail)
  → Click Share button in metadata row
  → Generates shareable link to this signal
```
**Source:** [signal-detail-page-design-v2.md §5 Section 2](signal-detail-page-design-v2.md) — Share button in metadata row, authenticated only

#### Flow F8: Brief → Share
```
/digest/[id] (Brief page)
  → Click Share button in metadata bar
  → Generates shareable link to this brief
```
**Source:** [digest-page-design-v2.md §4 Section 1](digest-page-design-v2.md) — header metadata includes share button

#### Flow F9: Onboarding → Escape to Explore
```
/onboarding Step 2
  → Click "I'll browse watches first" link
  → PATCH profile { hasCompletedOnboarding: true }
  → Redirect to /explore (not /trackers)
```
**Source:** [onboarding-page-design.md §Step 2 Button Row](onboarding-page-design.md) — "I'll browse watches first" routes to `/explore`

#### Flow F10: Explore → View Brief → Signal Detail (Curated)
```
/explore
  → Click "View Latest Brief" on tracker card
  → /explore/[id] (or brief detail)
  → Click signal card
  → /development/[id]?digestId=[digestId]
```
**Source:** [explore-page-design.md §ExploreTrackerCard](explore-page-design.md) — "View Latest Brief" → `/explore/[id]`

#### Flow F5 (E25): SWR polling — digestStatus processing → completed UI auto-transition
```
/trackers (watch card shows "Generating..." + disabled button)
  → SWR polls /api/trackers/status every 3s (while digestStatus is "processing"/"pending")
  → Background job updates digest status to "completed" in DB
  → SWR detects change on next poll
  → Card UI transitions: "Generating..." button disappears → "View Brief" button appears
  → No user interaction required
```
**User types:** Free tier | **Source:** TrackersContent.tsx (SWR refreshInterval), GenerateNowButton.tsx (isGenerating state)

---

### 2.3 Paid User (Pro+) Flows

All Free Tier flows apply, plus:

#### Flow P1: Automated Brief Delivery
```
Automated cron generates briefs (6 AM daily/weekly per cadence)
  → User visits /trackers
  → Status line shows: "2 new signals — AI Disruption, SEC Watch"
  → Watch names are clickable links → brief page
```
**Source:** [watches-design-v3.md §5.1](watches-design-v3.md) — dynamic status line, new-signals state

#### Flow P2: Create Watch with Cadence
```
/watch/create
  → Fill enriched form
  → Cadence picker: Daily/Weekly options ENABLED (not grayed out)
  → Select cadence → validates slot availability
  → Create watch with automation
```
**Source:** [onboarding-page-design.md §Cadence Picker](onboarding-page-design.md) — free tier has grayed-out cadence; implies paid tier unlocks it; [watch-cadence-design.md](watch-cadence-design.md) — full cadence design

#### Flow P3: Deep Research in Intelligence Assist
```
/development/[id]
  → Intelligence Assist → Click prompt button → Instant Analysis (1 credit)
  → Response renders with structured blocks
  → Click "Deepen with web research · 10 credits"
  → Deep Research response replaces Instant (richer + WEB SOURCES section)
```
**Source:** [signal-detail-page-design-v2.md §5 Section 9](signal-detail-page-design-v2.md) — Two-tier query model

---

## 3. CTA Flow Paths (All CTAs Mapped)

### Landing Page CTAs
| CTA | Location | Destination | Source |
|-----|----------|-------------|--------|
| Get Started Free | Hero, Section 4 final CTA | `/sign-up` | [landing-page-design.md §1, §4](landing-page-design.md) |
| Explore Briefs | Hero, Section 4 final CTA | `/explore` | [landing-page-design.md §1, §4](landing-page-design.md) |
| View Latest Brief | Recipe showcase cards | `/explore/[id]` | [landing-page-design.md §2](landing-page-design.md) |
| Get Started (describe your own) | Recipe showcase input | `/sign-up?description={input}` | [landing-page-design.md §2](landing-page-design.md) |
| Sign In | Header | `/sign-in` | [landing-page-design.md §0](landing-page-design.md) |
| Dashboard | Header (authenticated) | `/trackers` | [landing-page-design.md §0](landing-page-design.md) |
| See full pricing details → | Credibility section | `/pricing` | [landing-page-design.md §3](landing-page-design.md) |
| Explore Briefs | Footer | `/explore` | [landing-page-design.md §5](landing-page-design.md) |
| Pricing | Footer | `/pricing` | [landing-page-design.md §5](landing-page-design.md) |
| Privacy Policy | Footer | `/privacy` | [landing-page-design.md §5](landing-page-design.md) |
| Terms of Service | Footer | `/terms` | [landing-page-design.md §5](landing-page-design.md) |

### Onboarding CTAs
| CTA | Location | Destination | Source |
|-----|----------|-------------|--------|
| Skip for now | Step 1 | Advances to Step 2 | [onboarding-page-design.md §Step 1](onboarding-page-design.md) |
| Continue → | Step 1 | Saves profile, advances to Step 2 | [onboarding-page-design.md §Step 1](onboarding-page-design.md) |
| ← Back | Step 2 | Returns to Step 1 | [onboarding-page-design.md §Step 2](onboarding-page-design.md) |
| Create Watch | Step 2 | POST /api/watches → success state | [onboarding-page-design.md §Step 2](onboarding-page-design.md) |
| I'll browse watches first | Step 2 | PATCH profile → `/explore` | [onboarding-page-design.md §Step 2](onboarding-page-design.md) |
| Go to My Watches → | Success state | PATCH profile → `/trackers` | [onboarding-page-design.md §Success State](onboarding-page-design.md) |
| See Plans → | Cadence picker | `/pricing` | [onboarding-page-design.md §Cadence Picker](onboarding-page-design.md) |
| Use this | Inspiration card | Pre-fills watch form | [onboarding-page-design.md §Inspiration Cards](onboarding-page-design.md) |
| Rename | Success state | Inline title edit | [onboarding-page-design.md §Success State](onboarding-page-design.md) |

### Watches Page CTAs
| CTA | Location | Destination | Source |
|-----|----------|-------------|--------|
| Create Watch | Header | `/watch/create` | [watches-design-v3.md §5.1](watches-design-v3.md) |
| Browse Watches | Section header | `/explore` | [watches-design-v3.md §4](watches-design-v3.md) |
| Watch card click | Card body | Latest brief (`/digest/[id]`) | [watches-design-v3.md §5.2](watches-design-v3.md) |
| Watch name link | Status line (new signals) | Brief page | [watches-design-v3.md §5.1](watches-design-v3.md) |
| View Brief | Card action | Brief page | [watches-design-v3.md §5.2](watches-design-v3.md) |
| Edit | Card dropdown | Edit page | [watches-design-v3.md §5.2](watches-design-v3.md) |
| Delete | Card dropdown | Delete confirmation | [watches-design-v3.md §5.2](watches-design-v3.md) |
| Generate Now | Card dropdown | Triggers generation | [watches-design-v3.md §5.2](watches-design-v3.md) |
| Set up automation | Status line (no automation) | Cadence setup | [watches-design-v3.md §5.1](watches-design-v3.md) |
| Upgrade | Status line (at limit) | `/pricing` | [watches-design-v3.md §5.1](watches-design-v3.md) |

### Explore Page CTAs
| CTA | Location | Destination | Source |
|-----|----------|-------------|--------|
| Follow | Card (authenticated) | Instant follow | [explore-page-design.md §ExploreTrackerCard](explore-page-design.md) |
| Follow | Card (anonymous) | `/sign-in?redirect_url=...` | [explore-page-design.md §ExploreTrackerCard](explore-page-design.md) |
| View Latest Brief | Card | `/explore/[id]` (detail page) | [explore-page-design.md §ExploreTrackerCard](explore-page-design.md) |
| View All | Following shelf header | `/trackers` | [explore-page-design.md §Section 3](explore-page-design.md) |
| Create Your Tracker | Bottom CTA (authenticated) | Watch creation flow | [explore-page-design.md §Section 5](explore-page-design.md) |
| Get Started Free | Bottom CTA (anonymous) | `/sign-up` | [explore-page-design.md §Section 5](explore-page-design.md) |
| Create Account | Inline banner (anonymous) | `/sign-up` | [explore-page-design.md §Section 1](explore-page-design.md) |

### Brief/Digest Page CTAs
| CTA | Location | Destination | Source |
|-----|----------|-------------|--------|
| ← Back to Watches | Header (authenticated) | `/trackers` | [digest-page-design-v2.md §4 Section 1](digest-page-design-v2.md) |
| Signal card click | Development list | `/development/[id]?digestId=...` | [digest-page-design-v2.md §3](digest-page-design-v2.md) |
| Share | Metadata bar | Generate shareable link | [digest-page-design-v2.md §4 Section 1](digest-page-design-v2.md) |
| Explore / Sign up | Inline CTA (anonymous) | `/explore` / `/sign-up` | [digest-page-design-v2.md §4 Section 4](digest-page-design-v2.md) |
| Explore more watches / Sign up free | Bottom CTA (anonymous) | `/explore` / `/sign-up` | [digest-page-design-v2.md §4 Section 5](digest-page-design-v2.md) |

### Signal Detail Page CTAs
| CTA | Location | Destination | Source |
|-----|----------|-------------|--------|
| ← Back to Brief | Header (authenticated) | Brief page (via query param) | [signal-detail-page-design-v2.md §5 Section 1](signal-detail-page-design-v2.md) |
| Share | Metadata row (authenticated) | Generate shareable link | [signal-detail-page-design-v2.md §5 Section 2](signal-detail-page-design-v2.md) |
| Full actions ↓ | Action teaser | Anchor to ACTION section | [signal-detail-page-design-v2.md §5 Section 3](signal-detail-page-design-v2.md) |
| Intelligence Assist prompts | IA section | Run query (1 credit) | [signal-detail-page-design-v2.md §5 Section 9](signal-detail-page-design-v2.md) |
| Deepen with web research | IA response | Deep Research (10 credits) | [signal-detail-page-design-v2.md §5 Section 9](signal-detail-page-design-v2.md) |
| Ask something specific › | IA section | Expands free-form input | [signal-detail-page-design-v2.md §5 Section 9](signal-detail-page-design-v2.md) |
| Ask about this signal | Mobile sticky bar | Scrolls to IA section | [signal-detail-page-design-v2.md §Mobile Sticky](signal-detail-page-design-v2.md) |
| Explore more watches / Sign up free | Bottom CTA (anonymous) | `/explore` / `/sign-up` | [signal-detail-page-design-v2.md §Section 10](signal-detail-page-design-v2.md) |

---

### 2.4 Cross-Cutting Flows (All User Types)

#### Flow CC1: Cookie Consent Banner — First Visit
```
Any page (no 'cookie-consent' key in localStorage)
  → CookieConsentBanner renders (data-testid='cookie-consent-loaded')
  → Click "Accept All"
    → localStorage['cookie-consent'] = 'accepted'
    → PostHog opt-in capturing
    → Banner hidden
  OR
  → Click "Decline"
    → localStorage['cookie-consent'] = 'declined'
    → PostHog opt-out capturing
    → Banner hidden
  → Click "Learn more"
    → Navigate to /privacy#cookies
```
**User types:** Anonymous, Free, Paid | **Source:** `src/components/cookie-consent-banner.tsx`, `src/lib/analytics/posthog.ts`

#### Flow CC2: Cookie Consent Banner — Return Visit
```
Any page (localStorage['cookie-consent'] = 'accepted' OR 'declined')
  → CookieConsentBanner does NOT render the banner dialog
```
**User types:** Anonymous, Free, Paid | **Source:** `src/components/cookie-consent-banner.tsx`

---

## 4. Golden Path Flows for E2E Testing

### Priority 1: Critical User Journeys (Must Test)

| ID | Flow | User Type | Path |
|----|------|-----------|------|
| E1 | New user signup + onboarding | Anonymous → Free | Landing → Sign Up → Onboarding (Step 1 + Step 2) → Watches |
| E2 | Returning user auto-redirect | Free/Paid | Landing → auto-redirect → Watches |
| E3 | Watch → Brief → Signal drill-down | Free/Paid | Watches → Brief → Signal Detail → Back to Brief |
| E4 | Explore browse + follow | Free/Paid | Explore → Browse → Follow tracker → Verify in Following shelf |
| E5 | Watch creation (post-onboarding) | Free/Paid | Watches → Create Watch → Fill form → Success → Back to Watches |
| E6 | Brief generation (manual) | Free | Watches → Generate Now → Brief appears |

### Priority 2: Conversion Paths (Should Test)

| ID | Flow | User Type | Path |
|----|------|-----------|------|
| E7 | Explore → Sign Up conversion | Anonymous | Explore → Click Follow → Sign In redirect → Auth → Return |
| E8 | Landing → Explore → Brief → Signup | Anonymous | Landing → Explore Briefs → View Brief → Signal → IA prompt → Signup overlay |
| E9 | Shared link → Signal detail | Anonymous | Direct URL → Signal detail (100% visible) → Sign up CTA |
| E10 | Shared link → Brief | Anonymous | Direct URL → Brief (100% visible) → Sign up CTA |
| E11 | Onboarding escape to explore | Free | Onboarding Step 2 → "I'll browse watches first" → Explore |
| E23 | Share token redirect — development (authenticated) | Free/Paid | /share/{token} (development share) → authenticated → /development/[id]?digestId=[digestId] |
| E24 | Share token redirect — digest (authenticated) | Free/Paid | /share/{token} (digest share) → authenticated → /digest/[trackerId] |

### Priority 3: Feature-Specific Paths (Nice to Test)

| ID | Flow | User Type | Path |
|----|------|-----------|------|
| E12 | Intelligence Assist (instant) | Free/Paid | Signal Detail → IA prompt → Structured response |
| E13 | Intelligence Assist (deep research) | Paid | Signal Detail → IA prompt → Instant → Deepen → Deep response |
| E14 | Profile collection inline | Free | Signal Detail → "Impact on my industry" → Profile form → Response |
| E15 | Watch edit flow | Free/Paid | Watches → Edit → Modify → Save → Back to Watches |
| E16 | Share signal | Free/Paid | Signal Detail → Share → Copy link |
| E17 | Share brief | Free/Paid | Brief → Share → Copy link |
| E18 | Onboarding inspiration card | Free | Onboarding Step 2 → "Use this" → Pre-fill → Create Watch |
| E19 | Cadence selection (paid) | Paid | Watch Create → Select Daily/Weekly → Verify automation |
| E20 | Unfollow curated watch | Free/Paid | Explore → Unfollow → Verify removed from Following shelf |
| E21 | Cookie consent banner — first visit | All (anonymous, free, paid) | Any page (first visit, no consent cookie) → Banner visible → Accept All OR Decline → Banner hidden → localStorage set |
| E22 | Cookie consent banner — return visit | All (anonymous, free, paid) | Any page (consent cookie already set) → Banner does not appear |
| E25 | Polling: processing → completed UI transition | Free | Watches (card in processing state) → SWR polls → DB updates to completed → card shows View Brief automatically |

---

## 5. Navigation Structure Reference

### App Navigation (Authenticated)
The app header/navigation should provide access to:
- My Watches (`/trackers`) — primary dashboard
- Explore (`/explore`) — curated catalog
- Settings (`/settings`) — user preferences

**Source:** [watches-design-v3.md](watches-design-v3.md) — references these as top-level destinations; [proxy.ts](../../src/proxy.ts) — all three are protected routes

### Page-Level Navigation
```
/trackers ←→ /explore (via "Browse Watches" and "View All")
/trackers → /digest/[id] (via card click)
/digest/[id] → /development/[id] (via signal card click)
/development/[id] → /digest/[id] (via "Back to Brief")
/trackers → /watch/create (via "Create Watch")
/trackers → /watch/[id]/edit (via card dropdown "Edit")
```
