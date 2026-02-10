# UX Design Document: AI Intelligence Briefing (MVP)

**Date:** February 10, 2026 (Updated)
**Status:** Updated with Tier System & Explore Section
**Audience:** Engineers, Designers

---

## Document Overview

This document defines the user experience design for AI Intelligence Briefing MVP, including UX principles, information architecture, page designs, and user flows.

**UPDATED:** This document has been updated to reflect the v2 tier system design with Explore section, curated trackers, and Flex Credits system.

### Related Documents
- [Implementation Plan - Tier System](./implementation-plan-tier-system.md) - Complete implementation roadmap
- [Tiering & Positioning v2](./ai-intelligence-brief-tiering-positioning-v2.md) - Business model and tier structure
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
├── /pricing                Pricing & Plans (Public)
├── /login                  Login / SSO
├── /auth/callback          OAuth Callback
│
├── /explore                Explore (Featured Briefs + Templates)
│   └── /explore/[id]       Curated Tracker Detail + Clone
│
├── /trackers               My Trackers (User's saved trackers)
│   ├── /trackers/new       Create Tracker
│   │   ├── ?mode=guided    Guided SMB Setup
│   │   └── ?mode=power     Power Pro Setup
│   └── /trackers/[id]      Tracker Settings & Schedule
│
├── /digest/[id]            Digest Detail (Brief)
├── /story/[id]             Story Detail + Ask
│
├── /settings               User Settings
│   ├── ?tab=account        Account & Subscription
│   ├── ?tab=credits        Flex Credits & Usage
│   ├── ?tab=email          Email Delivery
│   └── ?tab=slots          Automation Slots Summary
│
└── /share/[token]          Public Share Page
```

### Navigation Model

#### Logged-in Navigation (Updated)
- **Explore** - `/explore` (Featured Briefs + Template Library)
- **My Trackers** - `/trackers` (User's saved trackers with slot assignments)
- **Settings** - `/settings` (Account, credits, preferences)

**Header Components:**
- Logo (left)
- Navigation tabs (center)
- Credit balance indicator (right)
- User menu (right)

**Information Architecture Philosophy:**
- **Explore vs My Trackers** - Separates curated content (read-only, shared) from custom automation (user-owned, scheduled)
- This maintains narrative: "The product is your custom automation, not categories"
- Free users get value from Explore without hitting tracker limits

#### Public Navigation
- Logo links to landing
- Primary CTA: "Start Free"
- "Pricing" link
- "Sign in" button (text link)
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

### 4.4 My Trackers (Updated)

**URL:** `/trackers` (renamed from `/feed`)

**Objective:** Manage user's saved trackers with slot assignments (Daily/Weekly/Manual) and credit visibility

#### Layout (Desktop)

```
┌─────────────────────────────────────────────────────────────────┐
│  Logo  [Explore] [My Trackers] [Settings]   187 credits    👤 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   My Trackers                    3 of 5 trackers      [+ New]  │
│                                                                 │
│   ┌───────────────────────────────────────────────────────────┐ │
│   │ Daily Briefings (1 of 1 used)                            │ │
│   │                                                          │ │
│   │ ┌────────────────────────────────────────────────────┐   │ │
│   │ │ 📊 Competitor Pricing                              │   │ │
│   │ │ [Daily] Last run: 2 hours ago                      │   │ │
│   │ │                                                    │   │ │
│   │ │ [View Latest] [⚙️ Settings]                        │   │ │
│   │ └────────────────────────────────────────────────────┘   │ │
│   │                                                          │ │
│   │ + Assign a tracker to daily slot (0 available)          │ │
│   │   [Upgrade to Pro for 5 daily briefings →]               │ │
│   └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│   ┌───────────────────────────────────────────────────────────┐ │
│   │ Weekly Briefings (2 of 4 used)                           │ │
│   │                                                          │ │
│   │ ┌────────────────────────────────────────────────────┐   │ │
│   │ │ 🌱 Climate Tech                                    │   │ │
│   │ │ [Weekly] Last run: Monday 6 AM                     │   │ │
│   │ │ [View Latest] [⚙️]                                 │   │ │
│   │ └────────────────────────────────────────────────────┘   │ │
│   │                                                          │ │
│   │ ┌────────────────────────────────────────────────────┐   │ │
│   │ │ 🏠 BC Housing Policy                               │   │ │
│   │ │ [Weekly] Last run: Monday 6 AM                     │   │ │
│   │ │ [View Latest] [⚙️]                                 │   │ │
│   │ └────────────────────────────────────────────────────┘   │ │
│   │                                                          │ │
│   │ + Assign a tracker to weekly slot (2 available)          │ │
│   └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│   ┌───────────────────────────────────────────────────────────┐ │
│   │ Manual Only (1 tracker)                                  │ │
│   │                                                          │ │
│   │ ┌────────────────────────────────────────────────────┐   │ │
│   │ │ 🚀 SaaS Market Trends                              │   │ │
│   │ │ [Manual Only] Last run: Feb 8                      │   │ │
│   │ │                                                    │   │ │
│   │ │ [Generate Now (8 credits)] [⚙️]                    │   │ │
│   │ └────────────────────────────────────────────────────┘   │ │
│   └───────────────────────────────────────────────────────────┘ │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Key UI Elements

**Header:**
- Credit balance: "187 credits" (clickable → Settings > Credits tab)
- Tracker counter: "3 of 5 trackers" (shows limit enforcement)
- [+ New] button → Create tracker (disabled if at limit)

**Tracker Cards:**
- Title + icon/emoji
- Slot badge: [Daily] / [Weekly] / [Manual Only]
- Last run timestamp
- Actions:
  - "View Latest" → navigate to digest detail
  - "Generate Now (X credits)" → manual generation (manual only)
  - ⚙️ Settings → slot assignment, edit, delete

**Slot Sections:**
- Daily Briefings (X of Y used)
- Weekly Briefings (X of Y used)
- Manual Only (count)

**Upgrade Prompts:**
- Shown when slots are full
- Contextual to user's tier (e.g., "Upgrade to Pro for 5 daily briefings")

#### Empty State

```
┌─────────────────────────────────────────┐
│                                         │
│        Create your first tracker        │
│                                         │
│   Start with a template or create from  │
│        scratch. Get your first brief    │
│           in under 2 minutes.           │
│                                         │
│        [Browse Templates →]             │
│        [Create from Scratch]            │
│                                         │
└─────────────────────────────────────────┘
```

#### Free Tier State

```
┌─────────────────────────────────────────────────────────────────┐
│  Logo  [Explore] [My Trackers] [Settings]   40 credits     👤 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   My Trackers                    1 of 1 tracker       [+ New]  │
│                                  (Upgrade for more)             │
│                                                                 │
│   ┌───────────────────────────────────────────────────────────┐ │
│   │ Manual Only (1 tracker)                                  │ │
│   │                                                          │ │
│   │ ┌────────────────────────────────────────────────────┐   │ │
│   │ │ 📊 Competitor Pricing                              │   │ │
│   │ │ [Manual Only] Last run: 2 days ago                 │   │ │
│   │ │                                                    │   │ │
│   │ │ [Generate Now (8 credits)] [⚙️]                    │   │ │
│   │ └────────────────────────────────────────────────────┘   │ │
│   └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│   ⚠️ Free tier: Manual generation only                          │
│      Upgrade to Starter for 1 daily briefing + 4 weekly        │
│      [View Pricing →]                                           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Key Behaviors
- **Slot sections only show if user has slots** (Free tier shows "Manual Only" section only)
- **Generate Now button**:
  - Shows credit cost: "(8 credits)"
  - Disabled if credits insufficient: "Not enough credits (need 8, have 3)"
  - Shows upgrade prompt if disabled
- **Tracker limit enforcement**:
  - [+ New] button disabled if at limit
  - Shows "X of Y trackers" counter
  - Upgrade prompt appears when trying to create beyond limit
- **Empty slot indicators**:
  - "+ Assign a tracker to daily/weekly slot (X available)"
  - Shows upgrade prompt if 0 slots available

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

### 4.9 Explore Page (NEW)

**URL:** `/explore`

**Objective:** Provide free value through curated trackers while teaching users how to craft their own trackers. Maintains positioning: "The product is custom automation, not categories."

#### Layout (Desktop)

```
┌─────────────────────────────────────────────────────────────────┐
│  Logo   [Explore] [My Trackers] [Settings]     40 credits  👤 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Explore                                                       │
│   Browse featured briefs and use templates to create your own   │
│                                                                 │
│   ┌───────────────────────────────────────────────────────────┐ │
│   │ Featured This Week                                        │ │
│   │                                                           │ │
│   │ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐       │ │
│   │ │ 🤖           │ │ 🌱           │ │ 🏢           │       │ │
│   │ │ AI & ML      │ │ Climate Tech │ │ Competitor   │       │ │
│   │ │ Track AI     │ │ Monitor      │ │ Track pricing│       │ │
│   │ │ breakthroughs│ │ innovations  │ │ changes      │       │ │
│   │ │ Weekly       │ │ Weekly       │ │ Weekly       │       │ │
│   │ │              │ │              │ │              │       │ │
│   │ │ [Preview]    │ │ [Preview]    │ │ [Preview]    │       │ │
│   │ │ [Use as My Tracker]  [Use as My Tracker] [...]  │       │ │
│   │ └──────────────┘ └──────────────┘ └──────────────┘       │ │
│   └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│   Templates by Goal                                             │
│   [Competitive Intel] [Regulation Watch] [Market Signals] [...] │
│                                                                 │
│   ┌──────────────┐ ┌──────────────┐ ┌──────────────┐           │
│   │ Track        │ │ Monitor BC   │ │ Security     │           │
│   │ competitor   │ │ housing      │ │ advisories   │           │
│   │ pricing...   │ │ policy...    │ │ and CVEs...  │           │
│   │ Weekly       │ │ Weekly       │ │ Weekly       │           │
│   │ [Preview]    │ │ [Preview]    │ │ [Preview]    │           │
│   │ [Use Template] [Use Template] [Use Template]     │           │
│   └──────────────┘ └──────────────┘ └──────────────┘           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Key Behaviors
- **Curated Tracker Cards** show:
  - Icon/emoji
  - Title (1-2 words)
  - 1-line outcome description
  - Cadence badge ("Weekly")
  - "Preview" button → navigate to detail page
  - "Use as My Tracker" button → open clone modal (primary CTA)

- **Viewing is free** - No credit cost to view curated digests
- **Search/filter** by category (Competitive Intel, Regulation Watch, etc.)
- **Empty state** (if no featured):
  - "Check back soon for featured briefs"
  - Show all templates instead

---

### 4.10 Curated Tracker Detail & Clone Flow (NEW)

**URL:** `/explore/[id]`

**Objective:** Show full curated digest, allow Ask (with credits), and provide clone-to-own flow

#### Layout

```
┌─────────────────────────────────────────────────────────────────┐
│  Logo   [Explore] [My Trackers] [Settings]     40 credits  👤 │
├─────────────────────────────────────────────────────────────────┤
│  ← Back to Explore                                              │
│                                                                 │
│   🤖 AI & Machine Learning (Curated)                            │
│   Weekly briefing on AI breakthroughs                           │
│                                                                 │
│   [Use as My Tracker] ← Primary CTA                             │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Latest Brief (Feb 3, 2026)                                    │
│   Summarized from 15 sources                                    │
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ [StoryCards - full digest content, free to view]       │   │
│   │                                                         │   │
│   │ • OpenAI announces GPT-5 with reasoning capabilities    │   │
│   │ • Anthropic releases Claude 3.5 Opus                    │   │
│   │ • Google DeepMind achieves breakthrough in protein...   │   │
│   │                                                         │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Ask About This Brief                                          │
│                                                                 │
│   Example questions:                                            │
│   • "What changed this week?" (1 credit)                        │
│   • "Who's affected by these developments?" (1 credit)          │
│   • "What's the likely business impact?" (1 credit)             │
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ Your question...                                        │   │
│   │                                                         │   │
│   │ [Ask (1 credit)] ← Shows credit cost                   │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│   Or [Use as My Tracker] to create your own version             │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Clone Modal ("Use as My Tracker")

```
┌─────────────────────────────────────────────────────────────────┐
│  Create Your Tracker from Template                          × │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Tracker Name                                                  │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ AI & Machine Learning                                   │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│   Topics (editable)                                             │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ artificial intelligence, machine learning, AI           │   │
│   │ breakthroughs, research developments                    │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│   Schedule                                                      │
│   ○ Daily briefing (Upgrade to Starter for 1 daily) [locked]   │
│   ○ Weekly briefing (Upgrade to Starter for weekly) [locked]   │
│   ● Manual only (uses 8 Flex Credits per generation)           │
│                                                                 │
│   ⚠️ You've reached your tracker limit (1/1 trackers)           │
│                                                                 │
│   [Replace Existing Tracker ▼]  or  [Upgrade for More →]       │
│                                                                 │
│   [Cancel]  [Create Tracker]                                    │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Clone Modal - Tier Variations

**Free User:**
- Shows "Manual only" (no schedule options)
- If at limit (1/1): Show "Replace" dropdown or "Upgrade" button
- If replacement selected: Delete old tracker, create new one

**Starter User:**
- Can select "Daily" if slots available (1 daily max)
- Can select "Weekly" if slots available (4 weekly max)
- If at slot limit: Show which slots are full + "Upgrade to Pro"

**Pro+ User:**
- Full access to all schedule options based on tier limits
- No replacement needed (higher limits)

#### Key Behaviors
- **Free to view** curated digest (no credit cost)
- **Ask costs 1 credit** (uses cached evidence from curated digest)
- **Clone enforces tier limits** (tracker count, schedule availability)
- **Example questions** educate users on Ask feature
- **Use as My Tracker** is primary conversion CTA

---

### 4.11 Pricing Page (NEW)

**URL:** `/pricing`

**Objective:** Clear tier comparison emphasizing automation as key differentiator

#### Layout

```
┌─────────────────────────────────────────────────────────────────┐
│  Logo                          [Start Free]        [Sign in]   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│                     Choose Your Plan                            │
│              Start free. Upgrade for automation.                │
│                                                                 │
│   ┌──────────┬──────────┬──────────┬──────────┐                 │
│   │ Free     │ Starter  │ Pro      │ Business │                 │
│   │ $0       │ $7.99/mo │ $19.99/mo│ $49.99/mo│                 │
│   │ ─────────│──────────│──────────│──────────│                 │
│   │          │          │          │          │                 │
│   │ 1 tracker│ 5        │ 25       │ 100      │                 │
│   │          │ trackers │ trackers │ trackers │                 │
│   │          │          │          │          │                 │
│   │ 0        │ 1 daily  │ 5 daily  │ 15 daily │                 │
│   │ automation│ + 4     │ + 20     │ + 85     │                 │
│   │          │ weekly   │ weekly   │ weekly   │                 │
│   │          │          │          │          │                 │
│   │ 40       │ 300      │ 1,500    │ 5,000    │                 │
│   │ lifetime │ credits  │ credits  │ credits  │                 │
│   │ credits  │ /month   │ /month   │ /month   │                 │
│   │          │          │          │          │                 │
│   │ 14 days  │ 90 days  │ 1 year   │ 2 years  │                 │
│   │ history  │ history  │ history  │ history  │                 │
│   │          │          │          │          │                 │
│   │ [Current]│[Upgrade] │[Upgrade] │[Contact] │                 │
│   └──────────┴──────────┴──────────┴──────────┘                 │
│                                                                 │
│   Feature Details                                               │
│   ────────────────────────────────────────────────────────────  │
│                                                                 │
│   ✓ Browse curated briefs (all tiers)                           │
│   ✓ Ask questions (consumes Flex Credits)                       │
│   ✓ Share links (all tiers)                                     │
│   ✓ Email delivery (Starter+)                                   │
│   ✓ Priority queue (Pro+)                                       │
│                                                                 │
│   ────────────────────────────────────────────────────────────  │
│                                                                 │
│   FAQ                                                           │
│   What are Flex Credits?                                        │
│   What's the difference between daily and weekly briefings?     │
│   Can I change my plan later?                                   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Pricing Copy

- **Free:** "Create one tracker + explore templates"
  - "Generate real digests with lifetime credits. Browse curated briefs. Upgrade for automation."

- **Starter:** "Autopilot for your top priority"
  - "1 daily briefing + weekly tracking for the rest."

- **Pro:** "Your daily research stack"
  - "5 daily briefings, 25 trackers, and deeper Ask."

- **Business:** "Team intelligence at scale"
  - "More daily briefings, more trackers, and shared workflows."

---

### 4.12 Settings Page (Updated with Tier System)

**URL:** `/settings`

**Objective:** User dashboard for tier info, credit management, and preferences

#### Layout

```
┌─────────────────────────────────────────────────────────────────┐
│  Logo   [Explore] [My Trackers] [Settings]     187 credits 👤 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Settings                                                      │
│                                                                 │
│   [Account] [Flex Credits] [Email] [Slots]                      │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Account & Subscription                                        │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ Email: user@example.com                                 │   │
│   │ Plan: Starter ($7.99/mo)                                │   │
│   │ Next billing: March 1, 2026                             │   │
│   │                                                         │   │
│   │ [Upgrade to Pro →]                                      │   │
│   │ [Manage Subscription]                                   │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Flex Credits                                                  │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ Balance: 187 / 300 credits                              │   │
│   │ Resets: March 1, 2026                                   │   │
│   │                                                         │   │
│   │ ▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░ 62% remaining                       │   │
│   │                                                         │   │
│   │ Recent Usage:                                           │   │
│   │ • Feb 9: Manual refresh (-8 credits) Competitor...     │   │
│   │ • Feb 8: Ask question (-1 credit) Climate Tech         │   │
│   │ • Feb 7: Manual refresh (-8 credits) SaaS...           │   │
│   │                                                         │   │
│   │ [View Full History]                                     │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Email Delivery                                                │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ ☑ Daily digest emails enabled                           │   │
│   │                                                         │   │
│   │ Send time: 7:00 AM (Pacific)                            │   │
│   │                                                         │   │
│   │ [Save Preferences]                                      │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   Automation Slots                                              │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │ Daily Briefings: 1 of 1 used                            │   │
│   │ Weekly Briefings: 3 of 4 used                           │   │
│   │                                                         │   │
│   │ [Manage Trackers →]                                     │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### Tab Contents

**Account Tab:**
- Email address
- Current plan badge (Free/Starter/Pro/Business)
- Next billing date (paid tiers)
- Upgrade CTA (if not Business tier)
- "Manage Subscription" button → Stripe portal

**Flex Credits Tab:**
- Current balance with progress bar
- Monthly allowance (paid tiers) or "Lifetime" (Free)
- Reset date (paid tiers only)
- Recent usage history (last 10 transactions)
- "View Full History" → full transaction log

**Email Tab:**
- Toggle: Enable/disable email delivery
- Send time picker (paid tiers only)
- Free tier: Toggle disabled with "Upgrade for email delivery"

**Slots Tab:**
- Summary: "X of Y daily slots used", "X of Y weekly slots used"
- Link to "Manage Trackers" → `/trackers`

#### Key Behaviors
- **Free tier**: No reset date shown (lifetime credits), email toggle disabled
- **Paid tiers**: Show monthly allowance, reset date, email enabled
- **Credit progress bar** changes color: Green (>50%), Yellow (20-50%), Red (<20%)
- **Upgrade prompts** contextual to current tier (Free → Starter, Starter → Pro)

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
