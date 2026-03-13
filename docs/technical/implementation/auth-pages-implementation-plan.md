# Auth Pages Redesign — Engineering Implementation Plan

**Source Design:** `docs/design/ux/auth-pages-design.md`
**Date:** 2026-03-13
**Status:** Approved

---

## 1. Implementation Overview

**Summary:** Replace the default Clerk `<SignIn />` and `<SignUp />` widgets with custom-styled split-screen auth pages using Clerk Elements (`@clerk/elements`), providing full brand continuity from the marketing site through the auth moment.

**Key Technical Challenges:**
- **Clerk Elements integration** — `@clerk/elements` is NOT currently installed. Need to add the package and implement headless auth primitives (`<SignIn.Root>`, `<SignIn.Step>`, `<Connection>`, etc.)
- **Split-screen layout** — Shared `AuthLayout` component with brand panel (hidden on mobile) + form panel, responsive at `lg:` breakpoint
- **Custom OAuth + email/password flows** — Full control over form UI while Clerk handles auth logic
- **Password show/hide toggle** — Custom implementation within Clerk Elements password field
- **Cross-link state preservation** — `redirect_url` query param must persist across sign-in ↔ sign-up navigation

**Dependencies on existing systems:**
- Clerk middleware (`src/proxy.ts`) — no changes needed, existing redirect logic preserved
- `routes.signIn()` / `routes.signUp()` / `routes.signInWithNext()` / `routes.signUpWithNext()` helpers
- shadcn/ui `Button` and `Input` components
- Existing `ProductVisual` component (adapted to compact/mini version for brand panel)
- Design system tokens (OKLCH colors, Inter font, Tailwind CSS 4)

---

## 2. Architecture & Data Model

### Database Changes
**None.** Auth pages are purely visual — no schema changes required.

### API Changes
**None.** Clerk handles all auth flows. No new API endpoints needed.

### Component Hierarchy

**New components:**

| Component | Location | Purpose |
|-----------|----------|---------|
| `AuthLayout` | `src/components/auth/AuthLayout.tsx` | Split-screen container (brand panel + form panel), responsive |
| `AuthBrandPanel` | `src/components/auth/AuthBrandPanel.tsx` | Logo, tagline, mini brief card, trust line |
| `AuthFormCard` | `src/components/auth/AuthFormCard.tsx` | Form container with title, subtitle, cross-link — shared between sign-in/sign-up |
| `GoogleIcon` | `src/components/icons/GoogleIcon.tsx` | Google "G" SVG icon for OAuth button |

**Modified pages:**

| File | Change |
|------|--------|
| `src/app/sign-in/[[...sign-in]]/page.tsx` | Replace `<SignIn />` with `AuthLayout` + Clerk Elements sign-in form |
| `src/app/sign-up/[[...sign-up]]/page.tsx` | Replace `<SignUp />` with `AuthLayout` + Clerk Elements sign-up form |

**Reused components:**
- `Button` from `@/components/ui/button` (variants: `default`, `outline`)
- `Input` from `@/components/ui/input`
- `ProductVisual` from `@/components/marketing/ProductVisual` (with `compact={true}` or a new mini variant)

### State Management

- **Client state:** Form loading/error states managed by Clerk Elements internally. Password show/hide toggle via local `useState`.
- **Server state:** None — Clerk handles session creation.
- **No caching needed.**

### Repository & Actor Pattern Compliance

**N/A** — This feature is purely UI. No database access, no business logic services, no actor context needed.

---

## 3. Code Reuse Analysis

**Existing components to reuse:**
- `Button` (`src/components/ui/button.tsx`) — OAuth button (`variant="outline" size="lg"`), submit button (`variant="default" size="lg"`)
- `Input` (`src/components/ui/input.tsx`) — Email and password fields
- `ProductVisual` (`src/components/marketing/ProductVisual.tsx`) — Brand panel product visual (use `compact={true}` mode, which already exists)
- Route helpers (`src/lib/routing/routes.ts`) — `routes.signIn()`, `routes.signUp()`, `routes.signInWithNext()`, `routes.signUpWithNext()` for cross-linking

**Existing patterns to follow:**
- `MarketingHeader.tsx` logo style: `text-lg font-semibold tracking-tight text-foreground`
- `HeroSection.tsx` tagline style: `text-2xl lg:text-3xl font-bold tracking-tight`
- Responsive breakpoint: `lg:` (1024px) for split-screen, consistent with rest of codebase
- Link styling: `text-sm text-muted-foreground hover:text-foreground transition-colors`

**What's net-new:**
- `AuthLayout` — No existing shared auth layout exists (current pages are standalone)
- `AuthBrandPanel` — Brand panel specific to auth context (distinct from MarketingHeader)
- `AuthFormCard` — Shared form chrome (title/subtitle/cross-link) between sign-in and sign-up
- `GoogleIcon` — SVG icon component (not in current icon set)
- Clerk Elements integration — New package, new pattern for this codebase

---

## 4. Database Performance Assessment

**N/A** — No database operations. This is a purely frontend change.

---

## 5. Workstream Breakdown

### Task Dependency Graph

```
T1 (package setup) → [T2, T3] (parallel: brand panel, form card) → [T4, T5, T6] (parallel: sign-in page, sign-up page, unit tests) → T7 (E2E tests)
```

---

**Task ID:** T1
**Title:** Add @clerk/elements dependency and create AuthLayout + GoogleIcon
**Description:** Install `@clerk/elements` package. Create the `AuthLayout` component (split-screen container with responsive behavior: 50/50 on desktop, single-column on mobile). Create `GoogleIcon` SVG component. This task establishes the foundation all other tasks depend on.
**Dependencies:** None
**Estimated Complexity:** Small
**Files:**
- `package.json` (modify — add `@clerk/elements`)
- `src/components/auth/AuthLayout.tsx` (create)
- `src/components/icons/GoogleIcon.tsx` (create)
**Verification:**
- `pnpm install` succeeds
- `pnpm tsc --noEmit` passes
- AuthLayout renders split-screen on desktop, single-column on mobile

**AuthLayout spec:**
```tsx
// Props
interface AuthLayoutProps {
  children: React.ReactNode; // Form panel content
}

// Desktop (lg:):
//   Left panel (50%): bg-muted/30, border-r border-border/40, hidden lg:flex
//   Right panel (50%): bg-background, flex flex-col justify-center items-center
// Mobile (<lg:):
//   Single column, full width, logo at top
```

---

**Task ID:** T2
**Title:** Create AuthBrandPanel component
**Description:** Build the brand panel shown on the left side of auth pages (desktop only). Contains: SignalBrief logo (links to `/`), tagline, mini product visual (reuse `ProductVisual compact`), and trust line.
**Dependencies:** Requires T1 (AuthLayout)
**Estimated Complexity:** Small
**Files:**
- `src/components/auth/AuthBrandPanel.tsx` (create)
**Verification:**
- Component renders correctly in AuthLayout
- Logo links to `/`
- Product visual renders in compact mode
- Trust line shows correct copy
- Hidden on mobile (`hidden lg:flex`)

**AuthBrandPanel spec:**
```
Logo: "SignalBrief" — text-lg font-semibold tracking-tight text-foreground, mb-12, links to /
Tagline: "Clarity on what matters. Before the chase." — text-2xl lg:text-3xl font-bold tracking-tight, max-w-sm, mb-8
Product Visual: <ProductVisual compact /> — max-w-xs
Trust line: "50+ curated briefs · Free to follow · No credit card" — text-sm text-muted-foreground mt-8
```

---

**Task ID:** T3
**Title:** Create AuthFormCard component
**Description:** Build the shared form card wrapper used by both sign-in and sign-up pages. Handles: title, subtitle, form content slot, cross-link, and optional legal line. Also includes mobile-only logo.
**Dependencies:** Requires T1 (AuthLayout)
**Estimated Complexity:** Small
**Files:**
- `src/components/auth/AuthFormCard.tsx` (create)
**Verification:**
- Renders title, subtitle, content, cross-link
- Mobile logo shown only on `lg:hidden`
- Cross-link navigates correctly
- Legal line renders only when provided

**AuthFormCard spec:**
```tsx
interface AuthFormCardProps {
  title: string;           // "Create your account" | "Welcome back"
  subtitle: string;        // "Start receiving..." | "Sign in to..."
  crossLinkText: string;   // "Already have an account?" | "Don't have an account?"
  crossLinkLabel: string;  // "Sign in" | "Get started free"
  crossLinkHref: string;   // routes.signIn() | routes.signUp()
  legalLine?: boolean;     // true for sign-up only
  children: React.ReactNode;
}
```

---

**Task ID:** T4
**Title:** Implement custom sign-in page with Clerk Elements
**Description:** Replace the current `<SignIn />` widget with a custom form using Clerk Elements. Implements: OAuth ("Continue with Google"), divider, email field, password field with show/hide toggle, "Forgot password?" link, "Sign in" submit button. Page is `"use client"` since Clerk Elements requires client-side rendering.
**Dependencies:** Requires T1 (package), T2 (brand panel), T3 (form card)
**Estimated Complexity:** Medium
**Files:**
- `src/app/sign-in/[[...sign-in]]/page.tsx` (modify — complete rewrite)
**Verification:**
- "Continue with Google" triggers Clerk OAuth flow
- Email + password submission triggers Clerk auth
- Error messages display inline
- Loading state shows spinner + "Signing in..."
- "Forgot password?" triggers Clerk reset flow
- Cross-link to sign-up works
- Logo links to `/`
- `redirect_url` preserved across cross-link navigation
- Split-screen on desktop, single-column on mobile
- All touch targets ≥ 44px on mobile
- `pnpm tsc --noEmit` passes

**Clerk Elements structure:**
```tsx
<SignIn.Root>
  <SignIn.Step name="start">
    {/* OAuth: <Clerk.Connection name="google"> */}
    {/* Divider */}
    {/* Email: <Clerk.Field name="identifier"><Clerk.Input /></Clerk.Field> */}
    {/* Password: <Clerk.Field name="password"><Clerk.Input /></Clerk.Field> */}
    {/* Submit: <SignIn.Action submit> */}
  </SignIn.Step>
  <SignIn.Step name="verifications">
    {/* Handle MFA/email verification if enabled */}
  </SignIn.Step>
</SignIn.Root>
```

---

**Task ID:** T5
**Title:** Implement custom sign-up page with Clerk Elements
**Description:** Replace the current `<SignUp />` widget with a custom form using Clerk Elements. Implements: OAuth ("Continue with Google"), divider, email field, password field with show/hide toggle, "Get Started Free" submit button, legal line. Handles email verification step if Clerk requires it.
**Dependencies:** Requires T1 (package), T2 (brand panel), T3 (form card)
**Estimated Complexity:** Medium
**Files:**
- `src/app/sign-up/[[...sign-up]]/page.tsx` (modify — complete rewrite)
**Verification:**
- "Continue with Google" triggers Clerk OAuth flow
- Email + password submission triggers Clerk sign-up
- Error messages display inline
- Loading state shows spinner + "Creating account..."
- Legal line renders with Terms and Privacy Policy links
- Cross-link to sign-in works
- Logo links to `/`
- `redirect_url` preserved across cross-link navigation
- Split-screen on desktop, single-column on mobile
- All touch targets ≥ 44px on mobile
- `pnpm tsc --noEmit` passes

---

**Task ID:** T6
**Title:** Write unit tests for auth components
**Description:** Unit tests for AuthLayout, AuthBrandPanel, AuthFormCard. Test rendering behavior, responsive logic, link targets, and prop variations.
**Dependencies:** Requires T2, T3
**Estimated Complexity:** Small
**Files:**
- `src/components/auth/__tests__/AuthLayout.test.tsx` (create)
- `src/components/auth/__tests__/AuthBrandPanel.test.tsx` (create)
- `src/components/auth/__tests__/AuthFormCard.test.tsx` (create)
**Verification:**
- All tests pass
- Coverage >80% on auth components
- Tests verify: rendering, link targets, conditional rendering (legal line), mobile logo visibility

---

**Task ID:** T7
**Title:** E2E tests for auth pages — invoke /write-e2e skill
**Description:** E2E tests covering sign-in and sign-up page rendering, cross-link navigation, OAuth button presence, form field validation, and responsive behavior. The write-e2e skill will check flow coverage against user-flow-map.md and enforce gold standard patterns.
**Dependencies:** Requires T4, T5
**Estimated Complexity:** Medium
**Files:**
- Auth page components need `data-testid` attributes: `signin-loaded`, `signup-loaded`, `auth-brand-panel`, `auth-form-card`
- E2E test file(s) in `e2e/`
**Verification:**
- E2E tests pass on production build
- Tests cover: page load, form rendering, cross-link navigation, mobile responsive

**Note:** Actual Clerk auth flows (OAuth redirect, successful login) require Clerk testing tokens — these E2E tests are currently blocked per `e2e/README.md` Clerk migration status. The E2E tests should cover page rendering and navigation, not full auth completion.

---

## 6. Testing Strategy

### Unit Tests (Jest)

| Component | Key Test Cases |
|-----------|---------------|
| `AuthLayout` | Renders children, split-screen desktop layout, single-column mobile |
| `AuthBrandPanel` | Logo links to `/`, tagline renders, product visual renders, trust line copy |
| `AuthFormCard` | Title/subtitle render, cross-link href correct, legal line conditional, mobile logo visibility |

### E2E Tests (Playwright — via /write-e2e skill)

| Flow | Coverage |
|------|----------|
| Sign-in page loads | Page renders with form, OAuth button visible |
| Sign-up page loads | Page renders with form, OAuth button, legal line visible |
| Cross-link navigation | Sign-in → sign-up, sign-up → sign-in |
| Form validation | Empty submission shows errors |
| Responsive | Brand panel hidden on mobile, form centered |

### data-testid Requirements

| Component | testids |
|-----------|---------|
| Sign-in page | `signin-loading`, `signin-loaded`, `signin-error` |
| Sign-up page | `signup-loading`, `signup-loaded`, `signup-error` |
| AuthBrandPanel | `auth-brand-panel` |
| AuthFormCard | `auth-form-card` |

---

## 7. Migration & Rollout Plan

### Package Addition
1. `pnpm add @clerk/elements` — adds Clerk Elements headless primitives
2. No breaking changes to existing `@clerk/nextjs` usage

### Breaking Changes
**None.** This is a visual-only change:
- Same routes (`/sign-in`, `/sign-up`) with same catch-all structure
- Same Clerk auth logic (Clerk Elements uses same backend as `<SignIn />`)
- Same middleware behavior (no changes to `src/proxy.ts`)
- Same redirect behavior (Clerk handles post-auth redirects)

### Deployment Steps
1. Deploy with package update — pages render with new design immediately
2. No database migrations
3. No API changes
4. No feature flags needed (this is a direct replacement)

### Rollback Plan
- Revert to previous `<SignIn />` / `<SignUp />` components (the old 8-line files)
- Remove `@clerk/elements` from dependencies

---

## 8. Risk Assessment

### Technical Risks

| Risk | Severity | Mitigation |
|------|----------|------------|
| **Clerk Elements API compatibility** | Medium | Verify `@clerk/elements` is compatible with `@clerk/nextjs@6.37.4`. Check Clerk docs for required version pairing. |
| **OAuth flow differences** | Low | Clerk Elements uses same backend — OAuth flow should work identically. Test with real Google OAuth in development. |
| **Password reset flow** | Low | Clerk Elements handles "forgot password" via `<SignIn.Step name="reset-password">`. Implement this step or fall back to Clerk's hosted reset page. |
| **Email verification step** | Low | If Clerk requires email verification on sign-up, implement `<SignUp.Step name="verifications">` — plan includes this step. |
| **Clerk Elements SSR** | Medium | Clerk Elements requires client-side rendering (`"use client"`). The auth pages already have no server-side data needs, so this is compatible. |

### Mitigation Strategies
- **Prototype first:** T4 (sign-in page) should be implemented and manually tested before T5 (sign-up) to validate the Clerk Elements pattern
- **Fallback:** If Clerk Elements has issues, Clerk's `useSignIn()` / `useSignUp()` hooks are an alternative custom flow approach (more manual but fully supported)

---

## 9. Verification Checklist

### Code Quality
- [ ] All tasks completed
- [ ] TypeScript strict mode passes (`pnpm tsc --noEmit`)
- [ ] ESLint passes (`pnpm lint`)
- [ ] No hard-coded hex colors (OKLCH tokens only)
- [ ] No `any` types

### Visual Consistency
- [ ] Brand panel `bg-muted/30` with `border-r border-border/40`
- [ ] Logo `text-lg font-semibold tracking-tight` (matches MarketingHeader, OnboardingHeader)
- [ ] Tagline `text-2xl lg:text-3xl font-bold tracking-tight`
- [ ] Product visual uses `border-l-3 border-accent` accent bar pattern
- [ ] All form inputs use shadcn `Input` with `rounded-md`
- [ ] Submit buttons use `Button variant="default" size="lg"` with `rounded-lg`
- [ ] OAuth button uses `Button variant="outline" size="lg"`

### Functionality
- [ ] "Continue with Google" triggers Clerk OAuth flow
- [ ] Email + password submission triggers Clerk auth
- [ ] Error messages display inline below relevant field
- [ ] Loading states show spinner + gerund text
- [ ] "Forgot password?" triggers Clerk reset flow
- [ ] Cross-links navigate between `/sign-in` and `/sign-up`
- [ ] Logo links to `/` on both pages
- [ ] `redirect_url` preserved across cross-link navigation
- [ ] Successful sign-up redirects to `/onboarding`
- [ ] Successful sign-in redirects to `/briefs` (or `redirect_url`)
- [ ] Authenticated users hitting auth pages redirect to `/briefs`

### Responsive
- [ ] Desktop (≥1024px): split-screen, brand panel visible
- [ ] Tablet (768-1023px): single column, brand panel hidden, mobile logo
- [ ] Mobile (<768px): single column, `px-6 py-12`, 44px touch targets
- [ ] Form width constrained to `max-w-sm`

### Accessibility
- [ ] All form inputs have `<label>` elements
- [ ] Focus indicators visible (`ring-ring/50`)
- [ ] Touch targets ≥ 44px on mobile
- [ ] Contrast ≥ 4.5:1 for all text
- [ ] Password toggle has `aria-label`
- [ ] Error messages linked via `aria-describedby`
- [ ] Page titles set: "Sign In · SignalBrief", "Create Account · SignalBrief"

### Content
- [ ] Zero instances of "news," "AI-powered," "smart," "revolutionary," "empower"
- [ ] Sign-up CTA: "Get Started Free"
- [ ] Trust line: "50+ curated briefs · Free to follow · No credit card"
- [ ] "Sign in" (not "Log in")

### Testing
- [ ] Unit tests pass with >80% coverage on new components
- [ ] E2E tests cover page rendering and cross-link navigation
- [ ] `pnpm build` succeeds with no errors
