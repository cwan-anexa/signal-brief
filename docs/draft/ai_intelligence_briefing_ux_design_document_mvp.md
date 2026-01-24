# UX Design Document — AI Intelligence Briefing for Businesses (MVP)

## 1) UX goals
### Primary UX objective
Get a new user to an “aha” moment in **under 2 minutes**:
- “This brief is about *my* business priorities”
- “It saved me time”
- “I trust it because sources are visible”
- “I can share it instantly”

### UX principles
1) **Two front doors, one product**
   - *Guided Setup* for local SMBs (low tech literacy, email-first)
   - *Power Setup* for online pros (fast, flexible)
2) **Show value before asking for commitment**
   - Anonymous try produces a real brief (with strict limits + CAPTCHA)
3) **Default to the workflow users already use**
   - Email delivery is a first-class success path (esp. SMB)
4) **Trust by design**
   - Sources always visible; clear “Generated on …” timestamp
5) **Progressive disclosure**
   - Start simple; reveal power controls (filters, modes, Ask) only when needed
6) **Sharing is the “team feature” for MVP**
   - Copy blocks + snapshot links replace workspace invites

---

## 2) Information architecture (pages in the app)

### Public / pre-login pages
1) **Landing / Home**
2) **Try (Anonymous)**
3) **Login / SSO**
4) **Public Share Page** (`/share/:share_id`)

### Logged-in app pages
5) **App Home (Brief Feed)**
6) **Tracker List / Manage Trackers**
7) **Create Tracker (Wizard)**
   - Guided SMB path
   - Power Pro path
8) **Digest Detail (Brief for a Tracker + Run Date)**
9) **Story Detail (Single StoryCard + sources + Ask)**
10) **Settings**
    - Email delivery
    - Limits/usage (simple)
    - Account

---

## 3) Core navigation model
### Logged-in navigation (minimal, business-friendly)
- **Briefs** (default landing)
- **Trackers**
- **Settings**

Keep navigation shallow. Most users should live in “Briefs” and only occasionally touch “Trackers.”

---

## 4) Page-by-page UX design

## 4.1 Landing / Home (Public)
**Objective:** Explain the product in business terms and route users into the right “front door.”

**Primary CTAs**
- **Try it now** (anonymous)
- **Sign in** (SSO)

**Key content blocks (friction-minimizing)**
- “What you get” in 3 bullets:
  - What changed
  - Why it matters
  - Sources you can trust
- **Template tiles** (Competitor Moves / Market Opportunities & Risks / Account Signals)
- **Two persona selectors** (prominent):
  - “I run a business (simple setup)”
  - “I’m a pro (advanced setup)”

**Perceived value accelerators**
- Show a **sample StoryCard** on the page
- Show “Share” preview: copy block + snapshot link
- Show “Ask” as a feature preview (static, no interaction yet)

---

## 4.2 Try (Anonymous)
**Objective:** Deliver immediate value while controlling cost/abuse.

**Flow**
1) Pick a template
2) Enter a short description
3) CAPTCHA
4) Generate brief → land in a simplified **Digest Detail** experience

**Constraints**
- 1 tracker only, ephemeral
- “Save this tracker” prompts sign-in
- “Ask” is visible but locked with teaser

**Perceived value accelerators**
- Show **Generated on** timestamp
- Show sources clearly
- Show share options immediately

**Friction reducers**
- Pre-filled example prompts per template (one-click)
- One-field input (“Describe what you want to monitor…”)
- Don’t ask for region/cadence until after the first brief

---

## 4.3 Login / SSO
**Objective:** Convert after value is shown; minimize drop-off.

**Design**
- Two buttons: **Continue with Google**, **Continue with Facebook**
- Copy: “Sign in to save trackers + get daily email briefs + unlock Ask.”

**Friction reducers**
- Preserve anon tracker draft and offer “Save after login.”

---

## 4.4 App Home — Brief Feed (Logged-in)
**Objective:** Deliver daily utility in the most scannable format.

**Default view**
- List of Trackers with latest brief status:
  - “Updated today” or “No meaningful updates”
- Clicking a tracker opens the latest digest

**Perceived value accelerators**
- Emphasize “delta” language: “What changed since yesterday”
- Highlight quick-scan: “3 updates · 6 sources · 2 min read”

**Friction reducers**
- One-click “Enable email delivery” prompt
- Tracker creation CTA is present but not dominant

---

## 4.5 Tracker List / Manage Trackers
**Objective:** Simple management without overwhelming.

**Contents**
- List of trackers with template type, cadence, email enabled, last run timestamp
- Actions: edit, pause, delete (and optional “generate now” as gated)

**Friction reducers**
- Basic vs advanced toggles for settings
- Template labels as primary organization

---

## 4.6 Create Tracker (Wizard) — two modes

### A) Guided SMB Setup
**Objective:** Make setup feel “done-for-me.”

**Steps (3–5)**
1) Business type + location
2) Choose priorities (checkboxes)
3) Optional competitors (up to 3)
4) Email cadence (daily/weekly) default on
5) Generate first brief

### B) Power Pro Setup
**Objective:** Fast and flexible.

**Steps**
1) One freeform prompt (primary)
2) Optional refiners (collapsed by default): include/exclude keywords, region, cadence, mode (gated later)

---

## 4.7 Digest Detail (Brief)
**Objective:** Provide a complete daily briefing that is easy to scan and easy to share.

**Structure**
- Header: tracker name, run date/time, Share, Email status
- StoryCard list: headline, 3 bullets, why it matters (short), sources count, open detail

**Perceived value accelerators**
- “Summarized from X sources” prominently
- “What changed” label when available

---

## 4.8 Story Detail (Single StoryCard)
**Objective:** Provide depth and conversion to “Ask” for logged-in users.

**Contents**
- Expanded bullets (still short)
- Why it matters
- Suggested next step
- Sources list
- Share options

**Ask behavior**
- Logged-in: Ask input + thread
- Anonymous: teaser panel (scripted Q&A + image/GIF), sign-in CTA

---

## 4.9 Settings
**Objective:** Make delivery and limits understandable; reduce support needs.

**Sections**
- Email delivery defaults
- Usage & limits (simple: today used / remaining)
- Account (logout, connected providers)

---

## 4.10 Public Share Page (`/share/:share_id`)
**Objective:** Let content travel through teams without user accounts.

**Shows**
- Snapshot + generated timestamp
- StoryCards or single StoryCard
- Sources
- Optional conversion CTA

**Privacy**
- No user/company identity
- “Unlisted link” note

---

## 5) How pages connect (key user journeys)

### Journey A: Local SMB via consultancy (guided, email-first)
Landing → Guided Setup → First brief → Email enabled → Daily/weekly reading → Share copy block.

### Journey B: Online inbound pro (power + share + ask)
Landing → Try (anon) → Brief view → Sign in → Save tracker → Share snapshot link → Ask on story.

---

## 6) UX tactics to minimize friction and maximize perceived value fast
- Templates + one-field input to get to first brief fast
- Sources + timestamps for trust
- Progressive disclosure for power features
- Email-first habit loop
- Sharing everywhere as the MVP “team feature”

---

## 7) MVP UX acceptance criteria (experience-level)
- Anonymous user reaches digest view in **≤ 2 minutes**
- Digest clearly communicates consolidation + trust (sources + timestamp)
- Logged-in tracker creation in **≤ 90 seconds**
- Email enablement is **one step**
- Sharing in **≤ 10 seconds** (copy block or snapshot link)
- Ask is teaser-only for anon; usable instantly for logged-in
