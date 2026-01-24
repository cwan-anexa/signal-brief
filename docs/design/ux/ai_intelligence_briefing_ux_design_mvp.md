# UX Design Document: AI Intelligence Briefing (MVP)

**Date:** January 23, 2026
**Status:** Draft for Implementation
**Audience:** Engineers, Designers

---

## Document Overview

This document defines the user experience design for AI Intelligence Briefing MVP, including UX principles, information architecture, page designs, and user flows.

### Related Documents
- [PRD](../../technical/pdd/ai_intelligence_briefing_prd_mvp.md) - Product requirements
- [Wireframe Checklist](./ai_intelligence_briefing_wireframe_checklist_mvp.md) - Component specifications
- [Microcopy Guide](../../content/copywriting/ai_intelligence_briefing_microcopy_mvp.md) - UI text

---

## 1. UX Goals

### Primary Objective
Get a new user to an "aha" moment in **under 2 minutes**:
- "This brief is about *my* business priorities"
- "It saved me time"
- "I trust it because sources are visible"
- "I can share it instantly"

### Success Criteria
| Metric | Target |
|--------|--------|
| Time to first brief (anonymous) | < 2 minutes |
| Time to create tracker (logged-in) | < 90 seconds |
| Time to share | < 10 seconds |
| Email enablement | 1 click |

---

## 2. UX Principles

### P1: Two Front Doors, One Product
- **Guided Setup** for Local SMBs (low tech literacy, email-first)
- **Power Setup** for Online Pros (fast, flexible, web-first)

### P2: Show Value Before Commitment
- Anonymous try produces a real brief (with strict limits + CAPTCHA)
- No login wall before demonstrating value

### P3: Default to User's Workflow
- Email delivery is a first-class success path (especially SMB)
- Don't force users into unfamiliar patterns

### P4: Trust by Design
- Sources always visible
- Clear "Generated on ..." timestamp
- No hidden AI, no "magic"

### P5: Progressive Disclosure
- Start simple
- Reveal power controls (filters, modes, Ask) only when needed
- Collapse advanced options by default

### P6: Sharing as Team Feature
- Copy blocks + snapshot links replace workspace invites for MVP
- Make sharing effortless

---

## 3. Information Architecture

### Site Map

```
/                           Landing / Home (Public)
├── /try                    Anonymous Try Flow
├── /login                  Login / SSO
├── /auth/callback          OAuth Callback
│
├── /feed                   Brief Feed (Logged-in, Default)
├── /tracker                Tracker Management
│   ├── /tracker/new        Create Tracker Wizard
│   │   ├── ?mode=guided    Guided SMB Setup
│   │   └── ?mode=power     Power Pro Setup
│   └── /tracker/[id]/edit  Edit Tracker
│
├── /digest/[id]            Digest Detail (Brief)
├── /story/[id]             Story Detail + Ask
│
├── /settings               User Settings
│   ├── ?tab=email          Email Delivery
│   ├── ?tab=usage          Usage & Limits
│   └── ?tab=account        Account
│
└── /share/[token]          Public Share Page
```

### Navigation Model

#### Logged-in Navigation
- **Briefs** (default landing) - `/feed`
- **Trackers** - `/tracker`
- **Settings** - `/settings`

Keep navigation shallow. Most users should live in "Briefs" and only occasionally touch "Trackers."

#### Public Navigation
- Logo links to landing
- "Sign in" button always visible
- Minimal footer (privacy, terms)

---

## 4. Page Designs

### 4.1 Landing Page (Public)

**URL:** `/`

**Objective:** Explain the product in business terms and route users into the right "front door."

#### Layout (Desktop)

```
┌─────────────────────────────────────────────────────────────────┐
│  Logo                                    [Try it now] [Sign in] │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│           Your daily business intelligence brief                │
│              — without the reading.                             │
│                                                                 │
│     Tell us what to monitor. We'll summarize what changed,      │
│           why it matters, and where it came from.               │
│                                                                 │
│              [Try it now]  [Sign in to save]                    │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   How do you want to set up?                                    │
│                                                                 │
│   ┌─────────────────────┐   ┌─────────────────────┐             │
│   │   I run a business  │   │     I'm a pro       │             │
│   │   (simple setup)    │   │   (advanced setup)  │             │
│   └─────────────────────┘   └─────────────────────┘             │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Or start with a template:                                     │
│                                                                 │
│   ┌───────────────┐ ┌───────────────┐ ┌───────────────┐         │
│   │ Competitor    │ │ Market        │ │ Account       │         │
│   │ Moves         │ │ Opportunities │ │ Signals       │         │
│   │               │ │ & Risks       │ │               │         │
│   └───────────────┘ └───────────────┘ └───────────────┘         │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Sample Brief Preview                                          │
│   ┌─────────────────────────────────────────────────────┐       │
│   │ [Sample StoryCard - static mock]                    │       │
│   │ • Headline                                          │       │
│   │ • Bullets                                           │       │
│   │ • Why it matters                                    │       │
│   │ • Sources                                           │       │
│   └─────────────────────────────────────────────────────┘       │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│  Footer: Privacy | Terms                                        │
└─────────────────────────────────────────────────────────────────┘
```

#### Responsive Breakpoints

| Breakpoint | Layout Changes |
|------------|----------------|
| Desktop (1024px+) | 3-column template tiles, side-by-side persona cards |
| Tablet (768px-1023px) | 2-column template tiles, stacked persona cards |
| Mobile (<768px) | 1-column everything, sticky CTA button at bottom |

#### Accessibility Notes
- All CTAs have visible focus states
- Template tiles are keyboard navigable
- Color contrast meets WCAG AA (4.5:1 for text)
- Hero headline is `<h1>`

---

### 4.2 Anonymous Try Flow

**URL:** `/try`

**Objective:** Deliver immediate value while controlling cost/abuse.

#### State Diagram

```
                    ┌─────────────┐
                    │   Landing   │
                    │   Page      │
                    └──────┬──────┘
                           │ Click "Try it now" or template
                           ▼
                    ┌─────────────┐
                    │   Template  │
                    │   Selected  │
                    └──────┬──────┘
                           │ Enter prompt
                           ▼
                    ┌─────────────┐
                    │   Prompt    │
                    │   Entered   │
                    └──────┬──────┘
                           │ Click "Generate"
                           ▼
                    ┌─────────────┐
           ┌────────│   CAPTCHA   │────────┐
           │        │   Check     │        │
           │        └─────────────┘        │
           │ Pass                          │ Fail
           ▼                               ▼
    ┌─────────────┐                 ┌─────────────┐
    │  Generating │                 │   CAPTCHA   │
    │  (loading)  │                 │   Error     │
    └──────┬──────┘                 └─────────────┘
           │                               │
           │ Success                       │ Retry
           ▼                               │
    ┌─────────────┐                        │
    │   Digest    │◄───────────────────────┘
    │   View      │
    └──────┬──────┘
           │ Click "Save tracker"
           ▼
    ┌─────────────┐
    │   Login     │
    │   Page      │
    └─────────────┘
```

#### Loading States

```
┌─────────────────────────────────────────┐
│                                         │
│         ⏳ Generating your brief...     │
│                                         │
│    Finding the most relevant sources... │
│                                         │
│    [Progress indicator - indeterminate] │
│                                         │
└─────────────────────────────────────────┘
```

#### Error States

| Error | Display |
|-------|---------|
| CAPTCHA failed | "Please complete the CAPTCHA to continue" + retry |
| Rate limit | "You've reached today's free try limit. Sign in to save trackers and get more runs." |
| Generation failed | "Something went wrong. Try again." + retry button |

---

### 4.3 Login Page

**URL:** `/login`

**Objective:** Convert after value is shown; minimize drop-off.

#### Layout

```
┌─────────────────────────────────────────┐
│                                         │
│           Sign in to continue           │
│                                         │
│    Save trackers, get email briefs,     │
│            and unlock Ask.              │
│                                         │
│   ┌─────────────────────────────────┐   │
│   │   Continue with Google          │   │
│   └─────────────────────────────────┘   │
│                                         │
│   ┌─────────────────────────────────┐   │
│   │   Continue with Facebook        │   │
│   └─────────────────────────────────┘   │
│                                         │
│   ────────────────────────────────────  │
│                                         │
│   [If from anon try:]                   │
│   We'll save your tracker after         │
│   you sign in.                          │
│                                         │
└─────────────────────────────────────────┘
```

---

### 4.4 Brief Feed (App Home)

**URL:** `/feed`

**Objective:** Deliver daily utility in the most scannable format.

#### Layout

```
┌─────────────────────────────────────────────────────────────────┐
│  Briefs          Trackers          Settings              [User] │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   [Banner: Enable email delivery for daily briefs →]            │
│                                                                 │
│   Today's Briefs                            [+ Add tracker]     │
│   January 23, 2026                                              │
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ 📊 Competitor Watch                                     │   │
│   │ Updated today • 4 updates • 12 sources • ~3 min         │   │
│   │                                                         │   │
│   │ [View brief →]                                          │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ 📈 Market Opportunities                                 │   │
│   │ No meaningful updates                                   │   │
│   │ Last updated: Jan 22, 2026                              │   │
│   │                                                         │   │
│   │ [View last brief →]                                     │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ 🎯 Target Accounts                                      │   │
│   │ Running... Generating your brief                        │   │
│   │ [Skeleton loading state]                                │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Empty State

```
┌─────────────────────────────────────────┐
│                                         │
│        Add your first tracker           │
│                                         │
│   Start with a template and get your    │
│        first brief in minutes.          │
│                                         │
│        [Create tracker]                 │
│                                         │
│   ┌─────────┐ ┌─────────┐ ┌─────────┐   │
│   │Competitor│ │ Market  │ │ Account │   │
│   │  Moves  │ │  Risks  │ │ Signals │   │
│   └─────────┘ └─────────┘ └─────────┘   │
│                                         │
└─────────────────────────────────────────┘
```

---

### 4.5 Digest Detail (Brief)

**URL:** `/digest/[id]`

**Objective:** Provide a complete daily briefing that is easy to scan and share.

#### Layout

```
┌─────────────────────────────────────────────────────────────────┐
│  ← Back to Briefs                                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Competitor Watch                                              │
│   Generated on Jan 23, 2026 at 6:00 AM                          │
│   Summarized from 12 sources                                    │
│                                                                 │
│   [Email: On ▼]                          [Share]                │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ StoryCard 1                                             │   │
│   │                                                         │   │
│   │ Acme Corp Launches New Product Line                     │   │
│   │                                                         │   │
│   │ • First bullet point with key fact                      │   │
│   │ • Second bullet point with detail                       │   │
│   │ • Third bullet point with context                       │   │
│   │                                                         │   │
│   │ Why it matters: This could impact your market           │   │
│   │ positioning in the Vancouver area.                      │   │
│   │                                                         │   │
│   │ Sources (3) ▼                        [View details →]   │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ StoryCard 2                                             │   │
│   │ [Similar structure]                                     │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

### 4.6 Story Detail + Ask

**URL:** `/story/[id]`

**Objective:** Provide depth and conversion to "Ask" for logged-in users.

#### Layout

```
┌─────────────────────────────────────────────────────────────────┐
│  ← Back to Brief                                     [Share]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Acme Corp Launches New Product Line                           │
│                                                                 │
│   • First bullet with full detail and context about the         │
│     announcement that was made yesterday                        │
│   • Second bullet explaining the competitive implications       │
│   • Third bullet with pricing information revealed              │
│   • Fourth bullet about market reaction                         │
│   • Fifth bullet with analyst quotes                            │
│                                                                 │
│   ─────────────────────────────────────────────────────────     │
│                                                                 │
│   Why it matters                                                │
│   This development could impact your market positioning.        │
│   Acme has been gaining ground in the Vancouver dental          │
│   market and this new product targets the same segment.         │
│                                                                 │
│   ─────────────────────────────────────────────────────────     │
│                                                                 │
│   Suggested next step                                           │
│   Review your current pricing and consider how this             │
│   announcement affects your competitive positioning.            │
│                                                                 │
│   ─────────────────────────────────────────────────────────     │
│                                                                 │
│   Sources                                                       │
│   • TechCrunch - acme-launches-new-product.html                 │
│   • Business Insider - acme-expansion-plans.html                │
│   • Vancouver Sun - local-dental-market-shifts.html             │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Ask about this update                                         │
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ What does this mean for my business?                    │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│   Suggested questions:                                          │
│   [What changed?] [What should I do?] [Any risks?]              │
│                                                                 │
│   [Ask →]                                                       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Ask - Anonymous Teaser

```
┌─────────────────────────────────────────┐
│                                         │
│  Ask follow-up questions                │
│  (sign in required)                     │
│                                         │
│  Get quick answers grounded in the      │
│  sources — without starting from        │
│  scratch.                               │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │ Example Q: "What does this mean   │  │
│  │ for pricing?"                     │  │
│  │                                   │  │
│  │ Example A: "Based on the sources, │  │
│  │ Acme's new pricing is 15% lower   │  │
│  │ than yours..."                    │  │
│  └───────────────────────────────────┘  │
│                                         │
│  [Sign in to Ask]                       │
│                                         │
└─────────────────────────────────────────┘
```

---

### 4.7 Share Modal

**Objective:** Share in under 10 seconds.

#### Layout

```
┌─────────────────────────────────────────┐
│  Share this brief                   [×] │
├─────────────────────────────────────────┤
│                                         │
│  Copy format:                           │
│  [Short] [Bullets] [Markdown]           │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │ Acme Corp Launches New Product    │  │
│  │ Line — First competitor to offer  │  │
│  │ integrated solution. Why it       │  │
│  │ matters: Could impact your        │  │
│  │ market positioning. Sources:      │  │
│  │ TechCrunch, Business Insider.     │  │
│  └───────────────────────────────────┘  │
│                                         │
│  [Copy] ✓ Copied!                       │
│                                         │
│  ─────────────────────────────────────  │
│                                         │
│  Or create a share link:                │
│                                         │
│  [Create snapshot link]                 │
│                                         │
│  Snapshot links don't change.           │
│  They expire in 30 days.                │
│                                         │
└─────────────────────────────────────────┘
```

#### After Link Created

```
┌─────────────────────────────────────────┐
│  Share this brief                   [×] │
├─────────────────────────────────────────┤
│                                         │
│  Share link created:                    │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │ https://app.com/share/abc123...   │  │
│  └───────────────────────────────────┘  │
│                                         │
│  [Copy link] ✓ Copied!                  │
│                                         │
│  Expires: Feb 22, 2026                  │
│                                         │
│  [Revoke link]                          │
│                                         │
└─────────────────────────────────────────┘
```

---

### 4.8 Public Share Page

**URL:** `/share/[token]`

**Objective:** Let content travel through teams without user accounts.

#### Layout

```
┌─────────────────────────────────────────────────────────────────┐
│  AI Intelligence Briefing                                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Shared Brief                                                  │
│   Generated on Jan 23, 2026 at 6:00 AM                          │
│                                                                 │
│   This is an unlisted snapshot link.                            │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   [StoryCards rendered same as digest detail]                   │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Want your own daily brief?                                    │
│   [Create your tracker →]                                       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Expired/Revoked States

```
┌─────────────────────────────────────────┐
│                                         │
│   This link has expired.                │
│                                         │
│   Ask the sender for a new link.        │
│                                         │
│   Or create your own tracker →          │
│                                         │
└─────────────────────────────────────────┘
```

---

## 5. Create Tracker Wizard

### Mode Selection

```
┌─────────────────────────────────────────────────────────────────┐
│  ← Back                                                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   How do you want to set this up?                               │
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │                                                         │   │
│   │   Simple setup                                          │   │
│   │   Recommended for business owners                       │   │
│   │                                                         │   │
│   │   We'll ask a few questions to create your tracker.     │   │
│   │                                                         │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │                                                         │   │
│   │   Advanced setup                                        │   │
│   │   Recommended for pros                                  │   │
│   │                                                         │   │
│   │   Describe what you want to monitor in your own words.  │   │
│   │                                                         │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Guided SMB Flow (5 Steps)

**Step 1: Business Basics**
```
Step 1 of 5

Tell us about your business

Business type:
[Dropdown: Dental Clinic, Restaurant, Retail Store, ...]

Location:
[Text input: City, Province/State]

[Next →]
```

**Step 2: Priorities**
```
Step 2 of 5

What should we prioritize?
Select all that apply.

☐ More customers
☐ Reputation & reviews
☐ Pricing and promotions
☐ Hiring & staffing
☐ Suppliers & costs
☐ Local regulations

[← Back] [Next →]
```

**Step 3: Competitors**
```
Step 3 of 5

Competitors (optional)
Up to 3 competitors to watch.

Competitor 1: [________________]
Competitor 2: [________________]
Competitor 3: [________________]

[← Back] [Next →]
```

**Step 4: Delivery**
```
Step 4 of 5

Delivery

☑ Send me a brief by email

Frequency:
○ Daily (recommended)
○ Weekly

Weekly is great if you want fewer notifications.

[← Back] [Next →]
```

**Step 5: Review**
```
Step 5 of 5

Review your tracker

📊 Market Intelligence - Vancouver Dental

Monitoring: More customers, Reputation & reviews, Local regulations
Competitors: Acme Dental, Best Smile Clinic
Delivery: Daily email

[Edit title]

[← Back] [Create tracker & generate first brief →]
```

### Power Pro Flow

```
┌─────────────────────────────────────────────────────────────────┐
│  ← Back                                                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Describe what you want to monitor                             │
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ Track competitors in Vancouver dental clinics —         │   │
│   │ new promotions, reviews, and staffing changes           │   │
│   │                                                         │   │
│   │                                                         │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│   ▸ Advanced options                                            │
│                                                                 │
│   [Create tracker & generate first brief →]                     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

**Advanced Options (Expanded)**
```
▾ Advanced options

Region:
[Dropdown: Vancouver, BC / North America / Global]

Include keywords:
[pricing, partnership, acquisition]

Exclude keywords:
[sports, entertainment]

Cadence:
○ Daily (recommended)
○ Weekly
```

---

## 6. Accessibility Requirements

### Keyboard Navigation
- All interactive elements reachable via Tab
- Visible focus indicators on all focusable elements
- Modal dialogs trap focus
- Escape key closes modals

### Screen Readers
- Semantic HTML (`<button>`, `<nav>`, `<main>`, `<article>`)
- ARIA labels for icon-only buttons
- Live regions for toast notifications
- Form labels associated with inputs

### Color & Contrast
- Text contrast ratio: 4.5:1 minimum (WCAG AA)
- Non-text contrast: 3:1 minimum
- Don't rely on color alone for information
- Focus states visible in both light/dark modes

### Motion
- Respect `prefers-reduced-motion`
- No auto-playing animations
- Loading spinners are subtle

---

## 7. Responsive Design

### Breakpoints

| Name | Width | Usage |
|------|-------|-------|
| Mobile | < 640px | Single column, stacked |
| Tablet | 640px - 1023px | 2 columns where appropriate |
| Desktop | >= 1024px | Full layout, 3 columns |

### Mobile Considerations
- Sticky header with navigation
- Bottom sheet for modals (not centered dialogs)
- Touch targets minimum 44x44px
- No hover-dependent interactions
- Swipe gestures for dismissing

### Key Mobile Adaptations

| Component | Desktop | Mobile |
|-----------|---------|--------|
| Navigation | Top bar | Bottom tabs |
| Template tiles | 3 columns | 1 column, carousel |
| Share modal | Centered dialog | Bottom sheet |
| Tracker cards | Side-by-side actions | Stacked actions |

---

## 8. Performance UX

### Loading States
- Skeleton loaders for content areas
- Inline spinners for button actions
- Progress text for long operations ("Finding sources...")

### Optimistic Updates
- Copy to clipboard: immediate feedback
- Toggle switches: immediate visual change

### Offline Handling
- Show banner when offline
- Cache last viewed brief for offline reading
- Queue actions for when online
