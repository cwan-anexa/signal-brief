# AI Intelligence Brief — Tiering & Positioning (MVP)

> **⚠️ SUPERSEDED — 2026-04-22**
>
> This document is superseded by [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md) for positioning, ICP, cadence, and tier structure.
>
> **What's still valid here:** nothing substantive for product/tier decisions. Some of the design-language ("decision-ready," "Set it once / Stay current / Understand faster / Share instantly" pillars) carried forward into v3, but pull those from v3 rather than this file.
>
> **What changed in v3:**
>
> - Daily cadence removed (weekly-only scheduled + manual via credits)
> - Tier hero shifted from "5 daily briefings" → "10 weekly briefs + credits + exports"
> - Unlimited brief configs (title-gen rate-limited)
> - Prices unchanged: $7.99 / $19.99 / $49.99
> - ICP tightened: "cadence-bound knowledge workers" (weekly-output producers)
>
> **Do not use this doc for new design work.** Left in-repo only for historical trace.

---

**Pricing (monthly):**

- **Starter:** **$7.99**
- **Pro:** **$19.99**
- **Business:** **$49.99**

This document defines:

1. The tiering structure (features + limits)
2. The unified **Flex Credits** system
3. Positioning strategy (prosumer-first, consumer-friendly wrapper)
4. Suggested marketing/site writing (copy blocks + upgrade prompts)

---

## 1) Product framing (what we sell)

**Core value:** _User-defined trackers that generate daily/weekly briefs so you don’t have to monitor the internet yourself._

We sell three things:

1. **Automation** (daily/weekly scheduled brief generation)
2. **Coverage** (how many trackers you can save and put on autopilot)
3. **Depth** (how much you can interrogate the cached evidence via Ask)

---

## 2) Key mechanics (MVP)

### 2.1 Trackers

A **Tracker** is a user-defined topic/query. Example:

- “Competitor pricing changes in Canada”
- “BC housing policy updates”
- “AI agent frameworks in production”

### 2.2 Daily/Weekly scheduling

- **Daily**: one fresh web search + digest generation per day, per active tracker.
- **Weekly**: same, but once per week.

### 2.3 Evidence caching (powers Ask)

Each scheduled run stores:

- the **digest** (structured JSON)
- the **evidence bundle** (URLs, titles, snippets, timestamps if available)

**Ask** uses cached evidence by default (no web search).  
A user can optionally “Check the live web” which uses credits.

### 2.4 Curated Trackers & Template Library (Explore)

Curated Trackers are **shared, read-only** tracker “channels” we run on a fixed cadence (typically weekly). They serve two purposes:

- **Free value boost with near-zero marginal cost:** everyone sees the same digest; viewing is free.
- **Tracker education:** each curated tracker doubles as a **template** users can clone and customize.

Key behaviors:

- Curated digests are generated **once per tracker per cadence** (shared across users).
- **Viewing curated digests is free.**
- **Ask about a curated digest consumes Flex Credits** (evidence-only by default).
- Curated trackers live in **Explore** (not in “My Trackers”) so we don’t accidentally position the app as a generic news reader.

### 2.5 “Explore” vs “My Trackers” (information architecture)

- **Explore:** Featured Briefs + Template Library (curated). Browse, preview, Ask (credits), and **clone**.
- **My Trackers:** User-owned trackers only. These are the trackers that count toward plan limits and can be scheduled (daily/weekly).

This separation keeps the core narrative: **the product is your custom automation**, not categories.

---

## 3) Flex Credits system (one meter for Ask + extras)

### 3.1 What Flex Credits are

Flex Credits are a single usage currency for:

- **Ask** questions (grounded to cached evidence)
- **Manual refreshes** (run a tracker outside the schedule)
- **Ask with Live Web** (web search + answer)
- Any other “extra” action that triggers **web search** or significant model usage

**Principle:** _Your plan includes a certain amount of automation. Anything beyond that uses Flex Credits._

### 3.2 How credits map to actions (user-facing)

These are **typical** costs; the system charges based on actual usage.

- **Ask (evidence-only):** ~**1 credit**
- **Manual refresh (Live Web digest):** ~**8 credits**
- **Ask with Live Web:** ~**10 credits**

### 3.3 Engineering note (server-side charging)

Internally, credits are computed from actual model/tool usage to keep costs fair and predictable:

- credits scale with:
  - number of web search tool calls
  - input/output tokens used

(We can “reserve” a max credit hold before execution and settle after.)

---

## 4) Tiering structure (MVP)

### 4.1 Free (signed-in)

**Purpose:** deliver the “aha” moment (custom tracker works) while keeping costs bounded.

- **Trackers saved:** **1**
- **Scheduled automation:** **None**
- **Lifetime Flex Credits:** **40** _(≈ 5 live refreshes at ~8 credits each)_
- **Explore curated trackers:** browse **Featured Briefs** (free to view)
- **Ask on curated briefs:** consumes Flex Credits (evidence-only by default)
- **Use template:** clone a curated tracker into **My Trackers** (counts toward your 1 tracker limit)
- **Ask:** uses Flex Credits (default evidence-only)
- **History:** last **14 days**
- **Sharing:** share links for saved digests (MVP)

## **Why this converts:** users can truly create their own tracker and generate real digests, then naturally want automation.

### 4.2 Starter — $7.99/mo

**Positioning:** “Put a few things on autopilot.”

- **Trackers saved:** **5**
- **Automation included (does NOT consume Flex Credits):**
  - **Daily slots:** **1** tracker/day
  - **Weekly slots:** **4** trackers/week
  - _(user can swap which trackers occupy daily/weekly slots at any time)_
- **Flex Credits included:** **300 / month**
- **Explore curated trackers:** browse Featured Briefs and clone templates into your account
- **History:** **90 days**
- **Delivery:** email + notifications (as available)

**Upgrade trigger to Pro:** users want 2–5 daily briefings, more trackers, and deeper Ask.

---

### 4.3 Pro — $19.99/mo

**Positioning:** “Your full research stack, daily.”

- **Trackers saved:** **25**
- **Automation included (no Flex Credits):**
  - **Daily slots:** **5**
  - **Weekly slots:** **20**
- **Flex Credits included:** **1,500 / month**
- **Explore curated trackers:** browse Featured Briefs and clone templates into your account
- **History:** **1 year**
- **Priority:** faster generation queue (soft priority)

**Upgrade trigger to Business:** teams, higher volumes, shared trackers, admin controls.

---

### 4.4 Business — $49.99/mo

**Positioning:** “Team intelligence that stays current.”

- **Trackers saved:** **100**
- **Automation included (no Flex Credits):**
  - **Daily slots:** **15**
  - **Weekly slots:** **85** _(or “unlimited weekly” with fair-use guardrails)_
- **Flex Credits included:** **5,000 / month**
- **Explore curated trackers:** browse Featured Briefs and clone templates into your workspace
- **History:** **2 years**
- **Team features (MVP+):**
  - shared trackers/workspace
  - role-based access (admin/member)
  - shared digest links and comments (optional later)

---

## 5) Why this ladder works (conversion + cost control)

### 5.1 Strong free-to-paid motion

Free offers:

- real custom tracker creation
- real digests (via lifetime credits)
- Ask experience

But it **withholds automation**, which is the recurring value.

### 5.2 Clear paid upgrade reasons

- Starter sells **autopilot** for one high-priority topic daily.
- Pro sells **multiple daily lanes** (the common “I track several things for work” need).
- Business sells **scale + collaboration**.

### 5.3 Cost predictability

- Automation is capped by **daily slots**.
- Additional usage uses **Flex Credits** (bounded, measurable).

---

## 6) Positioning strategy (prosumer-first, consumer-friendly wrapper)

### 6.1 Primary positioning (what we lead with)

**“Daily briefings for what you care about—automatically.”**

This reads consumer-friendly, but supports prosumer value.

### 6.2 Core ICP (initial go-to-market)

**Prosumer / individual professionals:**

- founders, marketers, PMs, consultants, job seekers, creators
- they benefit from daily/weekly tracking and will pay for mental-load reduction

### 6.3 Secondary expansion (later)

**Consumer + hobby niches:**

- sports cards, gaming markets, local events, specific interests

### 6.4 Messaging pillars

1. **Set it once**: define a tracker in plain English
2. **Stay current**: daily/weekly digests reduce monitoring time
3. **Understand faster**: Ask questions grounded to sources
4. **Share instantly**: send a brief to colleagues/clients

### 6.5 Proof/credibility hooks (copy direction)

- “Cited sources” / “evidence-first”
- “Fresh daily web results”
- “Ask grounded to what we found”

---

## 7) Suggested website & in-app writing (copy blocks)

### 7.1 Hero section

**Headline:**  
**Stay on top of what matters—without checking 20 tabs.**

**Subheadline:**  
Create trackers in plain English. Get daily or weekly briefings with cited sources. Ask follow-up questions grounded to the evidence.

**Primary CTA:** Start free  
**Secondary CTA:** See examples

### 7.2 “How it works” (3 steps)

1. **Create a tracker** — “Competitor pricing changes in Canada”
2. **Get briefings** — daily or weekly digests with sources
3. **Ask questions** — “What changed since yesterday?” “Who’s impacted?”

### 7.4 Explore & Template Library experience (UX + copy)

**Goal:** help users create high-quality trackers quickly (without “blank page” syndrome) while keeping curated content from cannibalizing custom automation.

#### Explore landing (what users see)

Sections:

- **Featured this week** (curated trackers with the freshest digest)
- **Templates by goal** (Competitive Intel, Regulation Watch, Job Market, Product Updates, Local Market, etc.)
- **Search templates** (type “pricing”, “changelog”, “funding”, “policy”, “security advisory”…)

Template card content (keep it concrete):

- Title + 1-line “Outcome”
- Example tracker prompt snippet (first ~120 chars)
- Cadence badge (e.g., Weekly)
- “Preview latest brief” + “Use template” buttons

**Card microcopy examples**

- “Track competitor pricing page updates, discounts, and pricing announcements. Exclude opinions and reviews.”
- “Monitor {Company} release notes, changelog posts, and breaking changes. Exclude marketing content.”

#### Curated tracker detail

When a user clicks a curated tracker:

- Show **latest digest** + sources/evidence
- Show **example questions** (“What changed this week?”, “Who’s affected?”, “What’s the likely impact?”)
- Primary CTA: **Use as my tracker**
- Secondary CTA: **Ask about this brief** (shows credit cost)

#### “Use as my tracker” (clone flow)

Clicking **Use as my tracker** opens a pre-filled Create Tracker modal:

1. **Name** (editable) — defaults from template
2. **Prompt** (editable) — the full template prompt
3. **Schedule** — Daily / Weekly / Manual
4. **Confirm**

Rules:

- If the user is at their **tracker limit**, show:
  - “Replace an existing tracker” (picker) or “Upgrade”
- If the user’s plan doesn’t allow the chosen **schedule** (e.g., Free choosing Daily), show:
  - “Upgrade to enable scheduling” (and allow Manual creation)

This is the key behavior that turns curated trackers into a **teaching tool** rather than a news category.

### 7.4 Value bullets (prosumer-leaning)

- **Competitive intel** without manual monitoring
- **Policy/reg updates** summarized with citations
- **Market signals** in a readable daily brief
- **Faster decisions** with Ask grounded to sources

### 7.5 Pricing page plan blurbs

**Free** — _Create one tracker + explore templates_  
“Generate real digests with lifetime credits. Browse curated briefs. Upgrade for automation.”

**Starter ($7.99)** — _Autopilot for your top priority_  
“1 daily briefing + weekly tracking for the rest.”

**Pro ($19.99)** — _Your daily research stack_  
“5 daily briefings, 25 trackers, and deeper Ask.”

**Business ($49.99)** — _Team intelligence at scale_  
“More daily briefings, more trackers, and shared workflows.”

### 7.6 Plan comparison table language (avoid jargon)

Use:

- “Daily briefings” (instead of “daily slots” in marketing)
- “Weekly briefings”
- “Flex Credits for extras”

Example row labels:

- Daily briefings included
- Weekly briefings included
- Trackers you can save
- Flex Credits for Ask & refreshes
- History length

### 7.7 Upgrade prompts (in-product)

**When Free user tries to schedule:**  
“Scheduling is part of Starter. Upgrade to get 1 daily briefing and weekly automation.”

**When credits run low:**  
“You’re almost out of Flex Credits. Upgrade to keep generating and unlock automation.”

**When Starter user wants 2nd daily briefing:**  
“You’ve used your 1 daily briefing. Upgrade to Pro for 5 daily briefings.”

### 7.8 Email/notification copy (short, high CTR)

**Daily:**  
“Your brief is ready: {Tracker Name} →”

**Weekly:**  
“Weekly roundup: {Tracker Name} (Top 5 changes) →”

---

## 8) Notes / knobs we can tune after launch

- Adjust daily/weekly slots based on observed usage + margins
- Adjust included Flex Credits based on:
  - average Ask volume
  - refresh behavior
  - plan upgrade rates
- Add add-on packs:
  - “+500 Flex Credits” (micro-upgrade)
  - “+2 daily briefings” (slot add-on)

---

## 9) Quick summary (what we’re shipping)

- **Free:** 1 tracker + lifetime credits (manual runs only)
- **Starter:** 5 trackers + 1 daily + weekly + credits
- **Pro:** 25 trackers + 5 daily + weekly + more credits
- **Business:** 100 trackers + 15 daily + lots of weekly + big credits + team features

**Positioning:** prosumer-first value (work ROI) with consumer-friendly language.
