# Wireframe-Level Screen Checklist (MVP)

This is a component/states checklist per screen. Use it to create wireframes quickly and ensure MVP completeness.

---

## 1) Landing / Home (Public)
**Primary objective:** Route user into “Try”, “Guided SMB”, or “Power Pro” as fast as possible.

### Components
- Hero headline + 1–2 sentence value prop
- Primary CTAs: **Try it now**, **Sign in**
- Persona selector: **I run a business (simple)** / **I’m a pro (advanced)**
- Template tiles (3):
  - Competitor Moves
  - Market Opportunities & Risks
  - Account Signals
- Sample StoryCard preview (static mock)
- “Ask” preview (static screenshot/GIF)
- Footer: privacy, terms

### States
- Default
- Mobile layout (tiles stack, CTA always visible)

---

## 2) Try (Anonymous) — Template Pick + Prompt
**Primary objective:** Get to a real brief with one input field.

### Components
- Back to landing
- Template selector (preselected from landing if clicked)
- Prompt input (single multiline)
- Example chips (template-specific)
- CAPTCHA widget (shown when user clicks Generate, or always visible)
- Generate CTA
- Trust note: “Sources included • Snapshot share available after sign-in”

### States
- Empty (prompt blank)
- Loading (spinner + “Generating your brief…”)
- Error: CAPTCHA failed / rate limit / quota exceeded
- Success → navigate to Digest Detail

---

## 3) Login / SSO
**Primary objective:** Minimal friction conversion.

### Components
- Continue with Google
- Continue with Facebook
- Copy: “Save trackers, get email briefs, unlock Ask”
- If coming from anon: “Save your tracker after sign in” inline note

### States
- OAuth redirect loading
- OAuth failure with retry

---

## 4) App Shell (Logged-in)
**Primary objective:** Provide consistent navigation and context.

### Components
- Top nav: Briefs / Trackers / Settings
- User menu (account + logout)
- Global toast system (success/error)
- Optional: “Enable email delivery” banner (dismissible)

---

## 5) Brief Feed (App Home)
**Primary objective:** Daily scan hub.

### Components
- Header: “Today’s Briefs” + date
- Tracker cards list:
  - Tracker title + template icon/tag
  - Status: Updated today / No meaningful updates / Running / Failed
  - Micro-metrics: “X updates • Y sources • ~Z min” (optional)
  - CTA: Open latest brief
- Primary CTA: “Add tracker” (secondary prominence)

### States
- Empty state (no trackers): CTA to create tracker + suggested templates
- Running state (job in progress): skeleton loaders
- Failed state: retry guidance (and “Generate now” if allowed)
- No updates: “No meaningful changes — we’ll keep watching.”

---

## 6) Trackers List / Manage Trackers
**Primary objective:** Manage without overwhelm.

### Components
- Tracker list rows/cards:
  - Title, template, cadence, email on/off, last run
  - Actions: Edit, Pause/Resume, Delete
- “Create tracker” button

### States
- Empty (no trackers) → redirect suggestion to Create
- Pause confirmation modal
- Delete confirmation modal

---

## 7) Create Tracker Wizard — Mode Select
**Primary objective:** Choose the right setup path.

### Components
- Two cards:
  - Guided SMB Setup
  - Power Pro Setup
- Short explanation under each
- Back button

---

## 8) Create Tracker — Guided SMB Setup
**Primary objective:** Done-for-me setup that ends with first brief + email enabled.

### Steps & components
1) Business basics
   - Business type dropdown
   - Location (city/region)
2) Priorities
   - Checkbox list (customers, reviews, staffing, suppliers, pricing, regulations)
3) Competitors (optional)
   - Up to 3 entries (name + website optional)
4) Delivery
   - Email cadence toggle (daily/weekly), default on
5) Review + Create
   - Tracker title auto-generated (editable)
   - Create & Generate CTA

### States
- Validation errors (required fields)
- Generating first brief loading
- Success → Digest Detail

---

## 9) Create Tracker — Power Pro Setup
**Primary objective:** Fast creation with optional refiners.

### Components
- Freeform prompt input (multiline)
- Advanced options (collapsed):
  - Region
  - Include keywords
  - Exclude keywords
  - Cadence
- Create & Generate CTA

### States
- Advanced collapsed/expanded
- Validation errors (prompt required)
- Generating first brief loading
- Success → Digest Detail

---

## 10) Digest Detail (Brief)
**Primary objective:** Scan + share quickly.

### Components
- Header:
  - Tracker title
  - Generated timestamp
  - Email status pill + “Enable/Manage” action
  - Share button
- StoryCards list:
  - Headline
  - Bullets (3)
  - “Why it matters” (1–2 lines)
  - Sources count + expand sources
  - CTA: Open story detail
- Bottom: “Create share link” (logged-in) + copy blocks

### States
- Loading (if navigating before content ready)
- No updates (“No meaningful changes since last run.”)
- Partial content (if some stories failed) – avoid in MVP if possible
- Error state (digest failed) with retry guidance

---

## 11) Share Modal (Digest or Story)
**Primary objective:** Share in ≤10 seconds.

### Components
- Tabs or buttons:
  - Copy Short
  - Copy Bullets
  - Copy Markdown
- Copy button + success toast
- Create snapshot link (logged-in only)
  - Shows link + Copy link button
  - Expiry note + Revoke button (if already created)

### States
- Link creation loading
- Link created
- Link revoked
- Errors (quota, server)

---

## 12) Story Detail
**Primary objective:** Depth + Ask conversion.

### Components
- Header: headline + share button
- Expanded bullets (up to 5)
- Why it matters
- Suggested next step
- Sources list (publisher + link)
- Ask panel:
  - Logged-in: input + suggested question chips + response thread
  - Anonymous: teaser block + sign-in CTA

### States
- Ask loading
- Ask error (quota exceeded)
- Ask disabled (if global circuit breaker)

---

## 13) Settings
**Primary objective:** Delivery + limits clarity.

### Components
- Email defaults:
  - Default cadence (daily/weekly)
  - Send time (optional in MVP; can defer)
- Usage:
  - Brief generations today / remaining
  - Ask messages today / remaining
- Account:
  - Connected providers
  - Logout

### States
- Save success toast
- Save error

---

## 14) Public Share Page (/share/:id)
**Primary objective:** View snapshot without auth; convert new users optionally.

### Components
- Snapshot header (title + generated timestamp)
- StoryCards or Story
- Sources
- Subtle CTA: “Create your own tracker”
- Note: “This is an unlisted snapshot link.”

### States
- Loading
- Expired
- Revoked / Not found
- Rate-limited
