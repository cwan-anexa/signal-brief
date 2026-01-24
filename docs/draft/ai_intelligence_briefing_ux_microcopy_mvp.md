# Microcopy Library (MVP)

Copy is written to reduce anxiety, build trust, and drive action without sounding “AI gimmicky.”
Use these as defaults; adjust tone per brand.

---

## Global patterns
### Success toasts
- “Copied.”
- “Link created.”
- “Saved.”
- “Email delivery enabled.”

### Error toasts (short)
- “Something went wrong. Try again.”
- “You’ve hit today’s limit.”
- “Please complete the CAPTCHA.”

---

## 1) Landing / Home
### Hero
- **Headline:** “Your daily business intelligence brief — without the reading.”
- **Subhead:** “Tell us what to monitor. We’ll summarize what changed, why it matters, and where it came from.”

### CTAs
- “Try it now”
- “Sign in to save trackers”

### Persona selectors
- “I run a business (simple setup)”
- “I’m a pro (advanced setup)”

### Template tiles
- “Competitor Moves” — “Track launches, pricing, partnerships, hiring.”
- “Market Opportunities & Risks” — “Spot changes that affect your business.”
- “Account Signals” — “Monitor target accounts for buying signals.”

---

## 2) Try (Anonymous)
### Prompt label + placeholder
- **Label:** “What do you want to monitor?”
- **Placeholder:** “Example: Track competitors in Vancouver dental clinics — new promotions, reviews, and staffing changes.”

### Example chips (per template)
**Competitor Moves**
- “Track {competitor} pricing and product launches.”
- “Monitor {industry} competitors for partnerships and hiring.”

**Market Opportunities & Risks**
- “Watch for new regulations affecting {industry} in {region}.”
- “Track local grants, permits, and cost changes for {business type}.”

**Account Signals**
- “Watch these 10 target accounts for funding, hiring spikes, and leadership changes.”

### CAPTCHA helper
- “Quick check to prevent abuse.”

### Generate button
- “Generate brief”

### Loading
- “Generating your brief…”
- “Finding the most relevant sources…”
- “Summarizing what changed…”

### Limit messaging
- “You’ve reached today’s free try limit. Sign in to save trackers and get more runs.”

---

## 3) Login / SSO
### Title
- “Sign in to continue”
### Supporting copy
- “Save trackers, get email briefs, and unlock Ask.”
### Buttons
- “Continue with Google”
- “Continue with Facebook”
### If coming from anon
- “We’ll save your tracker after you sign in.”

---

## 4) Brief Feed
### Header
- “Today’s briefs”
### Tracker status pills
- “Updated today”
- “No meaningful updates”
- “Running…”
- “Failed — retry”

### No updates explanation
- “No meaningful changes since the last run. We’ll keep watching.”

### Empty state
- **Title:** “Add your first tracker”
- **Body:** “Start with a template and get your first brief in minutes.”
- **CTA:** “Create tracker”

---

## 5) Create Tracker — Mode Select
- “How do you want to set this up?”
- “Simple setup (recommended for business owners)”
- “Advanced setup (recommended for pros)”

---

## 6) Guided SMB Setup
### Step labels
1) “Tell us about your business”
2) “What should we prioritize?”
3) “Competitors (optional)”
4) “Delivery”
5) “Review”

### Field labels
- “Business type”
- “Location”
- “What matters most”

### Priority checkboxes (example copy)
- “More customers”
- “Reputation & reviews”
- “Pricing and promotions”
- “Hiring & staffing”
- “Suppliers & costs”
- “Local regulations”

### Delivery
- “Send me a brief by email” (toggle)
- “Daily” / “Weekly”
- Helper: “Weekly is great if you want fewer notifications.”

### Submit
- “Create tracker & generate first brief”

---

## 7) Power Pro Setup
### Labels
- “Describe what you want to monitor”
- “Advanced options” (collapsed)
### Advanced fields
- “Region”
- “Include keywords” (placeholder: “pricing, partnership, acquisition”)
- “Exclude keywords” (placeholder: “sports, entertainment”)
- “Cadence”

### Submit
- “Create tracker & generate first brief”

---

## 8) Digest Detail (Brief)
### Header
- “Generated on {date} at {time}”
- “Summarized from {N} sources”
- Email pill:
  - “Email: On” / “Email: Off”
  - Action: “Manage” / “Enable”

### StoryCard components
- “Why it matters”
- “Suggested next step”
- Sources label:
  - “Sources ({N})”
  - “View sources”

### No updates state
- “No meaningful changes since the last run.”
- “You can still view sources we checked.” (optional)

---

## 9) Share Modal
### Title
- “Share this brief” / “Share this story”
### Tabs/buttons
- “Short”
- “Bullets”
- “Markdown”
### Buttons
- “Copy”
- “Create snapshot link”
### Link helper
- “Snapshot links don’t change. They expire in {N} days.”
### Revoke
- “Revoke link”
- Confirm: “Revoke this link? Anyone with it will lose access.”
- Buttons: “Revoke” / “Cancel”

---

## 10) Story Detail + Ask
### Ask section (logged-in)
- **Title:** “Ask about this update”
- **Placeholder:** “What does this mean for my business?”
- Suggested chips:
  - “What changed, exactly?”
  - “What should I do next?”
  - “Any risks to watch?”
  - “How does this compare to competitors?”
- Button: “Ask”

### Ask loading
- “Thinking…”
- “Checking the sources…”

### Ask quota exceeded
- “You’ve reached today’s Ask limit.”
- “Upgrade for more, or try again tomorrow.”

### Ask disabled (circuit breaker)
- “Ask is temporarily unavailable while we manage capacity. Please try again later.”

### Ask section (anonymous teaser)
- **Title:** “Ask follow-up questions (sign in required)”
- **Body:** “Get quick answers grounded in the sources — without starting from scratch.”
- **Example Q:** “What does this mean for pricing?”
- **Example A:** “It suggests {summary}. Recommended: {next step}. Sources: {publishers}.”
- CTA: “Sign in to Ask”

---

## 11) Public Share Page
- “Unlisted snapshot”
- “Generated on {date}”
- CTA: “Create your own tracker”
- If expired:
  - “This link has expired.”
  - “Ask the sender for a new link.”
- If revoked:
  - “This link is no longer available.”

---

## 12) Rate limit / abuse / validation messages
### CAPTCHA
- “Please complete the CAPTCHA to continue.”
### Rate limit
- “Too many requests. Try again in a moment.”
### Daily limit
- “You’ve reached today’s limit.”
- “Sign in for higher limits and saved trackers.”
### Required field
- “Please enter a short description to continue.”
