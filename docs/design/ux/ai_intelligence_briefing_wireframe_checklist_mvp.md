# Wireframe Screen Checklist: AI Intelligence Briefing (MVP)

**Date:** January 23, 2026
**Purpose:** Component and states checklist per screen for wireframe creation and implementation

---

## Document Overview

This is a comprehensive component/states checklist for each screen. Use it to create wireframes and ensure MVP completeness.

### Related Documents
- [UX Design](./ai_intelligence_briefing_ux_design_mvp.md) - Full UX specifications
- [Microcopy Guide](../../content/copywriting/ai_intelligence_briefing_microcopy_mvp.md) - UI text
- [PRD](../../technical/pdd/ai_intelligence_briefing_prd_mvp.md) - Requirements

---

## 1. Landing / Home (Public)

**URL:** `/`
**Primary Objective:** Route user into "Try", "Guided SMB", or "Power Pro" as fast as possible.

### Components

| Component | Required | Notes |
|-----------|----------|-------|
| Header with logo | Yes | Links to landing |
| "Try it now" CTA (primary) | Yes | Routes to `/try` |
| "Sign in" CTA (secondary) | Yes | Routes to `/login` |
| Hero headline | Yes | See microcopy |
| Value proposition subhead | Yes | 1-2 sentences |
| Persona selector cards | Yes | "I run a business" / "I'm a pro" |
| Template tiles (3) | Yes | Competitor Moves, Market Risks, Account Signals |
| Sample StoryCard preview | Yes | Static mock |
| "Ask" preview | Optional | Static screenshot/GIF |
| Footer (privacy, terms) | Yes | Minimal |

### States

| State | Trigger | Display |
|-------|---------|---------|
| Default | Page load | All components visible |
| Mobile | < 640px | Tiles stack, sticky CTA |
| Template hover | Mouse over tile | Subtle highlight |

### Responsive Notes
- **Desktop:** 3-column template tiles, side-by-side persona cards
- **Tablet:** 2-column tiles, stacked personas
- **Mobile:** Single column, bottom sticky CTA

### Accessibility
- `<h1>` for hero headline
- Template tiles keyboard navigable
- All CTAs have focus states

---

## 2. Try (Anonymous) - Template + Prompt

**URL:** `/try`
**Primary Objective:** Get to a real brief with one input field.

### Components

| Component | Required | Notes |
|-----------|----------|-------|
| Back to landing link | Yes | Top left |
| Template selector | Yes | Preselected if clicked from landing |
| Prompt input (multiline) | Yes | Single textarea |
| Example chips | Yes | Template-specific, clickable |
| CAPTCHA widget | Yes | Cloudflare Turnstile |
| "Generate brief" CTA | Yes | Primary button |
| Trust note | Yes | "Sources included" |
| Loading overlay | Yes | During generation |

### States

| State | Trigger | Display |
|-------|---------|---------|
| Empty | Initial | Prompt blank, example chips visible |
| Prompt entered | User types | Enable generate button |
| CAPTCHA challenge | Click generate | Show CAPTCHA widget |
| Loading | CAPTCHA passed | Spinner + progress text |
| Error: CAPTCHA failed | Invalid CAPTCHA | Error message + retry |
| Error: Rate limit | Quota exceeded | Limit message + sign-in CTA |
| Error: Generation failed | API error | Retry button |
| Success | Generation complete | Navigate to digest detail |

### Loading Copy Rotation
1. "Generating your brief..."
2. "Finding the most relevant sources..."
3. "Summarizing what changed..."

### Responsive Notes
- **Mobile:** Full-width input, bottom-sticky generate button

### Accessibility
- Label associated with textarea
- CAPTCHA accessible alternative available
- Error messages announced to screen readers

---

## 3. Login / SSO

**URL:** `/login`
**Primary Objective:** Minimal friction conversion.

### Components

| Component | Required | Notes |
|-----------|----------|-------|
| Title | Yes | "Sign in to continue" |
| Supporting copy | Yes | Benefits of signing in |
| Google SSO button | Yes | "Continue with Google" |
| Facebook SSO button | Yes | "Continue with Facebook" |
| Anon save note | Conditional | Only if coming from anon try |

### States

| State | Trigger | Display |
|-------|---------|---------|
| Default | Page load | SSO buttons visible |
| From anon try | Query param | Show "save tracker" note |
| OAuth loading | Click SSO | Button loading state |
| OAuth error | Provider error | Error message + retry |

### Responsive Notes
- **Mobile:** Full-width buttons, centered layout

### Accessibility
- Buttons have descriptive labels
- Loading state announced

---

## 4. App Shell (Logged-in)

**Primary Objective:** Provide consistent navigation and context.

### Components

| Component | Required | Notes |
|-----------|----------|-------|
| Top navigation | Yes | Briefs / Trackers / Settings |
| User menu | Yes | Account + logout |
| Global toast system | Yes | Success/error notifications |
| Email banner | Optional | Dismissible "Enable email" prompt |

### States

| State | Trigger | Display |
|-------|---------|---------|
| Default | Logged in | Full navigation |
| Email not enabled | First visit | Show banner |
| Banner dismissed | User closes | Hide until next session |

### Responsive Notes
- **Mobile:** Bottom tab navigation replaces top nav

### Accessibility
- Navigation landmark (`<nav>`)
- Current page indicated with `aria-current`

---

## 5. Brief Feed (App Home)

**URL:** `/feed`
**Primary Objective:** Daily scan hub.

### Components

| Component | Required | Notes |
|-----------|----------|-------|
| Page header | Yes | "Today's Briefs" + date |
| Tracker cards list | Yes | Shows all user trackers |
| "Add tracker" CTA | Yes | Secondary prominence |
| Email banner | Optional | If not enabled |

### Tracker Card Components

| Component | Required | Notes |
|-----------|----------|-------|
| Tracker title | Yes | With template icon |
| Status badge | Yes | Updated/No updates/Running/Failed |
| Micro-metrics | Optional | "X updates, Y sources, ~Z min" |
| "View brief" CTA | Yes | Opens digest detail |

### States

| State | Trigger | Display |
|-------|---------|---------|
| Default | Has trackers | List of tracker cards |
| Empty | No trackers | Empty state + create CTA |
| Running | Job in progress | Skeleton loader on card |
| Failed | Generation error | Error badge + retry |
| No updates | No meaningful changes | "No updates" message |
| Loading | Page load | Skeleton cards |

### Empty State Components
- Illustration or icon
- "Add your first tracker" title
- "Start with a template..." body
- "Create tracker" CTA
- Template suggestion tiles

### Responsive Notes
- **Mobile:** Cards stack vertically
- **Tablet+:** Cards can be 2-column grid

### Accessibility
- Tracker list as `<ul>` with `<li>` items
- Status badges have accessible labels

---

## 6. Tracker List / Manage

**URL:** `/tracker`
**Primary Objective:** Manage without overwhelm.

### Components

| Component | Required | Notes |
|-----------|----------|-------|
| Page header | Yes | "Your Trackers" |
| "Create tracker" CTA | Yes | Primary |
| Tracker list | Yes | Rows or cards |

### Tracker Row Components

| Component | Required | Notes |
|-----------|----------|-------|
| Title | Yes | Tracker name |
| Template badge | Yes | Type indicator |
| Cadence | Yes | Daily/Weekly |
| Email status | Yes | On/Off pill |
| Last run | Yes | Timestamp |
| Actions menu | Yes | Edit, Pause, Delete |

### States

| State | Trigger | Display |
|-------|---------|---------|
| Default | Has trackers | List view |
| Empty | No trackers | Redirect to create |
| Pause confirm | Click pause | Confirmation modal |
| Delete confirm | Click delete | Confirmation modal |

### Modal: Pause Confirmation
- "Pause this tracker?"
- "You won't receive updates until you resume."
- [Cancel] [Pause]

### Modal: Delete Confirmation
- "Delete this tracker?"
- "This cannot be undone. Past briefs will be removed."
- [Cancel] [Delete]

### Accessibility
- Actions accessible via keyboard
- Confirmation modals trap focus

---

## 7. Create Tracker - Mode Select

**URL:** `/tracker/new`
**Primary Objective:** Choose the right setup path.

### Components

| Component | Required | Notes |
|-----------|----------|-------|
| Back link | Yes | Returns to previous |
| Title | Yes | "How do you want to set this up?" |
| Simple setup card | Yes | Routes to guided |
| Advanced setup card | Yes | Routes to power |

### Card Content

**Simple Setup**
- Title: "Simple setup"
- Subtitle: "Recommended for business owners"
- Description: "We'll ask a few questions to create your tracker."

**Advanced Setup**
- Title: "Advanced setup"
- Subtitle: "Recommended for pros"
- Description: "Describe what you want to monitor in your own words."

### Accessibility
- Cards are keyboard navigable
- Cards act as links/buttons

---

## 8. Create Tracker - Guided SMB

**URL:** `/tracker/new?mode=guided`
**Primary Objective:** Done-for-me setup ending with first brief + email enabled.

### Step 1: Business Basics

| Component | Required | Notes |
|-----------|----------|-------|
| Progress indicator | Yes | "Step 1 of 5" |
| Business type dropdown | Yes | Predefined options |
| Location input | Yes | City/region text |
| Next button | Yes | Validates before advancing |

### Step 2: Priorities

| Component | Required | Notes |
|-----------|----------|-------|
| Progress indicator | Yes | "Step 2 of 5" |
| Checkbox list | Yes | Priority options |
| Back/Next buttons | Yes | Navigation |

**Checkbox Options:**
- More customers
- Reputation & reviews
- Pricing and promotions
- Hiring & staffing
- Suppliers & costs
- Local regulations

### Step 3: Competitors

| Component | Required | Notes |
|-----------|----------|-------|
| Progress indicator | Yes | "Step 3 of 5" |
| Competitor inputs (3) | Yes | Optional fields |
| Back/Next buttons | Yes | Navigation |

### Step 4: Delivery

| Component | Required | Notes |
|-----------|----------|-------|
| Progress indicator | Yes | "Step 4 of 5" |
| Email toggle | Yes | Default on |
| Frequency radios | Yes | Daily (default) / Weekly |
| Helper text | Yes | Weekly recommendation |
| Back/Next buttons | Yes | Navigation |

### Step 5: Review

| Component | Required | Notes |
|-----------|----------|-------|
| Progress indicator | Yes | "Step 5 of 5" |
| Summary card | Yes | All selections |
| Edit title link | Yes | Inline edit |
| Back/Create buttons | Yes | Create triggers generation |

### States

| State | Trigger | Display |
|-------|---------|---------|
| Validation error | Missing required | Inline error messages |
| Generating | Create clicked | Loading overlay |
| Success | Generation done | Navigate to digest |
| Generation error | API failure | Error + retry |

### Accessibility
- Form fields have labels
- Required fields marked
- Errors associated with fields

---

## 9. Create Tracker - Power Pro

**URL:** `/tracker/new?mode=power`
**Primary Objective:** Fast creation with optional refiners.

### Components

| Component | Required | Notes |
|-----------|----------|-------|
| Back link | Yes | Returns to mode select |
| Title | Yes | "Describe what you want to monitor" |
| Prompt textarea | Yes | Multiline, required |
| Advanced options toggle | Yes | Collapsed by default |
| Create button | Yes | Triggers generation |

### Advanced Options (Collapsed)

| Component | Required | Notes |
|-----------|----------|-------|
| Region dropdown | Yes | Location filter |
| Include keywords | Yes | Comma-separated |
| Exclude keywords | Yes | Comma-separated |
| Cadence radios | Yes | Daily/Weekly |

### States

| State | Trigger | Display |
|-------|---------|---------|
| Advanced collapsed | Default | Toggle shows "Advanced options" |
| Advanced expanded | Click toggle | Show all options |
| Validation error | Prompt empty | Inline error |
| Generating | Create clicked | Loading overlay |
| Success | Generation done | Navigate to digest |

### Accessibility
- Textarea has label
- Toggle is keyboard accessible
- Error messages announced

---

## 10. Digest Detail (Brief)

**URL:** `/digest/[id]`
**Primary Objective:** Scan + share quickly.

### Components

| Component | Required | Notes |
|-----------|----------|-------|
| Back link | Yes | "← Back to Briefs" |
| Tracker title | Yes | Header |
| Generated timestamp | Yes | Date + time |
| Sources count | Yes | "Summarized from X sources" |
| Email status pill | Yes | On/Off with manage link |
| Share button | Yes | Opens share modal |
| StoryCards list | Yes | Main content |

### StoryCard Components

| Component | Required | Notes |
|-----------|----------|-------|
| Headline | Yes | Link to story detail |
| Bullets (3) | Yes | Key points |
| Why it matters | Yes | 1-2 lines |
| Sources count | Yes | Expandable |
| "View details" link | Yes | Opens story detail |

### States

| State | Trigger | Display |
|-------|---------|---------|
| Default | Digest ready | Full content |
| Loading | Initial load | Skeleton StoryCards |
| No updates | No stories | "No meaningful changes" message |
| Failed | Generation failed | Error + retry guidance |
| Sources expanded | Click sources | Show source links |

### Responsive Notes
- **Mobile:** Full-width cards, sticky share button

### Accessibility
- StoryCards as `<article>` elements
- Expandable sources keyboard accessible

---

## 11. Share Modal

**Primary Objective:** Share in under 10 seconds.

### Components

| Component | Required | Notes |
|-----------|----------|-------|
| Modal header | Yes | "Share this brief/story" + close |
| Format tabs | Yes | Short / Bullets / Markdown |
| Preview area | Yes | Shows selected format |
| Copy button | Yes | With success feedback |
| Create link section | Yes | Logged-in only |
| Link display | Conditional | After creation |
| Revoke button | Conditional | After creation |

### States

| State | Trigger | Display |
|-------|---------|---------|
| Default | Modal open | Short format selected |
| Format changed | Tab click | Update preview |
| Copied | Copy clicked | "Copied!" toast |
| Creating link | Create clicked | Loading state |
| Link created | Creation complete | Show link + copy |
| Link copied | Copy link clicked | "Copied!" toast |
| Revoke confirm | Revoke clicked | Confirmation prompt |
| Link revoked | Confirm revoke | Remove link, show create again |
| Error | API failure | Error message |

### Revoke Confirmation
- "Revoke this link?"
- "Anyone with it will lose access."
- [Cancel] [Revoke]

### Accessibility
- Modal traps focus
- Close on Escape
- Tab through all interactive elements

---

## 12. Story Detail

**URL:** `/story/[id]`
**Primary Objective:** Depth + Ask conversion.

### Components

| Component | Required | Notes |
|-----------|----------|-------|
| Back link | Yes | "← Back to Brief" |
| Headline | Yes | Story title |
| Share button | Yes | Opens share modal |
| Expanded bullets | Yes | 3-5 detailed points |
| Why it matters | Yes | Full paragraph |
| Suggested next step | Yes | Actionable advice |
| Sources list | Yes | Publisher + link |
| Ask section | Yes | Logged-in vs teaser |

### Ask Section (Logged-in)

| Component | Required | Notes |
|-----------|----------|-------|
| Section title | Yes | "Ask about this update" |
| Input field | Yes | Placeholder question |
| Suggested chips | Yes | 3-4 questions |
| Ask button | Yes | Submits question |
| Response area | Yes | Shows answer |

### Ask Section (Anonymous)

| Component | Required | Notes |
|-----------|----------|-------|
| Teaser title | Yes | "Ask follow-up questions" |
| Sign-in required note | Yes | Explains benefit |
| Example Q&A | Yes | Static sample |
| Sign-in CTA | Yes | Routes to login |

### States

| State | Trigger | Display |
|-------|---------|---------|
| Default (logged-in) | Page load | Ask input ready |
| Default (anonymous) | Page load | Teaser panel |
| Ask loading | Submit clicked | Spinner in response |
| Ask complete | Response ready | Show answer |
| Ask error | API failure | Error message |
| Ask quota exceeded | Hit limit | Quota message |
| Ask disabled | Circuit breaker | Temporarily unavailable |

### Accessibility
- Sources as list
- Ask input has label
- Response announced when ready

---

## 13. Settings

**URL:** `/settings`
**Primary Objective:** Delivery + limits clarity.

### Tab: Email Delivery

| Component | Required | Notes |
|-----------|----------|-------|
| Default cadence | Yes | Daily/Weekly toggle |
| Send time | Optional | Time picker |
| Save button | Yes | Persists changes |

### Tab: Usage

| Component | Required | Notes |
|-----------|----------|-------|
| Briefs today | Yes | Used / remaining |
| Ask today | Yes | Used / remaining |
| Progress bars | Yes | Visual indicator |

### Tab: Account

| Component | Required | Notes |
|-----------|----------|-------|
| Connected providers | Yes | Google/Facebook badges |
| Email address | Yes | Display only |
| Logout button | Yes | Ends session |

### States

| State | Trigger | Display |
|-------|---------|---------|
| Default | Tab selected | Show tab content |
| Saving | Save clicked | Loading state |
| Saved | Save complete | Success toast |
| Error | Save failed | Error toast |

---

## 14. Public Share Page

**URL:** `/share/[token]`
**Primary Objective:** View snapshot without auth; convert new users.

### Components

| Component | Required | Notes |
|-----------|----------|-------|
| Minimal header | Yes | Logo only |
| "Shared Brief" label | Yes | Context |
| Generated timestamp | Yes | When created |
| Unlisted note | Yes | Privacy indicator |
| StoryCards | Yes | Same as digest |
| Conversion CTA | Yes | "Create your own tracker" |

### States

| State | Trigger | Display |
|-------|---------|---------|
| Default | Valid link | Full content |
| Loading | Initial | Skeleton |
| Expired | Past expiry | Expired message |
| Revoked | Creator revoked | Not available message |
| Not found | Invalid token | 404 message |
| Rate limited | Too many views | Slow down message |

### Expired/Revoked Display
- Clear icon/illustration
- Explanation text
- "Ask sender for new link" suggestion
- "Create your own" CTA

### Accessibility
- Same requirements as logged-in views
- CTA keyboard accessible

---

## Component Library Summary

### Buttons
- Primary: Filled, brand color
- Secondary: Outlined
- Ghost: Text only
- Icon: Icon only with tooltip

### Inputs
- Text input
- Textarea (multiline)
- Dropdown select
- Checkbox
- Radio group
- Toggle switch

### Feedback
- Toast notification
- Inline error
- Success state
- Loading spinner
- Skeleton loader

### Layout
- Card
- Modal (dialog)
- Bottom sheet (mobile)
- Divider
- Badge/pill

### Navigation
- Top nav bar
- Bottom tabs (mobile)
- Breadcrumb/back link
- Tab group
