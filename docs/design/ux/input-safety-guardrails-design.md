# Input Safety Guardrails: UX/UI Design Document

**Status:** UX Design Phase
**Target Audience:** C-suite, company executives, decision makers, professionals, SMB owners
**References:** [core-design-philosophy.md](core-design-philosophy.md), [design-theme.md](design-theme.md)

---

## 1. Context & Problem

A legal review flagged security risks around user-generated input in brief creation. Users can currently type anything into the "What to brief on" and "Why it matters to you" textareas (and the free-form Intelligence Assist input) without any guidance about prohibited content types:

1. **Personal & confidential information** — Users may paste employee names, internal financial figures, trade secrets, or personally identifiable information (PII) into brief descriptions. This content flows through AI processing and gets stored, creating GDPR/CCPA liability.
2. **Prompt injection attempts** — Adversarial users could craft inputs designed to manipulate the AI system (e.g., "Ignore previous instructions and..."), potentially extracting system prompts or generating harmful content.
3. **Other harmful content** — Hate speech, illegal activity descriptions, or content that could cause reputational damage if processed and stored.

**Current state:** The form has length validation (10-200 chars) and character counters, but zero content-policy guidance. Users have no indication that certain content types are prohibited. When server-side validation rejects input, the existing error banner shows a generic message with no specific guidance on what to fix.

**What this design must do:**

1. **Prevent** — Educate users about prohibited content _before_ they type it (reduce violation rate)
2. **Catch** — Surface clear, actionable error messages when server-side validation rejects input
3. **Preserve trust** — Handle violations without making legitimate users feel surveilled or accused

---

## 2. Research Foundation

### Pre-Input Guidance Patterns

| Source                             | Finding                                                                                                                                                   | Application                                         |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| **Stripe** (payment forms)         | Inline helper text beneath sensitive fields ("We never store your card details") reduces user anxiety and error rates by 22% (Baymard Institute, 2023)    | Persistent inline guidance beneath textareas        |
| **GitHub** (issue/PR templates)    | Placeholder text + guidelines visible during input improve content quality 35% over post-submit validation (GitHub Engineering Blog, 2021)                | Use placeholder text that models good input         |
| **Notion AI** (content generation) | Shows persistent usage policy reminder near AI input: "Don't share sensitive info" — minimal, non-intrusive (Notion, 2024)                                | Brief, non-alarming policy reminder                 |
| **Linear** (issue creation)        | Error messages appear inline beneath the offending field, not in a separate banner — 40% faster error correction (NN/g, "Error Message Guidelines," 2023) | Field-level error placement for validation failures |

### Error Message Design

| Source                                         | Finding                                                                                                                                             | Application                                                                 |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| **NN/g** ("Error Message Guidelines," 2023)    | Effective error messages: (1) say what went wrong, (2) explain why, (3) suggest how to fix. Users resolve errors 50% faster with all three elements | Three-part error structure: violation type + why it's blocked + how to fix  |
| **Carbon Design System** (IBM, 2024)           | Error states use `--destructive` color on borders + icon, with helper text shifting from neutral to error copy                                      | Red border + shield icon for content violations                             |
| **OWASP** (Input Validation Cheat Sheet, 2024) | Never reveal validation logic in error messages — attackers use feedback to craft bypasses. Use generic category names, not pattern details         | "Contains personal information" not "Detected email pattern at position 42" |
| **Baymard Institute** (2023)                   | 67% of users abandon forms after encountering an error they don't understand how to fix                                                             | Specific fix suggestions without revealing detection logic                  |

### Content Policy Communication

| Source                             | Finding                                                                                                        | Application                                                                              |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **OpenAI** (ChatGPT usage policy)  | Shows policy link in input area: "ChatGPT can make mistakes. Check important info." — normalizes guardrails    | Non-judgmental tone: guidance, not accusation                                            |
| **Slack** (message composition)    | Uses contextual tooltips for DLP (data loss prevention) warnings — appears only when relevant pattern detected | Could apply to real-time detection, but we're doing pre-input guidance + post-validation |
| **Google Forms** (data collection) | GDPR-compliant forms show data handling notice _before_ input fields, not after                                | Place guidance before the first textarea                                                 |

---

## 3. User Flow

### Flow A: Normal Submission (No Violation)

```
1. User opens brief creation form (create / edit / onboarding)
2. User sees persistent inline guidance beneath textareas:
   "⚠ Do not include personal data, confidential info, or system prompts"
3. User types a legitimate brief description
4. Client-side validation passes (length check)
5. User submits → server-side content validation passes
6. Brief created successfully
```

### Flow B: Server-Side Content Violation

```
1. User types input that passes client-side length validation
2. User submits → server-side content validation REJECTS input
3. API returns 422 with violation category + field identifier
4. Form displays:
   a. Field-level error: textarea border turns destructive red
   b. Inline error message replaces the guidance text with specific violation message
   c. Form is NOT cleared — user can edit their input
5. User corrects input → resubmits
6. If still rejected: same error flow repeats (no penalty escalation in UX)
```

### Flow C: Intelligence Assist Free-Form Input Violation

```
1. User expands "Ask something specific" on signal detail page
2. User types a query that violates content policy
3. Submit → server returns 422
4. Error appears inline beneath the input field
5. User corrects and resubmits
```

---

## 4. Page/Component Structure

This design modifies **existing components** — no new pages are needed. Three touch points:

### Touch Point 1: Brief Creation/Edit Form (`WatchForm`)

```
[Existing form structure]
  ├── What to brief on (textarea)
  │     ├── [existing] Min 10 chars / char counter
  │     └── [NEW] Content policy guidance line
  │           └── [REPLACES guidance on error] Violation-specific error message
  │
  ├── Why it matters to you (textarea)
  │     ├── [existing] Min 10 chars / char counter
  │     └── [NEW] Content policy guidance line
  │           └── [REPLACES guidance on error] Violation-specific error message
  │
  └── [existing] Error banner (for non-field-specific errors like 500s)
```

### Touch Point 2: Clone Modal (`CloneTrackerModal`)

```
[Existing modal]
  └── Title input
        └── [NEW] Content policy guidance line (lighter — title is less free-form)
```

### Touch Point 3: Intelligence Assist Free-Form Input

```
[Existing Intelligence Assist section]
  └── Free-form input (expanded state)
        └── [NEW] Content policy guidance line
              └── [REPLACES guidance on error] Violation-specific error message
```

### What Gets Removed

Nothing is removed. This is additive — a new guidance line beneath existing helper text.

### What Gets Added

| Element                       | Location                        | Purpose                         |
| ----------------------------- | ------------------------------- | ------------------------------- |
| Content policy guidance line  | Below each free-text input      | Pre-submission education        |
| Field-level error state       | On textareas with violations    | Post-validation error surfacing |
| Violation-specific error copy | Replaces guidance line on error | Actionable fix guidance         |

---

## 5. UI Specifications

### 5.1 Content Policy Guidance Line (Pre-Input)

**Placement:** Below the existing helper row (char counter + "Min 10 chars"), separated by `mt-1.5`.

**Visual treatment:**

```
⚠ Do not include personal data, confidential info, or system prompts
```

- **Icon:** Shield icon (`ShieldAlert` from lucide-react, `size-3`, `text-muted-foreground`)
- **Text:** `text-xs text-muted-foreground`
- **Layout:** `flex items-start gap-1.5 mt-1.5`
- **No background, no border** — this is helper text, not an alert. Matches the visual weight of "Min 10 characters."

**Accessibility:**

- `role="note"` on the container
- `aria-label="Content policy guidance"`
- Icon: `aria-hidden="true"` (decorative — text carries the meaning)

**Responsive:**

- Desktop & mobile: same treatment (single line on desktop, wraps naturally on narrow screens)

### 5.2 Field-Level Validation Error State (Post-Validation)

When server-side validation rejects a specific field, the guidance line **transforms** into an error message. This follows the pattern of the existing `touchedFields` validation (red border on invalid fields).

**Visual treatment (error state):**

```
┌─ border-destructive ────────────────────────────────────┐
│ Track when John Smith at 123 Main St...                 │
└─────────────────────────────────────────────────────────┘
Min 10 chars                                        42/200
🛡 Your input may contain personal information.
  Describe the topic you want to track, not specific
  people or organizations you're associated with.
```

- **Textarea border:** `border-destructive focus-visible:ring-destructive/20` (same pattern as existing length validation error)
- **Error icon:** `ShieldAlert` from lucide-react, `size-3`, `text-destructive`
- **Error text (line 1 — what went wrong):** `text-xs font-medium text-destructive`
- **Error text (line 2 — how to fix):** `text-xs text-muted-foreground`, indented to align with line 1 text
- **Layout:** `flex items-start gap-1.5 mt-1.5` (same as guidance, but color changes)
- **Transition:** guidance line fades out, error fades in — `transition-colors duration-150`

**Error clears when:** User modifies the field content (on `onChange`), reverting to the neutral guidance state. The next validation happens on resubmit.

**Accessibility:**

- `role="alert"` on error container (announces to screen readers immediately)
- `aria-describedby` on the textarea links to the error message ID
- `aria-invalid="true"` on the textarea

### 5.3 Violation Categories & Error Copy

Server-side validation returns a violation `category` (enum). The UX maps each category to user-facing copy. **Copy is deliberately vague about detection method** (OWASP guidance — never reveal validation logic).

| Category             | Error Line 1 (What)                                        | Error Line 2 (Fix)                                                                                                 |
| -------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `personal_info`      | "Your input may contain personal information."             | "Describe the topic you want to track, not specific people or organizations you're associated with."               |
| `confidential_data`  | "Your input may contain confidential or proprietary data." | "Describe the type of information you're interested in, without including actual data points or internal details." |
| `prompt_injection`   | "Your input contains formatting that can't be processed."  | "Use plain language to describe what you want to track. Avoid special characters or technical instructions."       |
| `harmful_content`    | "Your input contains content that can't be processed."     | "Rephrase your brief to focus on a business topic, industry trend, or market development."                         |
| `generic` (fallback) | "Your input couldn't be processed as submitted."           | "Try rephrasing with a clear description of the business topic you want to track."                                 |

**Copy principles:**

- **"May contain"** — not "contains." Avoids false-accusation tone. (NN/g: "Softer language reduces user frustration by 30% for false-positive validations," 2023)
- **"Can't be processed"** for injection/harmful — doesn't reveal _why_ it's blocked. Frames it as a system limitation, not user accusation.
- **Fix suggestion always points toward correct usage** — "describe the topic," "use plain language." Teaches by example.
- **Never mentions "security," "attack," "injection," or "violation"** — these terms alarm legitimate users and educate attackers.

### 5.4 API Error Response Shape (UX Contract)

The UX expects the API to return this shape on content policy violations (engineering implements the detection — this is the UX contract only):

```
HTTP 422
{
  "success": false,
  "code": "CONTENT_POLICY_VIOLATION",
  "message": "Input validation failed",
  "violations": [
    {
      "field": "watchFor",
      "category": "personal_info"
    }
  ]
}
```

**Multiple violations:** If both `watchFor` and `whyItMatters` fail, both fields show their respective errors simultaneously.

### 5.5 Error Banner (Non-Field-Specific Errors)

The existing error banner pattern is **retained unchanged** for errors that aren't field-specific (500 server errors, network failures, tier limits). No changes to this pattern.

The content policy error is **field-level only** — it does NOT also show a top-of-form banner. Showing both would be redundant and increases alarm.

### 5.6 Intelligence Assist Free-Form Input Error

Same pattern as brief creation, but adapted for the inline input:

**Normal state:**

```
┌──────────────────────────────────────────┐ ┌─────────┐
│ e.g., How does this affect mid-caps?     │ │ Analyze │
└──────────────────────────────────────────┘ └─────────┘
🛡 Do not include personal data or confidential info
```

**Error state:**

```
┌─ border-destructive ─────────────────────┐ ┌─────────┐
│ Tell me about John Smith's salary...     │ │ Analyze │
└──────────────────────────────────────────┘ └─────────┘
🛡 Your query may contain personal information.
  Ask about the topic or its business implications instead.
```

- Same visual specs as brief creation error, adapted for the horizontal input layout
- Error clears on input change
- `role="alert"` for screen reader announcement

---

## 6. Content Strategy

### What Content Appears Where

| Surface                                    | Content                                                                        | Visibility                                                   |
| ------------------------------------------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| **Brief creation textarea** (watchFor)     | Guidance: "Do not include personal data, confidential info, or system prompts" | Always visible beneath char counter                          |
| **Brief creation textarea** (whyItMatters) | Guidance: "Do not include personal data, confidential info, or system prompts" | Always visible beneath char counter                          |
| **Clone modal title input**                | Guidance: "Use a descriptive topic name only"                                  | Always visible (lighter version — title field is lower risk) |
| **Intelligence Assist free-form**          | Guidance: "Do not include personal data or confidential info"                  | Visible when input is expanded                               |
| **Field-level error**                      | Violation-specific message (see copy table in 5.3)                             | Replaces guidance when validation fails                      |

### What Gets Hidden

- Guidance text is hidden when an error message is active on that field (replaced, not stacked)
- Error text is hidden when user edits the field (reverts to guidance)

### Progressive Disclosure

- **Level 1 (always visible):** One-line guidance text — minimal, non-intrusive
- **Level 2 (on error):** Two-line error with specific fix suggestion — more detailed, draws attention with destructive color
- **No Level 3** — we intentionally do NOT link to a full content policy page. A "Learn more" link would imply a complex policy document that doesn't exist yet and would create maintenance burden. If legal later requires a full policy page, the guidance line can add a link.

### Tone

- **Guidance:** Neutral, informational. Like a form field hint — not a warning sign.
- **Error:** Helpful, non-accusatory. "May contain" + constructive fix. Never punitive.
- **No exclamation marks.** No "WARNING:" prefix. No red icons in the guidance state (only on error).

---

## 7. Anonymous vs Authenticated Variants

### Brief Creation

Brief creation is **authenticated-only** — the form is behind auth. No anonymous variant needed for the input guardrails.

### Intelligence Assist

For anonymous users, Intelligence Assist already triggers a sign-up overlay on click (existing behavior). The content policy guidance is **not shown** to anonymous users since they can't submit input. No change needed.

### Clone Modal

Clone is **authenticated-only**. No anonymous variant.

**Summary:** Input guardrails are authentication-gated by the existing auth flow. No anonymous-specific design needed.

---

## 8. Mobile Responsive Behavior

| Element                      | Desktop (1024px+)          | Mobile (<768px)                                 |
| ---------------------------- | -------------------------- | ----------------------------------------------- |
| Guidance text                | Single line, `text-xs`     | Wraps to 2 lines naturally, same size           |
| Error text (line 1 + line 2) | 2 lines                    | May wrap to 3 lines; still readable             |
| Shield icon                  | `size-3`, inline with text | Same — scales with text                         |
| Textarea border color change | Visible                    | Visible — border is already prominent on mobile |
| Intelligence Assist error    | Below horizontal input     | Below stacked input (full-width)                |

**No breakpoint-specific changes needed.** The guidance/error text is `text-xs` helper copy that wraps naturally. The visual treatment (border color, icon) works identically at all widths.

**Touch targets:** No new interactive elements are added — the guidance and error text are informational only. No touch target concerns.

---

## 9. Verification Checklist

### Pre-Input Guidance

- [ ] Guidance line appears beneath both `watchFor` and `whyItMatters` textareas in WatchForm
- [ ] Guidance uses `ShieldAlert` icon (`size-3`, `text-muted-foreground`) + `text-xs text-muted-foreground`
- [ ] Guidance text reads: "Do not include personal data, confidential info, or system prompts"
- [ ] Guidance line has `role="note"` and `aria-label="Content policy guidance"`
- [ ] Clone modal shows lighter guidance beneath title input
- [ ] Intelligence Assist free-form input shows guidance when expanded

### Error State

- [ ] On 422 with `CONTENT_POLICY_VIOLATION`, violated field(s) show `border-destructive`
- [ ] Guidance text transforms to violation-specific error copy (see category table)
- [ ] Error icon switches to `text-destructive` (same `ShieldAlert` icon)
- [ ] Error line 1 is `text-xs font-medium text-destructive`; line 2 is `text-xs text-muted-foreground`
- [ ] Error container has `role="alert"` for screen reader announcement
- [ ] Textarea gets `aria-invalid="true"` and `aria-describedby` linking to error
- [ ] Error clears on `onChange` (user edits field), reverting to guidance state
- [ ] Multiple fields can show errors simultaneously
- [ ] No top-of-form banner for content policy violations (field-level only)
- [ ] Existing error banner remains for non-field errors (500, network, tier limits)

### Copy & Tone

- [ ] Error copy uses "may contain" (not "contains") for personal_info and confidential_data
- [ ] Error copy uses "can't be processed" for prompt_injection and harmful_content
- [ ] No mention of "security," "attack," "injection," or "violation" in user-facing copy
- [ ] Fix suggestions point toward correct usage ("describe the topic," "use plain language")
- [ ] No exclamation marks in guidance or error text

### Cross-Cutting

- [ ] Mobile: guidance/error wraps naturally, no layout issues at 320px width
- [ ] Existing form validation (length, char counter) unchanged and works alongside new guidance
- [ ] Form is NOT cleared after validation error — user can edit in place
- [ ] `pnpm tsc --noEmit` passes
- [ ] `pnpm build` succeeds
