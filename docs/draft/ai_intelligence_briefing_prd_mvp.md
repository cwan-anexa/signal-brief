# PRD: AI Intelligence Briefing for Businesses (MVP)
*Date:* January 23, 2026  
*Status:* Draft for review  
*Owner:* Product / Engineering  
*Audience:* Founders, operators, product/growth/sales leaders, consultants

---

## 1. Summary
Build an AI-powered intelligence briefing product for professionals and small-to-mid businesses. Users define what they want to monitor in plain language (competitors, market signals, regulations, suppliers, target accounts). The system delivers scheduled, consolidated briefs that answer:

- **What changed?**
- **Why it matters to my business**
- **What to do next (lightweight suggestion)**
- **Where it came from (sources)**

The MVP supports two acquisition funnels with a single core product:
1) **Local SMBs (low tech literacy):** guided setup, email-first delivery, “done-for-me” experience.
2) **Online inbound (tech/AI savvy):** faster setup, more control, templates and tuning.

---

## 2. Problem
Business users don’t want “news.” They want **decision-relevant signals** without doing research:
- Information is scattered across news sites, press pages, blogs, pricing pages, job boards, regulator pages, etc.
- Teams waste time scanning, forwarding links, and repeating the same research in meetings.
- Generic news aggregators are broad and repetitive; enterprise intel tools can be expensive and heavy.

---

## 3. Goals and non-goals

### Goals (MVP)
- **Flexible tracking:** Create “Trackers” from natural language (no rigid categories).
- **Consolidated briefing:** Merge duplicate coverage into StoryCards with multiple sources.
- **Business framing:** Briefs include “why it matters” and a lightweight “next step” suggestion.
- **Trust:** Always show sources and “generated on” timestamps.
- **Cost and abuse control:** Anonymous try mode with CAPTCHA + strict limits; logged-in users have higher limits; “Ask” is logged-in only.
- **Sharing:** One-click share (copy blocks) + unlisted snapshot share links (no regeneration).
- **SSO:** Google + Facebook sign-in to reduce friction.

### Non-goals (MVP)
- Workspace invites / team membership and permissions.
- Real-time breaking alerts (beyond scheduled runs).
- Fully personalized “why it matters to you” across recipients.
- Complex cross-user topic caching and equivalence (beyond storing generated briefs).

---

## 4. Target users and value (two funnels)

### Persona A: Local SMB owner/operator (low tech literacy)
**Job to be done:** “Tell me what’s happening that affects my business so I can act without research.”  
**Primary channel:** Email  
**Success looks like:** Reads in 2 minutes, forwards to a partner/staff, takes a concrete action.

### Persona B: Online inbound pro (tech/AI savvy)
**Job to be done:** “Give me a monitoring system I can tune to stay ahead in my niche.”  
**Primary channel:** Web app + share links  
**Success looks like:** Uses multiple trackers, shares briefs, tries deep-dive/chat, upgrades for higher limits.

---

## 5. Value proposition and positioning
**Positioning:** “Your daily business intelligence brief - tailored to what you care about - without the reading.”

### Differentiators
- Natural-language tracking (intent-first, not category-first).
- Consolidation-first feed (one StoryCard per story, many sources).
- Beyond headlines (supports web intelligence sources in the same workflow - can be expanded post-MVP).
- Share-ready outputs (copy blocks + snapshot links) designed for business communication.

### Portfolio fit (consultancy)
The product is a demoable “AI-assisted workflow system” (monitor → synthesize → distribute → discuss → act) that supports consultancy sales:
- Setup/tuning services for SMBs
- Industry tracker packs
- Integrations and workflow rollouts as paid engagements

---

## 6. Core concepts and objects

### Tracker
A saved monitoring definition.
- **Inputs:** plain-language description, optional settings (region, cadence, mode).
- **Output:** scheduled Briefs.

### Brief (Digest)
A run output for a Tracker at a time window (e.g., “Today”).
- Contains StoryCards (clustered items).

### StoryCard
A consolidated story update with multiple sources.
- Headline
- 3–5 key bullets
- Why it matters (business impact)
- What changed (when available)
- Sources list

### Share
- Copy blocks (short/bullets/markdown)
- Unlisted snapshot share links to stored content (no regeneration)

---

## 7. Homepage templates (MVP entry points)
We lead with templates that are: frequent, high business value, and clearly differentiated.

| Template | Best for | Why it updates frequently | Notes |
|---|---|---|---|
| Competitor Moves | Founders, Product, Growth | launches, pricing, partnerships, hiring, funding | Strongest default template |
| Market Opportunities & Risks | SMB owners, Ops | local regs, supplier changes, seasonal shifts, sector signals | Great for low-tech SMB funnel |
| Account Signals | Sales/BD, Agencies | funding, leadership changes, hiring spikes, partnerships | More “pro” oriented; cap list size in MVP |

---

## 8. Experience design (flows)

### 8.1 Anonymous “Try it” (no login)
**Goal:** prove value fast while controlling cost.
1. Landing → choose a template → enter a short description.
2. CAPTCHA gate on generation.
3. Generate one brief (limited runs/day).
4. Read StoryCards + sources.
5. Share via **copy blocks** (allowed); share links are optional but recommended as logged-in only.
6. CTA: “Sign in to save trackers + enable daily email delivery.”

**Ask:** Not available for anonymous users. Show a static teaser (scripted example Q&A / screenshot).

### 8.2 Guided Setup (Local SMB)
**Goal:** simplest path to useful output, email-first.
1. Pick “I run a business” setup.
2. Answer 3–5 prompts (business type, location, competitors optional, priorities).
3. Choose delivery cadence (daily/weekly email).
4. Receive first brief; adjust with a single “More like this / Less like this” control.

### 8.3 Power Setup (Online pro)
**Goal:** fast creation with optional tuning.
1. Pick “I’m a pro” setup.
2. Create tracker from freeform description.
3. Optional filters: region, include/exclude keywords, cadence, mode.
4. In-app feed + share link + copy formats.
5. “Ask” available after login (gated by limits).

---

## 9. Sharing spec (MVP)
**Decision:** No workspace invites. Sharing is how briefs travel inside teams.

- **Copy blocks:** short paragraph, bullets, markdown; deterministic from stored fields.
- **Unlisted snapshot links:** immutable views of a stored Brief/StoryCard. No regeneration.
- **Privacy defaults:** shared view excludes user/company identity and personalization.

(Full details: `share_content_spec.md`)

---

## 10. Access model and cost controls

### 10.1 Tiers (MVP)
| Tier | Who it’s for | Key capabilities | Limits / guards |
|---|---|---|---|
| Anonymous Try | demo | generate 1 brief, view details, copy share | CAPTCHA + strict quotas, no Ask |
| Logged-in Free | individuals | save trackers, scheduled briefs, share links, limited Ask | higher quotas + rate limits |
| Paid (later) | teams/pros | more trackers, more cadence, more Ask, intel mode | metered usage + budgets |

### 10.2 Cost protections (required)
- Scheduled generation by default (reduce on-demand spikes)
- Max sources per brief/story
- Hard caps on input/output tokens
- Rate limiting per session/user/IP
- Daily spend circuit breaker (degrade expensive endpoints)
- Idempotent generation per tracker+day (avoid duplicate charges)

---

## 11. Functional requirements (MVP)

### 11.1 Authentication
- Google SSO
- Facebook SSO
- Anonymous session support with CAPTCHA-gated generation

### 11.2 Tracker management
- Create/edit/delete trackers
- Template-based creation (competitor, market/risk, account signals)
- Settings: region, cadence (daily default), output style

### 11.3 Brief generation
- Scheduled daily run for logged-in trackers
- On-demand generation limited (optional, paid hook)
- Consolidate sources into StoryCards
- Include sources in all outputs

### 11.4 Feed and detail views
- Tracker list and latest brief timestamps
- StoryCard list with bullets + why-it-matters
- Story detail with expanded summary + sources

### 11.5 Ask (logged-in only; gated)
- “Ask” from story detail
- Grounded to the story’s evidence pack/sources
- Strict quotas enforced by tier
- Anonymous sees teaser only (no model call)

### 11.6 Sharing
- Copy blocks (short/bullets/markdown)
- Create and revoke unlisted snapshot links

### 11.7 Email delivery (business-critical)
- Logged-in users can enable daily/weekly email briefs per tracker
- Email includes top StoryCards + share link

---

## 12. Non-functional requirements
- Trust and transparency: always show sources and generated timestamp
- Reliability: idempotent generation, retry-safe jobs
- Security: server-side key protection; strict auth checks
- Performance: feed reads fast; generation can be async with progress states

---

## 13. Analytics and success metrics

### Product metrics
- Activation: first brief generated
- Engagement: brief opens (in-app/email), story detail opens
- Sharing: copy clicks, share link creation, share link views
- Conversion: anonymous → logged-in; logged-in → paid (later)
- Retention: D7 for logged-in users (separately for SMB vs pro funnel)

### Efficiency metrics
- Cost per brief
- Tokens per brief / per Ask
- % of feed loads served from stored briefs (no regeneration)

---

## 14. Rollout plan (suggested)
1) Anonymous try + first brief + copy sharing
2) SSO + saved trackers + scheduled briefs
3) Email delivery (logged-in)
4) Share links (snapshot)
5) Ask (logged-in only) with strict quotas

---

## 15. Risks and mitigations
- **Low relevance → churn:** Start with templates and guided setup; keep scope narrow.
- **Publisher access variability:** Always link to sources; store minimal snippets.
- **Runaway spend / abuse:** CAPTCHA + quotas + circuit breaker + Ask logged-in only.
- **SMB adoption friction:** Email-first delivery; consultancy-assisted onboarding.

---

## 16. Open questions (for next iteration)
- Exact quotas per tier (anonymous vs free vs paid)
- Default email cadence per persona (daily vs weekly)
- Whether anonymous users can generate snapshot links (default: no)
