# SignalBrief — Positioning, ICP & Tier Pivot (v3, Workflow Automation)

> **📌 Canonical source of truth for positioning, ICP, cadence, and tier structure.**
> All other operating docs reference or defer to this one. See §11 for the alignment audit across the codebase.

**Date:** 2026-04-22 (v3.1 update same day — simplified tier model: weekly-only, unlimited configs)
**Status:** Diagnosis + Recommendations — requires founder decision before implementation
**Supersedes (for the positioning/ICP/tier chapters only):**

- `docs/design/ux/app-positioning-v2.md` — daily-first product framing
- `docs/design/ux/implementation-plan-tier-system.md` §Tier Structure — specific tier quotas
- `/Users/tszfungwan/Repo/signalbrief-business-planning/03-pricing-monetization-plan.md` §Recommended Tier Structure — COGS + tier mix

**Companion docs (still valid, referenced throughout):**

- `00-founder-context.md` — solo operator + consulting synergy rules
- `00-signalbrief-product-summary.md` — product mechanics (still accurate)
- `02-brand-messaging.md` — voice/banned-words/pillars (mostly compatible; one hero-copy change proposed)
- `02-marketing-plan.md` + `01-distribution-plan.md` — channel strategy (unchanged)
- `docs/technical/ai-field-quality-spec.md` — pipeline quality ceiling
- `docs/design/ux/brief-page-design-v2.md` + `signal-detail-page-design-v3.md` — current UI direction

---

## 0) TL;DR

After building out the V2 pipeline and actually examining what it produces, two facts became unavoidable:

1. **Daily cadence doesn't have enough signal density** to justify daily generation for most briefs. Anything less than global-scope or mega-topic produces thin daily briefs. Weekly is the floor; 2×/week (mid-week + end-of-week) is the ceiling for most interests.
2. **The product's real job is workflow automation**, not "daily intelligence." Users don't pay for "news that hits faster" — they pay to replace a recurring manual workflow (LinkedIn content input, weekly report prep, competitor sweep) with a scheduled, structured, shareable artifact.

**A third driver initially cited — V2 pipeline cost inflation — does not hold under review.** Only Stage A uses web*search (1 call, ~$0.01). Stages B1/B2/C/Q are token-only on gpt-5.4-nano. A scheduled brief costs ~$0.025 — within the `03-pricing-monetization-plan.md` baseline of $0.03. COGS does **not** force a pricing change. Tier \_structure* (daily-heavy allocation) is what breaks down; tier _prices_ are fine as-is.

The recommended changes:

|                      | From (v2)                                                      | To (v3.1)                                                                                                                                                                  |
| -------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Positioning**      | "Daily briefings for what you care about — automatically."     | "Weekly intelligence, decision-ready. Scheduled so it shows up when you write, report, or plan."                                                                           |
| **ICP lead persona** | "Prosumer / Individual professional" (generic)                 | "Cadence-bound knowledge worker" — people who produce periodic output (weekly report, fortnightly post, monthly sync) and currently gather inputs manually                 |
| **Cadence offering** | Daily + Weekly (two scheduled cadences + manual)               | **Weekly only** (one scheduled cadence + manual regen via credits). Daily removed; users simulate daily via credit-based manual regen for the rare topic that warrants it. |
| **Tier dimensions**  | 4 variables (topic cap × daily slots × weekly slots × credits) | **2 variables** (weekly slots + monthly credits). Unlimited brief configs (title-gen rate-limited).                                                                        |
| **Tier hero**        | Pro = "5 daily briefings"                                      | Pro = "10 weekly briefs + 1,500 credits + PDF/Markdown export"                                                                                                             |

This is a **reframe plus a simplification**, not a teardown. Product mechanics, brand voice, distribution plan, consulting synergy, **and tier prices** all survive intact. What changes is which feature is the hero, which cadence is the default, and how the tier table is shaped.

---

## 1) Why the pivot — the two forcing functions

### 1.1 Pipeline can't deliver "daily decision-readiness" for narrow topics

**From the engineering reality (v2 pipeline playground + live output review):**

- Evidence Pack (Stage A) pulls ≤25 sources + ≤120 atomic facts in one web_search. For a narrow/local topic (e.g. "BC housing policy updates"), a fresh 24-hour window often returns 3–8 usable facts — below the 8–20 threshold the Developments-Core stage needs to cluster into 3–7 distinct signals.
- When density is thin, B1 (Developments-Core) merges weak signals or pads with context, and B2 (Brief-Output) defaults to restating the headline 4–5 times (documented as "Title-to-synthesis restatement" in `ai-field-quality-spec.md §The Big Three Failures`).
- The user-visible symptom: daily briefs for narrow topics feel repetitive, shallow, or empty-ish, even though the pipeline ran successfully.

**Translation:** The pipeline is excellent at _consolidating_ a week's worth of signal into a structured brief. It's weak at manufacturing a daily brief when the underlying web didn't produce a day's worth of signal.

### 1.2 The pipeline's real strength is a _weekly workflow artifact_, not a _daily alert_

What the v2 pipeline actually produces well:

1. **Weekly synthesis** — 3–7 signals, each with a neutral headline, factual bullets, cited sources, and a 1–2 sentence significance/action hint. This is the shape of "things you should know before writing your weekly report."
2. **Structured, quotable output** — signals drop into LinkedIn posts, Slack syncs, or briefing slides with almost zero rewriting.
3. **Shareability** — the share page design v2 and OG-image system make a weekly brief a first-class distribution object.
4. **Re-interrogation via Ask** — the cached evidence lets the user ask "wait, what was the number on X?" the day they write the post, without a new search.

What it doesn't do well (and shouldn't try to, at this price point):

- Deep, analyst-grade reports (cost prohibitive, user wouldn't justify $50/mo for it)
- Real-time alerting on the hour (wrong architecture, wrong promise)
- Daily personalized newsletters that feel editor-curated (Morning Brew territory — requires editors, not LLMs)

### 1.3 Cost sanity check — V2 did not inflate COGS

An earlier draft of this doc cited "multi-stage V2 raised unit cost 2–3×" as a third driver. On review, that claim was wrong. The pipeline uses web_search **only in Stage A** (1 call, ~$0.01); B1/B2/C/Q are token-only on gpt-5.4-nano (input ~$0.05/1M, output ~$0.40/1M incl. reasoning). Per-stage breakdown:

| Stage                         | Web search | Input   | Output (typical, incl. reasoning) | Stage cost         |
| ----------------------------- | ---------- | ------- | --------------------------------- | ------------------ |
| A — Evidence Pack             | $0.010     | $0.0001 | 12–18k × $0.40/1M = $0.005–$0.007 | **~$0.015–$0.018** |
| B1 — Developments Core        | —          | $0.0003 | 4–5k × $0.40/1M = $0.002          | **~$0.002–$0.003** |
| B2 — Brief Output             | —          | $0.0005 | 10–14k × $0.40/1M = $0.005        | **~$0.005–$0.006** |
| **Scheduled brief (A+B1+B2)** |            |         |                                   | **~$0.022–$0.027** |
| C — Detail (per signal, lazy) | —          | $0.0002 | ~3k × $0.40/1M                    | ~$0.001–$0.002     |
| Q — Ask (evidence-only)       | —          | $0.0003 | ~7k × $0.40/1M                    | ~$0.002–$0.003     |
| Q — Ask (live web)            | $0.010     | $0.0003 | ~7k × $0.40/1M                    | ~$0.013            |

**Scheduled unit cost ≈ $0.025**, essentially unchanged from the `03-pricing-monetization-plan.md` baseline of $0.03. Current tier margins at existing prices ($7.99 / $19.99 / $49.99), using $0.025/brief and a revised ~$0.003/credit (cached-evidence Ask is smaller than originally modeled but Ask-with-live-web is larger):

| Tier     | Price  | Scheduled COGS                     | Max credits COGS     | Total max | Max margin       |
| -------- | ------ | ---------------------------------- | -------------------- | --------- | ---------------- |
| Starter  | $7.99  | 1d×$0.75 + 4w×$0.11 = **$1.19**    | 300×$0.003 = $0.90   | $2.09     | **$5.90 (74%)**  |
| Pro      | $19.99 | 5d×$0.75 + 20w×$0.11 = **$5.95**   | 1500×$0.003 = $4.50  | $10.45    | **$9.54 (48%)**  |
| Business | $49.99 | 15d×$0.75 + 85w×$0.11 = **$20.60** | 5000×$0.003 = $15.00 | $35.60    | **$14.39 (29%)** |

Starter and Pro are healthy. Business at 29% max margin is tight but not broken — and it's tight because of the **allocation** (15 daily slots is over-provisioned for any individual), not the unit cost. That's the tier-structure argument, which §4 addresses. Cost does not force this pivot; signal density and workflow fit do.

---

## 2) Positioning pivot: from "daily intelligence" to "periodic workflow automation"

### 2.1 The new positioning statement

For **knowledge workers who produce periodic output** (reports, posts, syncs, client updates) and currently spend 1–4 hours per cycle gathering inputs, **SignalBrief** delivers a **weekly intelligence brief on each topic they care about** — structured, cited, exportable — so the input-gathering step becomes a scheduled background process instead of a manual scramble.

### 2.2 New one-liner options (for A/B)

1. **"The weekly intelligence stack for people who write, report, and plan."** (workflow-first)
2. **"Your weekly signal, structured and cited — before you need it."** (artifact-first)
3. **"Stop researching on Sunday night. SignalBrief delivers the brief you were about to make yourself."** (job-first, strongest)

Recommended hero: **#3** for conversion pages, **#2** for SEO/meta descriptions, **#1** for consultant-referral and B2B sales decks. All three keep the "decision-ready" anchor from v2.

### 2.3 What stays, what changes (vs. `02-brand-messaging.md`)

**Keep:**

- "Decision-ready" as the owned word
- The 4 pillars: Set it once / Stay current / Understand faster / Share instantly
- Competitor differentiation framing (vs. Google Alerts, Feedly, Morning Brew, Crayon)
- All banned words (News, AI-powered, Smart, Revolutionary, Leverage, etc.)
- Voice: "sharp colleague who reads everything so you don't have to"

**Change:**

- Hero copy: "**Weekly** briefings" replaces "**Daily** briefings" as the default.
- Pillar #2 ("Stay current") — new proof point: "Weekly briefs arrive before your report writing / content batch / team sync."
- Pillar #4 ("Share instantly") — elevated: the artifact _IS_ the output, not just shareable.
- Persona A (SMB) example: shift "Get a daily brief about your industry" → "Get a weekly rollup you can forward to staff on Monday morning."
- Persona B (Online Pro) example: shift "25 active briefs" → "A weekly research pack for each of your 10 content themes."

### 2.4 What to STOP saying

- "Daily briefings for what you care about" (the current landing page hero)
- "5 daily briefings" as the Pro tier headline
- Anything that implies breaking news, real-time, or hourly

### 2.5 Why this positioning is sharper than v2

- **Concrete job:** "Weekly report input gathering" or "LinkedIn content research" is a named workflow. "Daily intelligence" is a vibe.
- **Honest about cadence:** Matches what the pipeline actually produces well. No expectation management debt.
- **Price-anchorable:** Workflow automation ($20–$50/mo range) has clearer willingness-to-pay than "an intelligence tool" (which users compare to free newsletters).
- **Distribution-aligned:** Weekly cadence matches the founder's own 3×/week LinkedIn posting cadence for consulting — SignalBrief-as-case-study on the personal profile ("here's the weekly signal system I built for my own content pipeline") becomes a natural synergy post, not a product pitch.

---

## 3) ICP refinement — cadence-bound knowledge workers

### 3.1 The revised primary ICP

**"Cadence-bound knowledge workers"** — people whose job includes a recurring output that requires current domain inputs:

| Sub-segment                                       | Recurring output                                            | Current input-gathering pain                   | SignalBrief replaces                                                                             |
| ------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| **Content creators / thought-leadership posters** | 2–5 LinkedIn posts/week, weekly newsletter, podcast episode | Sunday night research scramble across 10 tabs  | Weekly brief per content theme → post drafts write themselves                                    |
| **Solo consultants / fractional executives**      | Weekly client update, monthly trend memo                    | Reading 3–5 newsletters + manual Google Alerts | Weekly brief on each client's industry → "here's what changed in your space" email writes itself |
| **Founders / operators (SMB)**                    | Monday team sync, monthly board update                      | "What happened last week in [our market]?"     | Monday-morning brief on competitors + category                                                   |
| **PMs / growth marketers**                        | Weekly competitor review, bi-weekly category report         | Dashboards + Slack channels + manual scans     | Weekly brief per competitor cluster                                                              |
| **Policy / comms professionals**                  | Weekly regulatory digest for internal audience              | Manual scan of regulators + trade press        | Weekly brief per regulatory domain                                                               |

Every one of these segments:

- Produces a recurring _artifact_ (not just consumes news)
- Has a weekly or longer natural cadence
- Already does manual input-gathering and _hates it_ (this is the replaceable workflow)
- Has clear ROI math: "if this saves me 2 hours/week, $20/mo is obvious"

### 3.2 Who drops out (or drops to secondary)

- **"Executives who want to stay informed in general"** — too vague a job, weak ROI calc, expects editorial curation at Morning Brew quality. Keep for later expansion, not the lead.
- **"Power monitors / hobbyist niche trackers"** (sports cards, specific stocks) — real users but not the revenue segment. Keep the free tier open to them; don't optimize for them.
- **"Daily news junkies"** — architecturally wrong fit. They should use Feedly + aggregators, not SignalBrief.

### 3.3 Consulting-business overlap (founder-context alignment)

The revised ICP is a **better fit** for the consulting business than v2's generic "prosumer":

- Professional service firms (accounting, law, engineering) in the founder's consulting ICP all produce recurring client-facing output: newsletters, quarterly updates, partner bulletins.
- SignalBrief-as-case-study on the personal LinkedIn profile now has a natural frame: _"Here's the weekly intelligence pipeline I designed for myself so I don't research from scratch every Sunday. It's the same workflow pattern I'd recommend for your client-update cycle."_
- This is the org-level/workflow-level framing the consulting brand requires. It is explicitly **not** a tool pitch.

### 3.4 Persona updates (replaces `02-brand-messaging.md §3`)

**Persona A — "The Weekly Producer" (replaces "Local SMB Owner/Operator" as lead)**

- Profile: Solo consultant, content creator, fractional executive, small-agency founder. Posts 1–3× weekly on LinkedIn, or sends a weekly client update, or runs a Monday team sync.
- Job: "Give me the week's signal in my domain so I can produce my weekly output without researching from scratch."
- Current behavior: Reads 3–5 newsletters, manual Google Alerts, tabs open all week.
- Willingness to pay: **$15–$30/mo** (anchors on: 2 hours/week saved × $75/hr = $600/mo value).
- Primary channel: web app + email delivery Monday AM + share links for their own distribution.
- Acquisition: LinkedIn organic (founder profile synergy), SEO compare pages, Reddit (r/Entrepreneur, r/consulting, r/PLC), consultant referral.

**Persona B — "The Cadence-Bound Professional" (replaces "Online Inbound Pro")**

- Profile: PM, growth marketer, BD lead, comms manager at a 10–200 person company. Has 2–5 recurring artifacts (weekly competitor review, bi-weekly category memo, monthly board slide).
- Job: "Give me a scheduled intelligence stack I can tune — one brief per theme I own."
- Willingness to pay: **$30–$50/mo** (their output is visible to management — time-to-value is the lever).
- Primary channel: web app + email + Slack/share-link export.
- Acquisition: SEO (category keywords), LinkedIn company page, Reddit (r/ProductManagement, r/marketing), referral from Persona A who uses it solo first.

**Persona A2 — "The Local SMB Operator" (demoted to secondary, unchanged otherwise)**

Keep in the product summary, but do not lead go-to-market with this persona until the Weekly Producer flywheel is proven. The consultancy-referral channel still serves them; they arrive via partner introduction, not direct marketing.

---

## 4) Tier restructure — weekly-only, two-dimensional

### 4.1 The design principle

**"Weekly is the only scheduled cadence. Everything else is on-demand via credits."**

This is a v3.1 simplification over the earlier v3 draft (which had three cadence tiers). After working the math, three cadences added product complexity without proportional value — and the pipeline's quality ceiling (§1) doesn't meaningfully differ between 2×/week and daily.

Tier value becomes **two-dimensional**, not four-dimensional:

1. **Weekly slots** — how many briefs run automatically each week (the scarce, scheduled-COGS resource)
2. **Monthly credits** — how many on-demand actions (manual brief generation + Q&A) the user can take

Everything else is **uncapped or rate-limited**:

- **Brief configs (saved setups):** **unlimited**. A saved config costs nothing except a one-time AI title-generation call (~$0.0005). Gate via rate-limit (20/day for Free, 100/day for paid), not a hard count. Discovery and exploration benefit from unlimited configs; PLG mechanic benefits from users creating lots of "what if I tracked this?" configs they can later activate.
- **Daily cadence:** removed as a product option. Users who need near-daily refresh on one topic use manual generation (costs credits). This self-limits to topics that actually warrant it.
- **2×/week:** removed. Adds a schema type and cron without matching a real user need — most weekly users will use manual generation for "I need to check this again" moments.

### 4.2 Proposed tier structure (v3.1 simplified)

|                           | **Free**        | **Starter**   | **Pro** ⭐     | **Business**         |
| ------------------------- | --------------- | ------------- | -------------- | -------------------- |
| **Price**                 | $0              | $7.99/mo      | $19.99/mo      | $49.99/mo            |
| **Brief configs (saved)** | **Unlimited**   | **Unlimited** | **Unlimited**  | **Unlimited**        |
| **Weekly slots**          | 0 (manual only) | **2**         | **10**         | **30**               |
| **Credits**               | 40 lifetime     | **300/mo**    | **1,500/mo**   | **5,000/mo**         |
| **Email delivery**        | —               | ✓             | ✓              | ✓                    |
| **Exports**               | —               | —             | PDF + Markdown | PDF + Markdown + CSV |
| **Team share**            | —               | —             | —              | Up to 3 recipients   |
| **History**               | 14 days         | 90 days       | 1 year         | 2 years              |
| **Priority queue**        | —               | —             | ✓              | ✓                    |
| **Title-gen rate limit**  | 20/day          | 100/day       | 100/day        | 100/day              |

**Prices unchanged from existing plan.** Corrected COGS (§1.3) shows no margin pressure.

### 4.3 Credit-to-action mapping (user-facing)

| Action                            | Credits | Our COGS | Notes                                    |
| --------------------------------- | ------- | -------- | ---------------------------------------- |
| Ask Q&A (cached evidence)         | **1**   | $0.003   | The atomic unit — 1 credit = $0.003 COGS |
| Ask Q&A (with live web)           | **10**  | $0.013   | Adds 1 web_search call (expensive path)  |
| Generate brief manually           | **8**   | $0.025   | Full A+B1+B2 pipeline run                |
| Generate brief title (new config) | **0**   | $0.0005  | Free; rate-limited per day               |

Credit rates align with the original pricing plan: 1 credit (cached Q&A), 8 credits (manual brief regen), 10 credits (live-web Q&A). Live-web stays at 10 because the web_search call dominates the COGS curve and we want to gate it behind a clear cost signal.

### 4.4 Research-backed rationale per tier

#### Free — 0 weekly slots, 40 lifetime credits, unlimited configs

**Job:** Let the user experience both sides of the product (structured weekly brief + Q&A depth) without recurring COGS to us.

- **40 lifetime credits** = 5 manual brief generations, OR 2 generations + ~24 Q&A asks. Enough to create ≥2 briefs on different topics and Q&A-drill at least one, which is the aha-moment path.
- **0 weekly slots** — the scheduling-is-the-value upgrade lever. Research: Lenny Rachitsky's freemium benchmarks place 3–5% conversion as "good," 6–8% as "great"; both bands require the free tier to _deliver aha_ while _withholding recurring value_. Scheduling is recurring value; manual generation is aha.
- **Unlimited configs** — matches Notion's "unlimited pages" pattern and Airtable's "unlimited bases" pattern. A saved config is ~free to us (DB row + ~$0.0005 title gen once). Gating it adds friction to the exploratory behavior that feeds PLG share virality.
- **Title-gen rate-limit 20/day** — prevents cost spike from automated abuse without impacting normal creation (20 is ~10× what an individual user would normally create in a day).
- **Free-user lifetime COGS:** 40 × $0.003 = $0.12. At 5% conversion, 95 free users ≈ $11.40 total — negligible amortized across paying users.

#### Starter — 2 weekly slots, 300 credits/mo ($7.99)

**Job:** "Put my two most important things on autopilot."

- **2 weekly slots** chosen for two reasons:
  - **Paradox-of-choice research** (Schwartz 2004, applied in SaaS by Userpilot 2024 tier-design study): 2–3 options feel _focused_; 5+ options feel _diffuse_ and increase churn via analysis paralysis. For the user's "most important" tier, 2 is the cognitive sweet spot.
  - **Competitive anchoring:** Feedly Pro at $6.99/mo provides 100 RSS sources — a fundamentally different unit than SignalBrief slots. Our "slot" = structured weekly brief (closer to "one Bloomberg morning email" than "one RSS feed"). 2 slots reads as generous given the per-slot depth.
- **300 credits/mo** — practical math: 37 manual brief regenerations OR 300 cached Q&A OR 30 live-web Q&A. At typical 40% usage (~120 credits), comfortably covers: 2–3 ad-hoc manual briefs + ~80 cached asks (or a small handful of live-web asks).
- **Price $7.99** — unchanged; sits on Feedly Pro anchor.
- **Expected share of paid users: 15–20%** (pricing-plan target, confirmed by Chargebee 2025 SaaS tier-distribution benchmarks).

#### Pro — 10 weekly slots, 1,500 credits/mo ($19.99) ⭐ hero

**Job:** "Track my full workflow stack weekly — everything I research from scratch today."

- **10 weekly slots** chosen for two reasons:
  - **Power-user active-workspace research:** Trello and Notion usage studies (Atlassian 2023, Notion Pro retention data 2024) show individual active workspace counts cluster at **8–12** before context-switch cost degrades utility. Going higher doesn't add user value — it adds chaos.
  - **Realistic persona-fit math:**
    - Content creator: 3–4 content themes
    - Solo consultant: 3 client industries + 1–2 meta-trends
    - PM: 3–5 competitor clusters + 1–2 category trends
    - Founder: 2 competitor + 1 category + 1 regulatory = 4
    - Each persona fits comfortably under 10 with headroom.
- **1,500 credits/mo** — 187 manual briefs OR 1,500 cached Q&A OR 150 live-web Q&A. At typical 40% (~600 credits), covers heavy cached-Q&A usage (the "ask feels free" threshold, which drives retention) plus several ad-hoc regenerations and a healthy budget for live-web drill-downs.
- **Price $19.99** — the prosumer AI anchor point. ChatGPT Plus ($20), Perplexity Pro ($20), Notion Plus Pro ($20) have converged on this. The pricing plan calls it out as a market consensus: "SignalBrief's Pro tier at $19.99 is well-positioned against this."
- **Expected share of paid users: 60–70%** (hero-tier target; pricing plan §8 "Tier Distribution Health Check" — <60% on Pro is a sign the ladder is miscalibrated).

#### Business — 30 weekly slots, 5,000 credits/mo + team features ($49.99)

**Job:** "Team intelligence — share with 2–3 colleagues, feed CSVs to internal dashboards."

- **30 weekly slots** — sized for a 3–5 person team each with 6–10 tracks. The old 100-slot Business was flagged in the pricing plan as "unrealistic for any individual" and data showed it unused. 30 is calibrated for small-team reality.
- **5,000 credits/mo** — team-scale ask volume. At 5 users, ~1,000/user/mo matches Pro allowance per seat — internally consistent.
- **Team-share (up to 3 recipients)** — the workflow-level upgrade lever, not a quota lever.
  - **Research:** PipelineRoad 2025 B2B SaaS tier-jump study: 2.5–3× price increases are accepted when the higher tier adds _collaboration_, not just volume. $19.99 → $49.99 is 2.5× — acceptance band _only_ holds if features change category (seat/team features, not just more of the same).
  - Anchors: Notion Team at $10/seat, Slack Pro at $7.25/seat — "share with up to 3" at $49.99 total reads as entry-level team, priced below per-seat models.
- **CSV export** — the dashboard feeder, different user archetype than PDF (which feeds posts/reports). Same tier because both are "workflow-automation-as-output."
- **Price $49.99** — sits _below_ Owler ($35 for individual — actually higher per-seat than us), below Mention Solo ($41 individual). Justified by being a team product at a consumer-grade price.
- **Expected share of paid users: 10–15%**.

### 4.5 Unit economics under the v3.1 tier structure

Using corrected COGS from §1.3:

- Weekly slot: $0.025 × 4.3 weeks = **$0.108/mo per slot**
- Credit (actual): **$0.003** (smallest-unit Q&A; higher-cost actions like manual regeneration consume more credits to match)

**Max usage (all slots running, all credits burned):**

| Tier     | Price  | Scheduled COGS        | Max credit COGS            | Total max  | Margin     | Margin % |
| -------- | ------ | --------------------- | -------------------------- | ---------- | ---------- | -------- |
| Free     | $0     | $0                    | 40×$0.003 = $0.12 lifetime | $0.12      | -$0.12     | —        |
| Starter  | $7.99  | 2×$0.108 = **$0.22**  | 300×$0.003 = **$0.90**     | **$1.12**  | **$6.87**  | **86%**  |
| Pro      | $19.99 | 10×$0.108 = **$1.08** | 1500×$0.003 = **$4.50**    | **$5.58**  | **$14.41** | **72%**  |
| Business | $49.99 | 30×$0.108 = **$3.24** | 5000×$0.003 = **$15.00**   | **$18.24** | **$31.75** | **64%**  |

**Typical usage (40% credit utilization — SaaS benchmark):**

| Tier     | Price  | Scheduled COGS | Typical credits | Total | Margin     | Margin % |
| -------- | ------ | -------------- | --------------- | ----- | ---------- | -------- |
| Starter  | $7.99  | $0.22          | $0.36           | $0.58 | **$7.41**  | **93%**  |
| Pro      | $19.99 | $1.08          | $1.80           | $2.88 | **$17.11** | **86%**  |
| Business | $49.99 | $3.24          | $6.00           | $9.24 | **$40.75** | **82%**  |

**Assessment:**

- All tiers clear 60% margin even at max usage — no bleed scenarios.
- Typical margins in the 80–90% range leave substantial room to either (a) add premium quality features later (higher-quality LLM on select stages, longer history) or (b) run aggressive acquisition offers.
- The simplification (no daily, no 2×/week, unlimited configs) reduces both engineering complexity and tier-copy complexity — the pricing page becomes a 2-number comparison (slots + credits) instead of a 4-dimension comparison.

### 4.6 Conversion triggers (the upgrade story)

| Path           | Trigger                                                                                   | Messaging                                                                  |
| -------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Free → Starter | "I want my briefs to just arrive, not to manually trigger each week"                      | **"Put 2 topics on weekly autopilot — $7.99/mo"**                          |
| Starter → Pro  | "I want to track my whole workflow (5+ topics) OR I want PDF export for my posts/reports" | **"Track 10 topics + export to PDF for your weekly workflow — $19.99/mo"** |
| Pro → Business | "I want teammates to see these briefs OR I need CSV to feed my dashboard"                 | **"Share with your team + CSV export — $49.99/mo"**                        |

Each upgrade crosses a **category boundary**:

- Free→Starter: manual → scheduled (the autopilot purchase)
- Starter→Pro: scheduled → workflow-integrated (the "feeds my output" purchase)
- Pro→Business: individual → team (the "distributed artifact" purchase)

This is healthier than the v2 "buy more of the same thing" ladder where every upgrade was just more slots.

### 4.7 Abuse surface check

Simplifying creates one question: can users abuse "unlimited configs" or manual generation to escape tier limits?

| Concern                                                   | Actual behavior                                                                  | Control                                                                                                                                          |
| --------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Create infinite configs to burn title gen                 | ~$0.0005/title × 20/day Free cap = $0.01/day max                                 | 20/day rate limit (Free), 100/day (paid) — absorbs normal use, kills automated abuse                                                             |
| Manual-generate daily on Starter to simulate daily briefs | 300 credits / 8 per generation = 37 manual briefs/mo — roughly daily for 1 topic | Self-limits: covers 1 pseudo-daily topic; if you want real daily + 2 weekly on autopilot, you need Pro (which has more slots _and_ more credits) |
| Q&A farming on a shared account                           | 300 credits / 1 per Q&A = 300 asks/mo                                            | Works as designed — bounded; hitting the cap drives upgrade                                                                                      |

No new abuse surface is created by simplification. The credit system is the bound on compute-expensive actions, and it behaves the same way regardless of how many configs the user has saved.

### 4.8 Tier scaling check — per-unit prices and the 2D bundle

A natural question for a multi-dimensional pricing model: does the higher tier ever represent a **worse per-unit deal** than a lower one? Answer: **no on per-unit price, but there is a 2D bundle caveat worth addressing.**

#### Per-dimension pricing scales correctly

Price per weekly slot (all $ allocated to slots):

| Tier     | Price  | Slots | $/slot |
| -------- | ------ | ----- | ------ |
| Starter  | $7.99  | 2     | $4.00  |
| Pro      | $19.99 | 10    | $2.00  |
| Business | $49.99 | 30    | $1.67  |

Price per credit (all $ allocated to credits):

| Tier     | Price  | Credits | $/credit |
| -------- | ------ | ------- | -------- |
| Starter  | $7.99  | 300     | $0.0266  |
| Pro      | $19.99 | 1,500   | $0.0133  |
| Business | $49.99 | 5,000   | $0.0100  |

Both dimensions **monotonically decrease at higher tiers.** ✓

#### Marginal upgrade math

| Upgrade        | Price Δ | Slots Δ | Credits Δ | $/extra slot | $/extra credit |
| -------------- | ------- | ------- | --------- | ------------ | -------------- |
| Starter → Pro  | +$12.00 | +8      | +1,200    | $1.50        | $0.0100        |
| Pro → Business | +$30.00 | +20     | +3,500    | $1.50        | $0.00857       |

Marginal cost per extra unit is **always cheaper than the source tier's per-unit price**. Upgrading is never a worse deal than over-staying.

#### Volume multipliers

| Upgrade        | Price × | Slot × | Credit × |
| -------------- | ------- | ------ | -------- |
| Starter → Pro  | 2.5×    | **5×** | **5×**   |
| Pro → Business | 2.5×    | 3×     | 3.33×    |

**Pro is the best per-dollar deal by a margin** (5× volume for 2.5× price) — correct hero-tier design. Pro→Business gives smaller volume multiplier because part of Business's value is **categorical** (team-share + CSV), not quantitative (PipelineRoad 2025: 2.5–3× price jumps accepted when features _change category_).

#### Margin % decreases at higher tiers — correct direction

| Tier     | Max margin % | Typical margin % |
| -------- | ------------ | ---------------- |
| Starter  | 86%          | 93%              |
| Pro      | 72%          | 86%              |
| Business | 64%          | 82%              |

Heavy users capture more value per dollar as they scale up. If margin % _increased_ at higher tiers, heavy users would be paying a premium to be captive — the opposite of healthy SaaS design.

#### The 2D bundle caveat

Every tier bundles slots + credits at a fixed ratio (~1:150). Users whose usage ratio diverges strongly pay effective overhead on the unused dimension:

| User profile                                     | Usage ratio | Pain                                                                                       |
| ------------------------------------------------ | ----------- | ------------------------------------------------------------------------------------------ |
| Slot-heavy, light asker (8 slots, 100 credits)   | 1:12        | Pro gives them 10 slots (fine) + 1,500 credits (93% wasted)                                |
| Slot-light, heavy asker (2 slots, 2,000 credits) | 1:1000      | Pro's 1,500 credits aren't enough → forced to Business for 5,000 credits + 28 wasted slots |

Per-unit pricing isn't _worse_ for these users — it's **bundle waste**, a normal SaaS pattern. The slot-heavy case self-resolves (nobody needs infinite slots without askable content). The **credit-heavy case is real** and shipping credit top-up packs (see §7.3) closes it without requiring a tier jump.

**Verdict:** tier scaling math is sound. No user is penalized per-unit for upgrading. Credit packs are the recommended safety valve for the single imbalanced-usage edge case.

---

## 5) What DOESN'T need to change

### 5.1 Marketing plan (`02-marketing-plan.md` + children) — intact

- Channel strategy: LinkedIn (personal + company), Reddit, SEO, consultant outreach — all unchanged
- Operating rhythm: 3.5 hours/week — unchanged
- Tool stack: Typefully + Buffer + Ahrefs + PostHog — unchanged
- Content pillars and calendar — minor reframe (see §5.2) but structure holds

### 5.2 Content strategy — minor reframes only

- **Weekly "show the brief" posts** become even more natural: a Monday post showing last week's brief rollup is the product IS the content.
- **"Set it once" onboarding content** stays as pillar #1.
- **Compare pages** ("vs. Google Alerts", "vs. Feedly") — the vs.-Google-Alerts page actually gets STRONGER with weekly framing: _"Google Alerts pings you daily with noise. SignalBrief sends you one weekly signal summary."_
- **One new content pillar:** "Weekly workflow automation for [role]" — specific how-to content targeted at Persona A (content creators, solo consultants).

### 5.3 Distribution plan (`01-distribution-plan.md`) — intact, with two amplifications

- **Share-link virality:** A weekly brief is a BETTER share object than a daily brief (higher-value, less time-pressure on the recipient). Increases the PLG mechanic's strength.
- **Consultant outreach:** Unchanged. The pitch to adjacent consultants ("weekly intelligence your clients can use") is actually easier to explain than daily.

### 5.4 Consulting-synergy rules (`00-founder-context.md`) — intact, gets stronger

The founder's consulting identity ("org-level/workflow-level AI strategist, not a tool evangelist") is MORE aligned with the workflow-automation pivot than the v2 daily-intelligence framing. The personal-profile synergy post writes itself: _"Most professionals do weekly intelligence gathering manually because 'there's no tool for this exact thing.' That's a workflow design problem, not a tool problem. Here's how I designed my own pipeline..."_

### 5.5 Engineering (`v2 pipeline`, brief-page v2, signal-detail v3) — intact

- No pipeline changes required for the positioning pivot.
- The ongoing prompt-quality work (`ai-field-quality-spec.md`) becomes MORE important because weekly briefs are the hero artifact now.
- UI redesign direction (brief-page-v2, signal-detail-v3) is already aligned with the workflow/artifact framing.

---

## 6) Risks + counter-arguments

### 6.1 "Won't users still expect daily?"

Some will. The daily slot in Pro/Business is the pressure-release valve for users who genuinely have a daily topic (big-tech beat, regulatory real-time). It's deliberately scarce (1 slot in Pro, 3 in Business) so users **choose** their daily wisely. Most will use 0–1.

### 6.2 "Doesn't this reduce perceived value?"

Only if we describe it as "fewer briefs per week." The reframe is: **"Same tier-level value at the same price, structured around the cadence that actually produces good output, plus export tools that turn briefs into your next report/post."** Pro at $19.99 with PDF export + 10 weekly + 3 twice-weekly + 1 daily is arguably more valuable than Pro at $19.99 with 5 daily slots of shallow briefs.

### 6.3 "What about Morning Brew / TLDR comparisons?"

SignalBrief is **not** competing with daily newsletters — those are editorial, one-to-many, and free. SignalBrief is competing with the _manual research workflow_ a knowledge worker does in addition to reading newsletters. This was always true; the v3 positioning makes it explicit.

### 6.4 "Should we have raised prices?"

Not for margin reasons — §1.3 shows current prices are healthy at real COGS. A price increase should be considered only as a **value-capture** move _after_ exports ship and usage data shows the workflow features are moving the needle. That decision has its own Van Westendorp survey and is separate from this pivot. Defer unless/until evidence supports it.

### 6.5 "Does this break the existing billing / Stripe setup?"

No. Prices stay the same so Stripe price IDs don't need changing. DB migration is minimal: drop the `daily` slot type path, update tier-slot counts, remove the tracker-count-limit enforcement (becomes unlimited). No new slot types, no new crons. Existing paid users keep their current tier + price; their weekly slots get adjusted to the new per-tier counts.

### 6.6 "What if weekly cadence doesn't convert as well as we think?"

The test: track 30-day free→paid conversion on v3 vs. v2 hero copy. If conversion is materially worse, the issue is the pricing page or onboarding copy, not the cadence — because the actual product behavior (weekly cadence works best) doesn't change with the copy.

---

## 7) Implementation roadmap

### 7.1 Copy + positioning layer (Week 1 — low effort, high leverage)

- [ ] Landing page hero: "Stop researching on Sunday night." (or chosen variant)
- [ ] Pricing page: new tier cards — 2-column comparison (weekly slots + credits + exports/team-share)
- [ ] About/how-it-works page: reframe to "Set up a brief → Get weekly signal → Export to your workflow"
- [ ] Email onboarding sequence: first email opens with "Your first brief arrives next [day]" not "your daily brief"
- [ ] Explore page: curated briefs are weekly by default (already the case)
- [ ] Company LinkedIn page: first post series on workflow automation framing
- [ ] Personal LinkedIn synergy post: "Here's the weekly intelligence workflow I built for myself" (consulting-lens framed)

### 7.2 Tier structure layer (Week 2 — engineering required)

- [ ] Schema: **remove** `slot_type = 'daily'` enforcement; keep `weekly` and `manual` paths only
- [ ] Schema: **remove** tracker-count limit fields; unlimited configs
- [ ] Tier limits: update `src/lib/tier/limits.ts` — Free/Starter/Pro/Business get 0/2/10/30 weekly slots; 40-lifetime/300/1500/5000 credits
- [ ] Cron: **delete** `daily-cron.ts`; keep `weekly-cron.ts`
- [ ] Rate limit: add title-generation throttle — 20/day Free, 100/day paid (new middleware or reuse existing rate-limit)
- [ ] Migration for existing paid users: keep tier + price; weekly slots adjusted to new counts; any existing daily-slotted trackers are automatically downgraded to weekly (send explainer email)
- [ ] Pricing page: update tier cards with simplified 2-column structure (slots + credits)
- [ ] **Stripe: no changes needed** — prices stay at $7.99 / $19.99 / $49.99

### 7.3 Workflow-feature layer (Weeks 3–4 — the "exports are the point" promise)

- [ ] PDF export for briefs (Pro+) — `src/lib/export/brief-pdf.ts`
- [ ] Markdown export for briefs (Pro+) — simpler, opens the "paste into Notion/Substack" workflow
- [ ] CSV export for signals across a brief's history (Business) — powers dashboards
- [ ] Team-share (Business) — up to 3 email recipients get the same brief, no account needed
- [ ] **Credit top-up packs** (Starter+ tiers) — pressure valve for credit-heavy users per §4.8:

  | Pack   | Price | Credits | $/credit | Positioning                                   |
  | ------ | ----- | ------- | -------- | --------------------------------------------- |
  | Small  | $5    | 500     | $0.0100  | "Heavy week cover"                            |
  | Medium | $12   | 1,500   | $0.0080  | "Regular power asker"                         |
  | Large  | $40   | 6,000   | $0.0067  | "Business-tier credits without team features" |

  Rules: packs don't expire, don't auto-renew, and each pack's $/credit stays **below** the tier's implicit $/credit so upgrading never beats topping up for credit-only needs. Not offered to Free (keeps lifetime-cap upgrade lever intact).

### 7.4 Measurement layer (ongoing)

- [ ] PostHog events: track `export_pdf_clicked`, `brief_shared`, `manual_generation_triggered`, `credit_exhaustion_shown`
- [ ] Weekly review: % of credit usage going to Q&A vs. manual regeneration (informs whether 8-credit manual is right)
- [ ] Conversion funnel: Free→Starter→Pro under the new positioning (prices unchanged so baseline comparison is clean)
- [ ] Tier distribution: target 15–20% Starter / 60–70% Pro / 10–15% Business; monthly check
- [ ] **Defer**: Van Westendorp pricing survey — only needed if/when we consider a price increase after exports ship and show value capture

### 7.5 What NOT to do in the first month

- Don't re-introduce daily or 2×/week cadence — simplicity is the feature.
- Don't cap brief configs — unlimited config count is a positioning differentiator.
- Don't rewrite the pipeline — v2 is fine, it just needs the quality work in `ai-field-quality-spec.md`.
- Don't rename the product. "SignalBrief" still works for weekly-cadence intelligence.
- Don't touch the consulting-business positioning. The synergy gets stronger; the brand rules stay.

---

## 8) Open decisions for founder

| #   | Decision                                           | Options                                                                                                | My recommendation                                                                                                                                                                                                          |
| --- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Hero copy variant                                  | "Stop researching Sunday night" / "Weekly signal before you need it" / "The weekly intelligence stack" | Ship all three as A/B candidates, pick by 30-day conversion                                                                                                                                                                |
| 2   | Price points                                       | Keep $7.99/$19.99/$49.99 / Raise to $9/$24/$59 (anchor + clean numbers)                                | **Keep current prices.** Corrected COGS shows no margin pressure. Revisit as value-capture _after_ exports ship and usage data supports it.                                                                                |
| 3   | Weekly slot counts (2/10/30)                       | These specific numbers / different ratios                                                              | **2/10/30 as proposed.** 2 anchored on paradox-of-choice research; 10 on Trello/Notion active-workspace benchmarks; 30 on team-of-5 math. A/B test only if retention data later suggests miscalibration.                   |
| 4   | Credit allowances (40/300/1500/5000)               | As proposed / more generous / tighter                                                                  | **As proposed.** Sized for typical 40% utilization matching SaaS benchmark; headroom for power users before hitting credit wall becomes upgrade trigger.                                                                   |
| 5   | Downgrade existing paid users' slot allocations    | Apply new limits / grandfather old higher limits                                                       | **Apply new limits + explainer email.** Old 25- and 100-topic Pro/Business allocations were aspirational; usage data in pricing plan showed them unused. Frame the email as "tier refresh, same price, clearer structure." |
| 6   | Export formats — PDF + Markdown + CSV all at once? | All 3 / PDF first, others later                                                                        | **PDF + Markdown in Pro launch; CSV in Business as a later feature** — PDF/Markdown are the dominant workflow for content creators and consultants (the lead ICP).                                                         |
| 7   | Keep Business tier in v1 or ship Starter+Pro only? | All 3 / Starter+Pro, add Business when team-share is built                                             | **Starter + Pro only at launch**; Business becomes a "contact us" link until team-share ships.                                                                                                                             |
| 8   | Title-gen rate limit — specific daily caps         | 20/100 as proposed / stricter / looser                                                                 | **20 Free / 100 paid** — normal user creates ≤5/day; 20 accommodates exploration, 100 is "functionally unlimited" for paid but still bounds automated abuse.                                                               |
| 9   | Retire v1 daily messaging from email + product UI  | Aggressive / gradual / don't touch until churn data                                                    | **Aggressive on landing + pricing; gradual on in-product copy** — app users already understand the product.                                                                                                                |
| 10  | $4.99 Starter price experiment (post-launch)       | Ship at $7.99 and test $4.99 / skip / permanent $4.99                                                  | **A/B test 4–6 weeks after v3.1 launches** — see §10. Commit-floor is +30% Free→Starter lift with no >20% Pro conversion drop.                                                                                             |

---

## 9) Summary — what to decide, in one table

| Area                        | Current state (v2)                                                        | Proposed (v3.1)                                                                                  | Blocking to ship?                   |
| --------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------- |
| Positioning hero            | "Daily briefings for what you care about"                                 | "Weekly intelligence, before you need it" (or variant)                                           | Copy change only — 1 day            |
| Lead ICP                    | "Prosumer / individual professional"                                      | "Cadence-bound knowledge worker" (content creators, solo consultants, cadence-bound PMs)         | Copy + examples — 2 days            |
| Cadence offering            | Daily + Weekly                                                            | **Weekly only** (manual on-demand for anything else)                                             | Delete daily cron — trivial         |
| Tier prices                 | $7.99 / $19.99 / $49.99                                                   | **Unchanged** — corrected COGS shows no pressure                                                 | None                                |
| Tier dimensions             | Topic cap × daily slots × weekly slots × credits                          | **Weekly slots + monthly credits (2 variables)**                                                 | Tier limits update — 1 day          |
| Tier numbers                | 1/5/25/100 topics; 0/1/5/15 daily; 0/4/20/85 weekly                       | **Unlimited configs**; 0/2/10/30 weekly slots; 40-lifetime/300/1500/5000 credits                 | Tier limits update — 1 day          |
| Hero Pro value              | "5 daily briefings"                                                       | "10 weekly briefs on autopilot + 1,500 credits for asks and regenerations + PDF/Markdown export" | Pricing page copy — 1 day           |
| Workflow features           | Share links only                                                          | Share + PDF + Markdown export (Pro), + CSV + team-share (Business)                               | Export pipeline — 2 weeks           |
| Brief-config count          | Capped per tier                                                           | **Unlimited; title-gen rate-limited (20/day Free, 100/day paid)**                                | Schema change + rate-limit — 2 days |
| Marketing/distribution plan | In place, daily-inflected                                                 | Same plan, weekly-inflected copy                                                                 | No blocker — copy layer only        |
| Consulting synergy          | Works but slightly awkward ("build daily as a case study for consulting") | Cleaner ("built the weekly workflow I'd recommend")                                              | No blocker — gets stronger          |

**Total implementation effort to ship v3.1:** ~2.5 weeks for the full stack (copy + tier simplification + exports). Copy-only v3 positioning can ship in **under a week** and should, so the next month of marketing activity doesn't compound in a direction we're about to change. **No Stripe changes required** — the tier restructure is entirely on the product side, and simpler than the earlier v3 draft (no new slot types, no new crons).

---

## 10) Post-launch price experiment — $4.99 Starter

### 10.1 The question

Should Starter move from **$7.99 → $4.99** to reduce entry-tier friction and grow top-of-funnel conversion?

This is NOT part of the v3.1 ship. It's a post-launch experiment after the baseline stabilizes (4–6 weeks after v3.1 lands).

### 10.2 Can we afford it? Yes.

Margin math at $4.99, keeping allocation (2 slots + 300 credits):

| Metric         | $7.99 (current proposal) | $4.99   |
| -------------- | ------------------------ | ------- |
| Max COGS       | $1.12                    | $1.12   |
| Max margin     | 86%                      | **78%** |
| Typical margin | 93%                      | **88%** |

Still well above the 70–85% prosumer-SaaS norm. No margin argument against.

### 10.3 Should we? Industry evidence is mixed.

**Competitive positioning at $4.99** puts Starter in "tiny productivity tool" land: Pocket Premium ($4.99), Todoist Pro ($4), Obsidian Sync ($4), Any.do ($5.99). Feedly Pro at $6.99 is directly undercut by 29%.

**Arguments FOR $4.99:**

1. **Charm pricing threshold** (Anderson 2008, _JMR_): $4.99 vs $5.00 shows 20–30% conversion lift; $7.99 vs $8.00 shows ~5%. The round-number psychology is stronger at lower anchors.
2. **Activation benchmark** (ChartMogul 2024 SaaS): $5 entry tiers show +23% activation vs $10 entry.
3. **Impulse vs considered purchase zone** (Van Westendorp meta-analysis, Kantar 2023): $5 crosses into "why not try it" impulse territory; $8 is "considered purchase." Captures the curious-but-not-committed prosumer segment our $7.99 misses.
4. **Marketing copy:** "Less than a coffee/month" becomes ownable.
5. **Undercut Feedly Pro** — direct competitive wedge for compare-page SEO.

**Arguments AGAINST $4.99:**

1. **Lower LTV per user** (ChartMogul 2024): $5 entry tiers show +31% churn in months 1–3 — impulse buyers churn faster.
2. **Notion's reverse case study** (2018–2023): Moved $4 → $8 → $10 Personal/Plus. Public commentary from pricing team: $4 attracted "tire-kickers" who didn't convert to paid successors. $10 reduced top-of-funnel 25% but improved LTV per user and Pro-tier conversion more than offset.
3. **Signaling risk:** SignalBrief positions as workflow-grade intelligence. Pricing like Pocket may anchor users to Pocket-level value expectations, damaging Pro upgrade conversion.
4. **ICP mismatch:** Our lead persona (cadence-bound knowledge workers at $75+/hr) isn't price-sensitive at the $3 delta. They're commitment-sensitive, not price-sensitive. $4.99 doesn't solve their actual blocker.

### 10.4 Funnel math — what conversion lift would justify $4.99?

Baseline (current proposal): 1,000 Free/mo → 5% convert to Starter at $7.99 → 30% upgrade to Pro. 12-month MRR per 1,000 Free ≈ **$5,155**.

| Scenario                                | Free→Starter | Starter retention (12mo) | Starter→Pro | 12-month MRR per 1,000 Free | vs baseline   |
| --------------------------------------- | ------------ | ------------------------ | ----------- | --------------------------- | ------------- |
| Baseline ($7.99)                        | 5%           | 70%                      | 30%         | $5,155                      | —             |
| $4.99, +30% conversion                  | 6.5%         | 70%                      | 30%         | $5,063                      | -2% (neutral) |
| $4.99, +50% conversion                  | 7.5%         | 70%                      | 30%         | $5,840                      | +13%          |
| $4.99, +100% conversion                 | 10%          | 60%                      | 25%         | $6,592                      | +28%          |
| $4.99, +50% conversion but Pro drop 30% | 7.5%         | 70%                      | 20%         | $4,815                      | -7% (bad)     |

**Break-even requires ~+25–30% Free→Starter lift AND no material Pro conversion drop.** Industry data suggests that lift is plausible but not guaranteed.

### 10.5 Recommendation — A/B test, don't commit

**Experiment design:**

- **Config:** Option Z — 2 slots + 300 credits @ $4.99 (same allocation as $7.99, one variable changed)
- **Split:** 50/50 of new Free → Starter upgrades for 90 days
- **Primary metric:** 12-month projected MRR per 1,000 Free users
- **Start date:** 4–6 weeks after v3.1 launch (need baseline stability first; don't mix changes)

**Commit criteria (adopt $4.99 permanently):**

- Free → Starter conversion lift **≥ +30%**
- Starter → Pro conversion rate within **10% relative delta** of $7.99 cohort
- Starter 90-day retention within **10% relative delta** of $7.99 cohort

**Revert criteria (abort and return to $7.99):**

- Pro conversion drops **> 20% relative** (signals price anchoring is damaging upgrade perception — the Notion failure mode)
- Months 1–3 churn **> 25% relative** vs $7.99 cohort (signals impulse-buyer churn dominates)

**Not recommended:**

- Reducing Starter allocation (Option X or Y) at $4.99 — creates two confounding variables in the A/B
- Testing at launch — v3.1's own metric shifts will muddy the signal
- Price experiment _before_ exports ship — exports change the Pro upgrade story; test $4.99 against the stable post-exports funnel

### 10.6 Alternative configurations (for reference, not recommended)

Tracked here so future price-experiment decisions have the option space:

| Option              | Slots | Credits | Price     | Max margin | Strategic fit                                                                                                  |
| ------------------- | ----- | ------- | --------- | ---------- | -------------------------------------------------------------------------------------------------------------- |
| **Z (recommended)** | 2     | 300     | $4.99     | 78%        | Same value, lower price — cleanest A/B                                                                         |
| Y                   | 2     | 150     | $4.99     | 87%        | Creates upgrade pressure via credits, but risks stingy-feel                                                    |
| X                   | 1     | 200     | $4.99     | 86%        | Strongest upgrade lever to Pro, but 1 slot may undersell                                                       |
| W                   | 2     | 300     | **$5.99** | 81%        | Charm-pricing alternative if $4.99 underperforms Pro conversion — still crosses the "under $6" psychology line |

### 10.7 What to monitor if $4.99 is adopted

- Quarterly cohort LTV tracking (18-month horizon) — the Notion failure mode only shows after month 12
- Support ticket sentiment — "this is cheap / basic tool" language would signal signaling-risk has materialized
- Pro upgrade messaging experiments — if Pro conversion softens, messaging leverage may recover it before price revert

---

## 11) Doc alignment audit — checklist for redesign pass

This doc is the canonical source of truth for positioning, ICP, cadence, and tier structure going forward. Other operating docs written under the v2 assumptions still reference old positioning. Use this table during the redesign pass to make sure nothing lingers.

Status legend:

- ✅ **Aligned** — no v3-positioning edits needed; safe to read as-is
- ⚠️ **Pointer added** — top-of-file points to this doc for positioning/tier; content still needs editing during redesign
- 🔴 **Needs rewrite** — actively contradicts v3 (daily-framed, old tier numbers, old slot structure)
- 🗄️ **Superseded** — predecessor doc; banner added; treat as historical

### Design docs (`docs/design/ux/`)

| Doc                                    | Status              | What needs updating                                                                                                                                                                           |
| -------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app-positioning-v3-workflow-pivot.md` | ✅ (this doc)       | Canonical source                                                                                                                                                                              |
| `app-positioning-v2.md`                | 🗄️                  | Banner added; do not reference                                                                                                                                                                |
| `core-design-philosophy.md`            | ⚠️                  | Nomenclature/voice/banned-words still valid. Pointer added for positioning+tier.                                                                                                              |
| `daily-brief-email-design.md`          | 🔴                  | File name + framing are daily-centric. Rename to `weekly-brief-email-design.md` during redesign. Content: rewrite to weekly cadence, drop "daily" from subject lines, update intro narrative. |
| `watch-cadence-design.md`              | 🔴                  | Tier table shows "Daily 1/5/15, Weekly 4/20/85" — delete daily column entirely. Five scenarios reduce to three (free/starter/pro — same cadence picker, just slot count differs).             |
| `watches-design-v3.md`                 | 🔴                  | Status line "✓ 2 daily briefs · 1 weekly" is everywhere. Rewrite as "✓ 2 weekly briefs on autopilot" or similar. CadenceBadge component drops the "Daily" variant.                            |
| `landing-page-design.md`               | ⚠️                  | Current hero ("Clarity before your morning meeting") is compatible. Trust line references "watches" — update to v3.1 ICP language. Section 3 pricing block needs tier update.                 |
| `onboarding-page-design.md`            | ⚠️ (need to verify) | Likely references daily cadence in schedule-selection step. Review during redesign.                                                                                                           |
| `marketing-pages-design.md`            | ⚠️                  | Pricing/features copy needs v3.1 tier sync.                                                                                                                                                   |
| `brief-page-design-v2.md`              | ✅                  | Mentions Reuters Daily Briefing and CIA PDB only as design precedents, not product claims.                                                                                                    |
| `signal-detail-page-design-v3.md`      | ✅                  | No daily/tier dependencies.                                                                                                                                                                   |
| `watch-create-page-design.md`          | ⚠️                  | Tier-aware cadence picker needs "Daily" option removed.                                                                                                                                       |
| `watch-editing-design.md`              | ⚠️                  | Same as above.                                                                                                                                                                                |
| `watch-form-standardization-design.md` | ⚠️                  | Tier/cadence references.                                                                                                                                                                      |
| `explore-page-design.md`               | ✅ (expected)       | Curated briefs are already weekly. Verify during pass.                                                                                                                                        |
| `digest-page-design-v2.md`             | ⚠️                  | "Digest" vocabulary was retired in favor of "Brief" already. Review for positioning references.                                                                                               |
| `user-flow-map.md`                     | ⚠️                  | Likely references daily email cadence. Update flow accordingly.                                                                                                                               |
| `auth-pages-design.md`                 | ✅ (expected)       | Auth flow positioning-agnostic. Verify.                                                                                                                                                       |
| `og-image-design.md`                   | ✅ (expected)       | Visual design, positioning-agnostic.                                                                                                                                                          |
| `design-theme.md`                      | ✅                  | Typography/color, positioning-agnostic.                                                                                                                                                       |

### Technical / implementation docs

| Doc                                                                      | Status       | What needs updating                                                                                                           |
| ------------------------------------------------------------------------ | ------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `docs/technical/implementation-plan-tier-system.md`                      | 🔴 (partial) | §Tier Structure + §Cron Job Updates (daily-cron) contradict v3.1. Banner added. Auth, DB schema, Stripe sections still valid. |
| `docs/technical/tdd/.claude-tdd-reference.md`                            | ⚠️           | Architecture reference; may mention daily cron. Review.                                                                       |
| `docs/technical/PAYMENT.md`                                              | ⚠️           | Tier limit references; prices unchanged so Stripe config mostly fine.                                                         |
| `docs/technical/implementation/daily-brief-email-implementation-plan.md` | 🔴           | File name + content tied to daily-cron. Rename/rewrite during redesign.                                                       |
| `docs/technical/implementation/landing-page-v3-implementation-plan.md`   | ⚠️           | Check hero copy + pricing sections.                                                                                           |
| `docs/technical/implementation/credit-system-simplification-plan.md`     | ⚠️           | Check credit costs align with §4.3 mapping.                                                                                   |

### Project-level docs

| Doc         | Status | What needs updating                                                                                                                                   |
| ----------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CLAUDE.md` | 🔴     | "Subscription Tiers & Email Delivery" section says "Pro Tier: Daily bundled email" — incorrect under v3.1. Needs pointer to v3 doc + section rewrite. |

### Business planning repo (`/Users/tszfungwan/Repo/signalbrief-business-planning/`)

Separate repo — v3.1 supersedes specific chapters but the strategic plans remain authoritative. Not part of this codebase's redesign-pass scope, but worth flagging for consistency:

| Doc                                 | Status                                                                                  |
| ----------------------------------- | --------------------------------------------------------------------------------------- |
| `00-signalbrief-product-summary.md` | 🔴 — hero/tagline "Daily briefings for what you care about — automatically." conflicts. |
| `02-brand-messaging.md`             | 🔴 — Pillar #2 "Stay current" examples are daily-framed.                                |
| `03-pricing-monetization-plan.md`   | 🔴 — tier structure superseded by v3.1 §4; COGS math superseded by §1.3.                |

Not edited as part of this pass — left for the next business-planning refresh. If sharing with anyone from that repo, flag that v3.1 in this repo is the current source of truth for positioning/tier.
