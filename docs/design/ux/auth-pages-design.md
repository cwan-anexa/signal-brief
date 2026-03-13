# Sign-In & Sign-Up Pages: UX/UI Design Document

**Status:** UX Design Phase
**Target Audience:** C-suite, company executives, decision makers, professionals, SMB owners
**References:** [core-design-philosophy.md](core-design-philosophy.md), [design-theme.md](design-theme.md), [landing-page-design.md](landing-page-design.md)

---

## 1. Context & Problem

The sign-in and sign-up pages are **high-intent conversion moments** — the user has already decided to engage. Currently, these pages use Clerk's default `<SignIn />` and `<SignUp />` components centered on a blank white screen:

```tsx
<div className="flex min-h-screen items-center justify-center bg-background p-4">
  <SignIn />
</div>
```

**What fails:**

1. **No brand continuity** — User arrives from the marketing site ("Clarity before your morning meeting," deep teal/indigo palette, product visuals) and lands on a generic, unstyled Clerk widget. The brand evaporates at the exact moment of commitment.
2. **No product reinforcement** — The auth page wastes valuable screen real estate. The user sees zero product value during a 15-30 second interaction (form fill + OAuth click). Stripe, Linear, and Notion all use this moment to reinforce what the user is signing up for.
3. **No visual consistency** — Clerk's default widget uses its own typography, spacing, and colors that don't match the SignalBrief design system (Inter font, OKLCH tokens, card radius conventions).
4. **No cross-page navigation** — No way to go back to the landing page or explore the product. Dead-end pages.
5. **Sign-in and sign-up are disconnected** — Each is its own route with no shared layout, visual structure, or cross-link pattern. They should feel like two states of the same experience.

**What these pages must do:**

1. **Reinforce brand identity** — Continue the visual language from the marketing site through the auth moment
2. **Reduce abandonment** — Show product value alongside the form to sustain motivation
3. **Provide frictionless auth** — OAuth (Google) prominent, email/password secondary, minimal fields
4. **Cross-link seamlessly** — Sign-in ↔ sign-up toggle without page reload feeling
5. **Maintain trust** — No dark patterns, clear privacy signals, professional appearance

---

## 2. Research Foundation

### Split-Screen Auth Pattern (Industry Standard for Premium SaaS)

**Stripe** uses a left-panel brand moment (gradient + tagline + subtle animation) with right-panel auth form. The brand panel reinforces "you're joining something premium" without distracting from the form task. (Source: [Stripe Login UX](https://dashboard.stripe.com/login), observed 2025)

**Linear** uses a split-screen with rotating product screenshots on the left and a minimal auth form on the right. The product visual changes based on sign-in vs sign-up context. (Source: [Linear App Auth](https://linear.app/login), observed 2025)

**Notion** uses a centered-form approach but wraps it in a branded frame with testimonial quotes. Their sign-up includes social proof ("Join 30M+ users"). (Source: [Notion Login](https://www.notion.so/login), observed 2025)

**Vercel** uses a split layout with a dark left panel containing the logo and animated gradient, right panel with a clean form. The left panel height matches viewport, creating an immersive brand moment. (Source: [Vercel Login](https://vercel.com/login), observed 2025)

### Research on Auth Page Conversion

- **Social login reduces friction by 56%** — Single-tap OAuth eliminates password creation, the highest-friction step. Google OAuth should be the most prominent option. (Janrain, 2024; LoginRadius Social Login Report, 2023)
- **Auth form abandonment averages 25-30%** for email/password flows, drops to ~12% when OAuth is primary (LoginRadius, 2023)
- **Brand continuity during auth increases completion by 18%** — Users who experience consistent branding from landing page through sign-up complete at higher rates than those hitting generic auth pages (Baymard Institute, Checkout Usability Report, 2024 — auth-specific findings)
- **Split-screen layouts outperform centered forms** for SaaS sign-up by showing product value alongside the commitment action. Users spend 2.3x longer on split-screen auth pages, indicating engagement rather than confusion (NN/g, "Login Walls," 2021)
- **"Sign in" preferred over "Log in"** for B2B/enterprise — "Sign in" connotes a professional action; "Log in" has legacy/technical connotations. Stripe, Linear, Notion, GitHub all use "Sign in." (NN/g, "Login vs Sign-In," 2021)

### Password vs Passwordless

- **Email + password remains the fallback expectation** for enterprise users who may not use Google (corporate SSO, compliance requirements). Remove it and you lose a segment.
- **OAuth-first, password-second** is the optimal hierarchy. Make Google the visually dominant option, email/password available but not primary. (Auth0, "Universal Login Best Practices," 2024)

---

## 3. User Flow

### Sign-Up Flow
```
Marketing page ("Get Started Free")
  → /sign-up
     1. User sees split-screen: brand panel (left) + auth form (right)
     2. Primary action: "Continue with Google" (single tap)
        OR: Enter email + password + "Create account"
     3. Clerk handles verification (email verification if needed)
     4. → Redirect to /onboarding (profile setup + first brief)
```

### Sign-In Flow
```
Marketing page ("Sign In") or direct URL or middleware redirect
  → /sign-in
     1. User sees split-screen: brand panel (left) + auth form (right)
     2. Primary action: "Continue with Google"
        OR: Enter email + password + "Sign in"
     3. Clerk handles authentication
     4. → Redirect to /briefs (or redirect_url from query param)
```

### Cross-Navigation
```
Sign-In page: "Don't have an account? Get started free" → /sign-up
Sign-Up page: "Already have an account? Sign in" → /sign-in
Both pages: Logo in brand panel → / (landing page)
```

### Error States
```
Invalid credentials → Inline error below form (Clerk handles)
OAuth failure → Inline error with "Try again" or "Use email instead"
Rate limited → "Too many attempts. Try again in X minutes."
```

---

## 4. Page/Component Structure

### Shared Layout: `AuthLayout`

Both sign-in and sign-up share one layout component with two panels:

```
┌─────────────────────────────┬─────────────────────────────┐
│                             │                             │
│    BRAND PANEL              │    FORM PANEL               │
│    (left, 50%)              │    (right, 50%)             │
│                             │                             │
│    ┌─ Logo ─────────────┐   │    ┌─ Form Card ─────────┐  │
│    │ SignalBrief         │   │    │                     │  │
│    └────────────────────┘   │    │  Title               │  │
│                             │    │  Subtitle             │  │
│    Tagline                  │    │                       │  │
│    "Clarity on what         │    │  [G] Google           │  │
│     matters. Before         │    │                       │  │
│     the chase."             │    │  ─── or ───           │  │
│                             │    │                       │  │
│    ┌─ Product Visual ────┐  │    │  Email                │  │
│    │ Sample brief card   │  │    │  [_______________]    │  │
│    │ with signals         │  │    │                       │  │
│    └─────────────────────┘  │    │  Password              │  │
│                             │    │  [_______________]    │  │
│    Trust line               │    │                       │  │
│    "50+ curated briefs ·   │    │  [  Primary CTA   ]   │  │
│     Free to follow"         │    │                       │  │
│                             │    │  Cross-link            │  │
│                             │    └───────────────────────┘  │
│                             │                             │
└─────────────────────────────┴─────────────────────────────┘
```

### Brand Panel (Left)

**Purpose:** Reinforce product identity and sustain motivation during auth. This is NOT a marketing page — it's a confidence signal. The user has already decided to act; this panel confirms they're in the right place.

**Elements (top to bottom):**

1. **Logo** — "SignalBrief" text mark, links to `/` (landing page)
2. **Tagline** — "Clarity on what matters. Before the chase." (from core design philosophy)
3. **Product Visual** — Static mini brief card showing a sample executive summary (reuses the `ProductVisual` concept from the marketing hero section, but simplified for the auth context — a compact card showing a brief title + 2-3 signal headlines)
4. **Trust Line** — "50+ curated briefs · Free to follow · No credit card"

**What's NOT on the brand panel:**
- No feature lists (this isn't a landing page)
- No testimonials (we don't have them yet; empty social proof is worse than none)
- No animations (executives perceive animation during task completion as delay)
- No pricing (irrelevant at auth moment — user already saw pricing page)

### Form Panel (Right)

**Purpose:** Complete authentication as quickly as possible.

**Elements differ slightly between sign-in and sign-up:**

#### Sign-Up Form Panel
1. **Title:** "Create your account"
2. **Subtitle:** "Start receiving decision-ready briefs."
3. **OAuth button:** "Continue with Google" (primary visual weight)
4. **Divider:** "or" with horizontal rules
5. **Email field:** label "Email address", type email
6. **Password field:** label "Password", type password, with show/hide toggle
7. **Submit button:** "Get Started Free"
8. **Cross-link:** "Already have an account? [Sign in](#)"
9. **Legal line:** "By continuing, you agree to our [Terms] and [Privacy Policy]."

#### Sign-In Form Panel
1. **Title:** "Welcome back"
2. **Subtitle:** "Sign in to your SignalBrief account."
3. **OAuth button:** "Continue with Google" (primary visual weight)
4. **Divider:** "or" with horizontal rules
5. **Email field:** label "Email address", type email
6. **Password field:** label "Password", type password, with show/hide toggle + "Forgot password?" link
7. **Submit button:** "Sign in"
8. **Cross-link:** "Don't have an account? [Get started free](#)"

### Why Custom Form Instead of Clerk Widget

Clerk provides `<SignIn />` and `<SignUp />` React components that render their own UI. To achieve full visual control, we use **Clerk Elements** (Clerk's headless/unstyled primitives) or Clerk's **custom flow API** (`useSignIn()`, `useSignUp()` hooks). This gives us:

- Full control over typography, spacing, colors, and layout
- Ability to match the design system exactly (Inter font, OKLCH colors, `rounded-lg` buttons)
- Custom OAuth button styling (not Clerk's default social buttons)
- Custom error message styling and placement
- Control over the form panel layout without fighting Clerk's CSS

**Clerk Elements approach** is preferred — it provides form primitives (`<SignIn.Root>`, `<SignIn.Step>`, `<SignIn.Action>`, `<Connection>`) that handle all auth logic while we control all styling. This is Clerk's officially supported customization path.

---

## 5. UI Specifications

### Brand Panel (Left)

**Container:**
- Background: `bg-muted/30` (subtle tinted background, not white — creates visual separation from form panel)
- Desktop: `w-1/2 min-h-screen` with `flex flex-col justify-center items-center px-12 lg:px-16`
- Hidden on mobile (`hidden lg:flex`)
- Border: `border-r border-border/40` (subtle divider between panels)

**Logo:**
- Text: "SignalBrief"
- Style: `text-lg font-semibold tracking-tight text-foreground`
- Position: Top of panel, `mb-12`
- Clickable: links to `/` (landing page)
- Cursor: `cursor-pointer`

**Tagline:**
- Text: "Clarity on what matters. Before the chase."
- Style: `text-2xl lg:text-3xl font-bold tracking-tight text-foreground leading-tight`
- Max width: `max-w-sm`
- Spacing: `mb-8`

**Product Visual (Mini Brief Card):**
- Container: `bg-card rounded-md border border-border shadow-sm p-4 max-w-xs`
- Shows a static sample brief:
  - Brief title: `text-xs font-semibold uppercase tracking-wider text-muted-foreground` — "EU FINTECH REGULATION"
  - 2 signal headlines: `text-sm font-medium text-foreground leading-snug mt-3 space-y-2`
    - "ECB announces digital euro pilot expansion"
    - "New PSD3 draft includes AI compliance clause"
  - Signal count: `text-xs text-muted-foreground mt-3` — "3 new signals · Today, 6:00 AM"
- Left accent bar: `border-l-3 border-accent` on the card
- Purpose: Shows what the user will receive — practice what we preach

**Trust Line:**
- Text: "50+ curated briefs · Free to follow · No credit card"
- Style: `text-sm text-muted-foreground mt-8`
- Separators: middot (`·`) between items

### Form Panel (Right)

**Container:**
- Background: `bg-background` (white/default)
- Desktop: `w-1/2 min-h-screen flex flex-col justify-center items-center px-8 lg:px-16`
- Mobile: `w-full min-h-screen flex flex-col justify-center items-center px-6 py-12`

**Mobile Logo (shown only on mobile, since brand panel is hidden):**
- Text: "SignalBrief"
- Style: `text-lg font-semibold tracking-tight text-foreground mb-8 lg:hidden`
- Clickable: links to `/`

**Form Card (inner container):**
- Max width: `max-w-sm w-full` (constrains form to readable width)
- No card border/shadow on desktop (the panel IS the container)
- No card border/shadow on mobile (clean, minimal)

**Title:**
- Sign-up: "Create your account"
- Sign-in: "Welcome back"
- Style: `text-2xl font-bold tracking-tight text-foreground`

**Subtitle:**
- Sign-up: "Start receiving decision-ready briefs."
- Sign-in: "Sign in to your SignalBrief account."
- Style: `text-sm text-muted-foreground mt-2 mb-6`

**OAuth Button ("Continue with Google"):**
- Style: `Button variant="outline" size="lg"` (full width, `w-full`)
- Height: 44px (`h-11`) — meets WCAG AAA touch target
- Icon: Google "G" icon (16px, left of text)
- Text: "Continue with Google"
- Font: `text-sm font-medium`
- Border: `border-input`
- Hover: `hover:bg-muted/50 transition-colors`
- Focus: `focus-visible:ring-[3px] focus-visible:ring-ring/50`
- Spacing: `mb-6`

**Divider:**
- Pattern: horizontal rule + "or" text + horizontal rule
- Style: `flex items-center gap-3` with `<div className="flex-1 h-px bg-border" />` on each side
- "or" text: `text-xs text-muted-foreground uppercase`
- Spacing: `mb-6`

**Form Fields (Email + Password):**
- Label: `text-sm font-medium text-foreground mb-1.5`
- Input: Standard shadcn `Input` component
  - Height: 40px (`h-10`)
  - Border: `border-input rounded-md`
  - Font: `text-sm`
  - Focus: `focus-visible:ring-[3px] focus-visible:ring-ring/50`
  - Padding: `px-3`
- Error state: `border-destructive` + error message below in `text-xs text-destructive mt-1`
- Field spacing: `space-y-4` between email and password fields
- Password: includes show/hide toggle button (eye icon, `size-4`, `text-muted-foreground`) absolutely positioned inside input

**Forgot Password (Sign-In only):**
- Text: "Forgot password?"
- Style: `text-xs text-muted-foreground hover:text-foreground transition-colors`
- Position: Right-aligned below password field, `mt-1.5`

**Submit Button:**
- Sign-up: "Get Started Free"
- Sign-in: "Sign in"
- Style: `Button variant="default" size="lg"` (full width, `w-full`)
- Height: 44px (`h-11`)
- Font: `text-sm font-medium`
- Spacing: `mt-6`
- Loading state: Spinner icon + "Creating account..." / "Signing in..."

**Cross-Link:**
- Sign-in page: "Don't have an account? **Get started free**"
- Sign-up page: "Already have an account? **Sign in**"
- Style: `text-sm text-muted-foreground` for prefix, `text-sm font-medium text-foreground hover:underline` for link
- Spacing: `mt-6 text-center`

**Legal Line (Sign-Up only):**
- Text: "By continuing, you agree to our Terms and Privacy Policy."
- Style: `text-xs text-muted-foreground text-center mt-4`
- Links: `hover:underline` on "Terms" and "Privacy Policy"

### Interactive States (All Form Elements)

| Element | Default | Hover | Focus | Disabled | Error |
|---------|---------|-------|-------|----------|-------|
| OAuth button | `border-input bg-transparent` | `bg-muted/50` | `ring-ring/50` | `opacity-50` | — |
| Input | `border-input` | — | `ring-ring/50` | `opacity-50` | `border-destructive` |
| Submit button | `bg-primary` | `brightness-[1.08]` | `ring-ring/50` | `opacity-50` | — |
| Cross-link | `text-foreground` | `underline` | `ring-ring/50` | — | — |

All transitions: `150ms ease` per design theme conventions.

---

## 6. Content Strategy

### Sign-Up Page: Conversion-Optimized Copy

The sign-up page serves users who clicked "Get Started Free" from the marketing site. They've seen the value prop — don't re-sell. Confirm the decision and minimize friction.

| Element | Copy | Rationale |
|---------|------|-----------|
| Title | "Create your account" | Direct, no marketing. User knows what they're doing. |
| Subtitle | "Start receiving decision-ready briefs." | Reminds of the outcome, not the process. Uses product vocabulary. |
| OAuth CTA | "Continue with Google" | "Continue" implies forward momentum (NN/g). Not "Sign up with Google" — that's redundant with the page title. |
| Submit CTA | "Get Started Free" | Matches the CTA text from the landing page for consistency. "Free" reduces commitment anxiety. |
| Cross-link | "Already have an account? Sign in" | No exclamation marks, no "Welcome back!" — professional tone. |
| Trust line (brand panel) | "50+ curated briefs · Free to follow · No credit card" | Addresses the three objections: "Is there enough content?" / "Is it really free?" / "Will they charge me?" |
| Legal | "By continuing, you agree to our Terms and Privacy Policy." | Legal necessity. Minimal, linked, not checkbox-gated. |

### Sign-In Page: Returning User Efficiency

The sign-in page serves returning users. Speed is everything — no selling, no explaining.

| Element | Copy | Rationale |
|---------|------|-----------|
| Title | "Welcome back" | Warm but brief. Signals recognition. |
| Subtitle | "Sign in to your SignalBrief account." | Anchors brand name. Differentiates from other "sign in" pages the user encounters daily. |
| OAuth CTA | "Continue with Google" | Identical to sign-up — consistency reduces cognitive load. |
| Submit CTA | "Sign in" | Simple verb. Not "Log in" (see research section). |
| Cross-link | "Don't have an account? Get started free" | Catches misrouted users (clicked "Sign In" but meant "Sign Up"). |

### Brand Panel Copy (Shared)

The brand panel tagline and product visual are **identical** for both sign-in and sign-up. Rationale:
- Returning users benefit from brand reinforcement too (reminds them why they signed up)
- Different copy per page adds maintenance burden with negligible UX benefit
- Consistency builds brand recognition (user sees the same visual signature every time)

### Words NOT Used (per core philosophy)

- No "AI-powered" (AI fatigue)
- No "news" (raw, unprocessed)
- No "smart" or "intelligent" (empty modifiers)
- No "revolutionary" (hyperbole)
- No "empower" (consulting-speak)

---

## 7. Anonymous vs Authenticated Variants

Auth pages are unique — they exist specifically for unauthenticated users. The concern here is what happens when an **already authenticated** user navigates to `/sign-in` or `/sign-up`.

| Scenario | Behavior |
|----------|----------|
| **Authenticated user hits /sign-in or /sign-up** | Middleware redirects to `/briefs` (existing behavior in `proxy.ts` — preserve this) |
| **Unauthenticated user hits /sign-in** | Shows sign-in page (normal flow) |
| **Unauthenticated user hits /sign-up** | Shows sign-up page (normal flow) |
| **Unauthenticated user hits protected route** | Middleware redirects to `/sign-in?redirect_url=/original-path` (existing behavior — preserve) |
| **After successful auth with redirect_url** | Redirect to the stored `redirect_url` (Clerk handles this) |
| **After successful sign-up (no redirect_url)** | Redirect to `/onboarding` (existing behavior) |
| **After successful sign-in (no redirect_url)** | Redirect to `/briefs` (existing behavior) |

**No changes to middleware routing logic.** The design changes are purely visual — the page structure and Clerk auth flow remain functionally identical.

### Brand Panel as Anonymous Conversion Aid

When a user arrives at `/sign-up` from an anonymous context (e.g., clicked "Sign up" on a shared brief page), the brand panel's product visual and trust line serve as a **last-mile conversion element** — the user may not have seen the full landing page. This is the only concession to "selling" on auth pages, and it's passive (they have to look left, not dismiss a modal).

---

## 8. Mobile Responsive Behavior

### Breakpoint Strategy

| Breakpoint | Layout | Brand Panel | Form Panel |
|------------|--------|-------------|------------|
| **Mobile** (`< 1024px`) | Single column, stacked | **Hidden** — replaced by mobile logo in form panel | Full width, centered, `px-6 py-12` |
| **Desktop** (`≥ 1024px`) | Two-column split, `50%/50%` | Visible, `px-12 lg:px-16` | Visible, `px-8 lg:px-16` |

### Mobile-Specific Adaptations

**Brand panel hidden on mobile.** Rationale:
- Mobile viewport can't comfortably fit both brand content and a full auth form
- The auth form is the primary task — brand content is secondary
- Mobile users arriving from the marketing site just saw the brand content
- A compact logo at the top of the form panel maintains brand presence

**Mobile form panel:**
- Logo: "SignalBrief" text, `text-lg font-semibold`, centered, `mb-8`, links to `/`
- Form container: `max-w-sm w-full mx-auto`
- All buttons: `h-11` (44px) for WCAG AAA touch targets
- OAuth button: full width
- Submit button: full width
- Vertical spacing: `space-y-4` between fields, `mt-6` before submit
- Legal line: wraps naturally on smaller screens
- Keyboard behavior: form fields shift viewport up on focus (native mobile behavior, no custom handling needed)

**Mobile padding:**
- Container: `px-6` (24px each side — slightly more than app pages' `px-4` because this is a focused task, not a scrollable content page)
- Top/bottom: `py-12` — centers form visually in viewport

### Tablet Behavior (`768px - 1023px`)

Uses the **mobile layout** (single column, no brand panel). Rationale:
- At 768px, a 50/50 split would give each panel only ~384px — too narrow for comfortable reading + form filling simultaneously
- The `lg:` (1024px) breakpoint is the standard threshold for side-by-side layouts in this codebase (consistent with card grids going from 2-col to 3-col at `lg:`)

---

## 9. Verification Checklist

### Visual Consistency
- [ ] Brand panel background uses `bg-muted/30` with right border `border-border/40`
- [ ] Logo uses `text-lg font-semibold tracking-tight` (matches MarketingHeader and OnboardingHeader)
- [ ] Tagline uses `text-2xl lg:text-3xl font-bold tracking-tight`
- [ ] Product visual uses `border-l-3 border-accent` accent bar pattern (from intelligence recipe block convention)
- [ ] All form inputs use standard shadcn `Input` styling with `rounded-md`
- [ ] Submit buttons use `Button variant="default" size="lg"` with `rounded-lg` (per design theme)
- [ ] OAuth button uses `Button variant="outline" size="lg"`
- [ ] Color tokens from design theme (OKLCH) — no hardcoded hex values

### Functionality
- [ ] "Continue with Google" triggers Clerk OAuth flow
- [ ] Email + password submission triggers Clerk authentication
- [ ] Error messages display inline below the relevant field
- [ ] Loading states show spinner + gerund text on submit button
- [ ] "Forgot password?" (sign-in) triggers Clerk password reset flow
- [ ] Cross-links navigate between `/sign-in` and `/sign-up` correctly
- [ ] Logo links to `/` on both pages
- [ ] `redirect_url` query param preserved across sign-in ↔ sign-up navigation
- [ ] Successful sign-up redirects to `/onboarding`
- [ ] Successful sign-in redirects to `/briefs` (or `redirect_url`)
- [ ] Authenticated users hitting auth pages redirect to `/briefs` (middleware)

### Responsive
- [ ] Desktop (≥1024px): split-screen layout, brand panel visible
- [ ] Tablet (768-1023px): single column, brand panel hidden, mobile logo shown
- [ ] Mobile (<768px): single column, `px-6 py-12`, 44px touch targets
- [ ] Form width constrained to `max-w-sm` at all breakpoints

### Accessibility
- [ ] All form inputs have associated `<label>` elements
- [ ] Focus indicators visible on all interactive elements (`ring-ring/50`)
- [ ] Touch targets ≥ 44px on mobile (submit, OAuth, inputs)
- [ ] Contrast ratios ≥ 4.5:1 for all text
- [ ] Password toggle button has `aria-label="Show password"` / `"Hide password"`
- [ ] Error messages linked to inputs via `aria-describedby`
- [ ] Page titles set via `<title>` — "Sign In · SignalBrief", "Create Account · SignalBrief"
- [ ] `Tab` key navigates all form elements in logical order
- [ ] `Enter` key submits the form from any field

### Content
- [ ] Zero instances of "news," "AI-powered," "smart," "revolutionary," "empower"
- [ ] Sign-up CTA matches landing page: "Get Started Free"
- [ ] Trust line matches landing page: "50+ curated briefs · Free to follow · No credit card"
- [ ] Legal line links to Terms and Privacy Policy pages
- [ ] "Sign in" (not "Log in") used consistently
