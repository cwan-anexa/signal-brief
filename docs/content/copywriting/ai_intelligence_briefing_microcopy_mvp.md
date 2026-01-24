# Microcopy Library: AI Intelligence Briefing (MVP)

**Date:** January 23, 2026
**Purpose:** UI copy guidelines for consistent, trust-building communication

---

## Document Overview

Copy is written to reduce anxiety, build trust, and drive action without sounding "AI gimmicky." Use these as defaults; adjust tone per brand guidelines.

### Related Documents
- [UX Design](../../design/ux/ai_intelligence_briefing_ux_design_mvp.md) - User experience specifications
- [Wireframe Checklist](../../design/ux/ai_intelligence_briefing_wireframe_checklist_mvp.md) - Component specs
- [PRD](../../technical/pdd/ai_intelligence_briefing_prd_mvp.md) - Product requirements

---

## Voice & Tone Guidelines

### Voice Attributes
- **Clear** - No jargon, no buzzwords
- **Confident** - Direct statements, not hedging
- **Helpful** - Focus on user benefit
- **Professional** - Business appropriate

### Tone by Context

| Context | Tone | Example |
|---------|------|---------|
| Success | Brief, positive | "Copied." |
| Error | Direct, actionable | "Something went wrong. Try again." |
| Empty state | Encouraging, guiding | "Add your first tracker" |
| Limit reached | Honest, solution-oriented | "You've reached today's limit. Sign in for more." |
| Loading | Reassuring | "Generating your brief..." |

### Words to Avoid
- "Smart" / "Intelligent" / "AI-powered" (overused)
- "Magic" / "Automagically" (gimmicky)
- "Just" (minimizes user effort)
- "Simple" / "Easy" (subjective)
- "Revolutionary" / "Game-changing" (hyperbole)

---

## Global Patterns

### Success Toasts
Keep them minimal - 1-2 words.

| Action | Message |
|--------|---------|
| Copy to clipboard | "Copied." |
| Link created | "Link created." |
| Settings saved | "Saved." |
| Tracker created | "Tracker created." |
| Email enabled | "Email delivery enabled." |
| Email disabled | "Email delivery disabled." |

### Error Toasts
Be honest, be helpful.

| Error Type | Message |
|------------|---------|
| Generic server error | "Something went wrong. Try again." |
| Rate limit | "Too many requests. Try again in a moment." |
| Daily limit | "You've reached today's limit." |
| Validation | "Please check the highlighted fields." |
| Network | "Connection lost. Check your internet." |
| CAPTCHA | "Please complete the CAPTCHA." |

### Confirmation Dialogs

**Delete Tracker**
- Title: "Delete this tracker?"
- Body: "This cannot be undone. Past briefs will be removed."
- Primary: "Delete"
- Secondary: "Cancel"

**Revoke Share Link**
- Title: "Revoke this link?"
- Body: "Anyone with it will lose access."
- Primary: "Revoke"
- Secondary: "Cancel"

**Pause Tracker**
- Title: "Pause this tracker?"
- Body: "You won't receive updates until you resume."
- Primary: "Pause"
- Secondary: "Cancel"

---

## Page-by-Page Copy

### 1. Landing Page

#### Hero Section
```
Headline:
"Your daily business intelligence brief — without the reading."

Subhead:
"Tell us what to monitor. We'll summarize what changed, why it matters, and where it came from."
```

#### CTAs
```
Primary: "Try it now"
Secondary: "Sign in to save trackers"
```

#### Persona Selectors
```
Card 1:
Title: "I run a business"
Subtitle: "Simple setup"

Card 2:
Title: "I'm a pro"
Subtitle: "Advanced setup"
```

#### Template Tiles
```
Competitor Moves:
"Track launches, pricing, partnerships, hiring."

Market Opportunities & Risks:
"Spot changes that affect your business."

Account Signals:
"Monitor target accounts for buying signals."
```

---

### 2. Anonymous Try

#### Form
```
Label: "What do you want to monitor?"

Placeholder: "Example: Track competitors in Vancouver dental clinics — new promotions, reviews, and staffing changes."
```

#### Example Chips by Template

**Competitor Moves:**
- "Track {competitor} pricing and product launches."
- "Monitor {industry} competitors for partnerships and hiring."

**Market Opportunities & Risks:**
- "Watch for new regulations affecting {industry} in {region}."
- "Track local grants, permits, and cost changes for {business type}."

**Account Signals:**
- "Watch these target accounts for funding, hiring spikes, and leadership changes."

#### CAPTCHA
```
Helper: "Quick check to prevent abuse."
```

#### Generate Button
```
Default: "Generate brief"
Loading: "Generating..."
```

#### Loading States (Rotate)
```
1. "Generating your brief..."
2. "Finding the most relevant sources..."
3. "Summarizing what changed..."
```

#### Limit Reached
```
Title: "You've reached today's free try limit."
Body: "Sign in to save trackers and get more runs."
CTA: "Sign in"
```

---

### 3. Login Page

#### Header
```
Title: "Sign in to continue"
Subhead: "Save trackers, get email briefs, and unlock Ask."
```

#### SSO Buttons
```
Google: "Continue with Google"
Facebook: "Continue with Facebook"
```

#### From Anonymous Try
```
Note: "We'll save your tracker after you sign in."
```

#### Error States
```
OAuth failed: "Sign in failed. Try again."
```

---

### 4. Brief Feed

#### Header
```
Title: "Today's briefs"
Subtitle: [Date, e.g., "January 23, 2026"]
```

#### Tracker Card Status

| Status | Display |
|--------|---------|
| Updated | "Updated today" |
| No updates | "No meaningful updates" |
| Running | "Generating..." |
| Failed | "Failed — retry" |

#### Micro-metrics
```
Format: "X updates · Y sources · ~Z min"
Example: "4 updates · 12 sources · ~3 min"
```

#### No Updates Explanation
```
"No meaningful changes since the last run. We'll keep watching."
```

#### Empty State
```
Title: "Add your first tracker"
Body: "Start with a template and get your first brief in minutes."
CTA: "Create tracker"
```

#### Email Banner
```
"Enable email delivery for daily briefs →"
```

---

### 5. Create Tracker - Mode Select

```
Title: "How do you want to set this up?"

Simple Setup:
Title: "Simple setup"
Subtitle: "Recommended for business owners"
Description: "We'll ask a few questions to create your tracker."

Advanced Setup:
Title: "Advanced setup"
Subtitle: "Recommended for pros"
Description: "Describe what you want to monitor in your own words."
```

---

### 6. Guided SMB Setup

#### Step Labels
```
Step 1: "Tell us about your business"
Step 2: "What should we prioritize?"
Step 3: "Competitors (optional)"
Step 4: "Delivery"
Step 5: "Review"
```

#### Field Labels
```
Business type: "Business type"
Location: "Location"
Priorities: "What matters most"
```

#### Priority Checkboxes
```
□ More customers
□ Reputation & reviews
□ Pricing and promotions
□ Hiring & staffing
□ Suppliers & costs
□ Local regulations
```

#### Competitors
```
Label: "Competitors (optional)"
Helper: "Up to 3 competitors to watch."
Placeholder: "Company name or website"
```

#### Delivery
```
Toggle: "Send me a brief by email"

Frequency:
○ Daily (recommended)
○ Weekly

Helper: "Weekly is great if you want fewer notifications."
```

#### Review
```
Title: "Review your tracker"

CTA: "Create tracker & generate first brief"
```

---

### 7. Power Pro Setup

```
Title: "Describe what you want to monitor"

Placeholder: "Example: Track competitors in Vancouver dental clinics — new promotions, reviews, and staffing changes."

Advanced toggle: "Advanced options"
```

#### Advanced Fields
```
Region: "Region"
Include: "Include keywords" (placeholder: "pricing, partnership, acquisition")
Exclude: "Exclude keywords" (placeholder: "sports, entertainment")
Cadence: "Cadence" (Daily / Weekly)
```

#### Submit
```
CTA: "Create tracker & generate first brief"
```

---

### 8. Digest Detail

#### Header
```
Timestamp: "Generated on [date] at [time]"
Example: "Generated on Jan 23, 2026 at 6:00 AM"

Sources: "Summarized from X sources"
Example: "Summarized from 12 sources"
```

#### Email Status
```
Enabled: "Email: On" [Manage]
Disabled: "Email: Off" [Enable]
```

#### StoryCard
```
Why it matters label: "Why it matters"
Sources label: "Sources (X)"
Expand sources: "View sources"
Detail link: "View details →"
```

#### No Updates
```
Title: "No meaningful changes"
Body: "No meaningful changes since the last run."
Optional: "You can still view sources we checked."
```

---

### 9. Share Modal

#### Header
```
Digest: "Share this brief"
Story: "Share this story"
```

#### Format Tabs
```
"Short" | "Bullets" | "Markdown"
```

#### Buttons
```
Copy: "Copy"
Copy success: "Copied!"
Create link: "Create snapshot link"
Copy link: "Copy link"
```

#### Link Created
```
Helper: "Snapshot links don't change. They expire in 30 days."
Expiry: "Expires: [date]"
```

#### Revoke
```
Link: "Revoke link"
Confirm title: "Revoke this link?"
Confirm body: "Anyone with it will lose access."
Confirm primary: "Revoke"
Confirm secondary: "Cancel"
```

---

### 10. Story Detail

#### Why It Matters
```
Label: "Why it matters"
```

#### Suggested Next Step
```
Label: "Suggested next step"
```

#### Sources
```
Label: "Sources"
```

#### Ask Section (Logged-in)
```
Title: "Ask about this update"
Placeholder: "What does this mean for my business?"

Suggested chips:
- "What changed, exactly?"
- "What should I do next?"
- "Any risks to watch?"
- "How does this compare to competitors?"

Button: "Ask"
```

#### Ask Loading
```
1. "Thinking..."
2. "Checking the sources..."
```

#### Ask Quota Exceeded
```
Title: "You've reached today's Ask limit."
Body: "Upgrade for more, or try again tomorrow."
```

#### Ask Disabled (Circuit Breaker)
```
"Ask is temporarily unavailable while we manage capacity. Please try again later."
```

#### Ask Section (Anonymous Teaser)
```
Title: "Ask follow-up questions"
Subtitle: "(sign in required)"

Body: "Get quick answers grounded in the sources — without starting from scratch."

Example Q: "What does this mean for pricing?"
Example A: "Based on the sources, the new pricing is 15% lower than the market average. Recommended: Review your pricing strategy. Sources: TechCrunch, Business Insider."

CTA: "Sign in to Ask"
```

---

### 11. Public Share Page

```
Label: "Shared Brief"
Note: "This is an unlisted snapshot link."
Timestamp: "Generated on [date]"

CTA: "Create your own tracker →"
```

#### Expired
```
Title: "This link has expired."
Body: "Ask the sender for a new link."
CTA: "Or create your own tracker →"
```

#### Revoked
```
Title: "This link is no longer available."
Body: "The owner has revoked access."
CTA: "Create your own tracker →"
```

---

### 12. Settings

#### Email Tab
```
Title: "Email delivery"

Cadence label: "Default delivery frequency"
Options: "Daily" | "Weekly"

Time label: "Send time" (optional)
```

#### Usage Tab
```
Title: "Usage & limits"

Briefs: "Brief generations today"
Format: "X of Y used"

Ask: "Ask questions today"
Format: "X of Y used"
```

#### Account Tab
```
Title: "Account"

Connected: "Connected accounts"
Email label: "Email"

Logout: "Log out"
```

---

## Validation Messages

### Required Field
```
Generic: "This field is required."
Specific: "Please enter [field name]."
```

### Field-Specific

| Field | Validation | Message |
|-------|------------|---------|
| Tracker description | Min 10 chars | "Please describe what you want to monitor (at least 10 characters)." |
| Tracker description | Max 500 chars | "Description must be under 500 characters." |
| Business type | Required | "Please select your business type." |
| Location | Required | "Please enter your location." |
| Email | Invalid format | "Please enter a valid email address." |

---

## Tooltips & Help Text

### Tracker Templates
```
Competitor Moves: "Monitor your competitors for product launches, pricing changes, partnerships, and hiring activity."

Market Opportunities & Risks: "Watch for regulatory changes, supplier updates, and market shifts that could affect your business."

Account Signals: "Track target companies for funding announcements, leadership changes, and expansion signals."
```

### Delivery Options
```
Daily: "Receive a brief every morning with the latest updates."
Weekly: "Receive a summary once a week — great for lower-volume topics."
```

### Share Links
```
"Share links are unlisted — only people with the link can view. They expire after 30 days and can be revoked anytime."
```

---

## Error Message Guidelines

### Structure
1. **What happened** (brief)
2. **What to do** (actionable)

### Examples

**Good:**
- "Generation failed. Try again."
- "You've reached today's limit. Sign in for more."

**Avoid:**
- "Error: API_TIMEOUT_EXCEPTION" (too technical)
- "Oops! Something went wrong!" (too casual)
- "We're sorry, but we were unable to process your request at this time." (too wordy)

---

## Accessibility Copy

### Button Labels (Screen Readers)
```
Icon-only share: "Share this brief"
Icon-only close: "Close"
Icon-only menu: "Open menu"
```

### Loading Announcements
```
"Loading briefs..."
"Generating your brief..."
"Saving changes..."
```

### Status Announcements
```
"Brief generated successfully."
"Copied to clipboard."
"Settings saved."
```
