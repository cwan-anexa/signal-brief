# Engineering Implementation Plan: Marketing Footer Pages

**Version:** 1.0
**Date:** 2026-02-15
**Status:** Ready for Implementation
**Design Reference:** `docs/design/ux/marketing-pages-design.md`

---

## 1. Implementation Overview

Building three public marketing pages (Privacy Policy, Terms of Service, Contact) to complete the footer navigation and enable sales conversion.

**Summary:** Implement legal compliance pages (Privacy, Terms) with placeholder content and sales inquiry page (Contact) with shared layout component, form submission API, and email delivery.

**Key Technical Challenges:**
- Shared component design for legal pages (minimize maintenance drift)
- Contact form server-side validation + email delivery
- URL parameter pre-selection for Business tier CTA
- SEO optimization for public legal pages

**Dependencies on Existing Systems:**
- Marketing layout (`MarketingHeader` + `Footer`)
- Resend email client (already configured)
- Supabase auth for authenticated user pre-fill

**New Capabilities Required:**
- RadioGroup component (shadcn/ui) for inquiry type selector
- Contact form submission API endpoint
- Email delivery to support team

**Legal Content Note:** Privacy Policy and Terms of Service will use **placeholder legal content** with disclaimer banner. Final legal content is in progress and will be updated post-launch by legal team.

---

## 2. Architecture & Data Model

### Database Changes

**No new tables required.** Contact form submissions are transient (email-only, no database storage).

**Rationale:** Contact forms are low-volume (<100/day estimated). Email delivery to support@ is sufficient. Future enhancement could add `contact_submissions` table for analytics.

### API Changes

**New Endpoints:**

| Endpoint | Method | Purpose | Request Schema | Response Schema |
|----------|--------|---------|----------------|-----------------|
| `/api/contact` | POST | Submit contact form | Zod schema (see below) | API envelope (success/error) |

**Contact Form Request Schema (Zod):**
```typescript
// src/contracts/contact.ts
export const ContactFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Valid email required"),
  company: z.string().max(100).optional(),
  inquiry_type: z.enum([
    "business_plan",
    "general_question",
    "feature_request",
    "other",
  ]),
  message: z.string().min(10, "Message must be at least 10 characters").max(5000),
});

export type ContactFormData = z.infer<typeof ContactFormSchema>;
```

**Response Schema:** Standard API envelope (success: true with requestId, or error with code/message)

**Reused Endpoints:** None - this is net-new functionality

### Component Hierarchy

**New Components:**

```
src/components/marketing/
├── LegalPageLayout.tsx          # Shared wrapper for Privacy + Terms
│   ├── Props: structuralLabel, title, lastUpdated, effectiveDate?,
│   │         sections[], contactEmail, children
│   └── Renders: Structural label, title, dates, TOC, content, contact footer
├── Footer.tsx (MODIFY)           # Add Contact link, rename Legal → Company
└── MarketingHeader.tsx (REUSE)   # No changes needed

src/app/(marketing)/
├── privacy/
│   └── page.tsx                  # Privacy Policy content (uses LegalPageLayout)
├── terms/
│   └── page.tsx                  # Terms of Service content (uses LegalPageLayout)
└── contact/
    ├── page.tsx                  # Contact form container (Server Component)
    └── ContactForm.tsx           # Client component for form interactivity

src/app/api/contact/
└── route.ts                      # POST handler for form submission
```

**Modified Components:**
- `src/components/marketing/Footer.tsx` - Add Contact link to Company column

**Reused Components:**
- `Input` (shadcn/ui) - Name, Email, Company fields
- `Textarea` (shadcn/ui) - Message field
- `Button` (shadcn/ui) - Submit button
- `Label` (shadcn/ui) - Form labels
- `Alert` (shadcn/ui) - Error/success messages
- `Card` (shadcn/ui) - Form container
- `RadioGroup` (shadcn/ui) - **NEEDS INSTALLATION** - Inquiry type selector

### State Management

**Client State:**
- Contact form: `useState` for form fields, loading, success, error states
- URL parameter detection: `useSearchParams` for `?type=business` pre-selection
- Form validation: Client-side HTML5 validation (`required`, `type="email"`)

**Server State:**
- User authentication: Server Component checks session for pre-fill
- API response: Server validates, sends email, returns envelope

**Caching Strategy:** None needed (static public pages, no dynamic data fetching)

### Repository & Actor Pattern Compliance

**Repository Layer:** Not applicable - no database operations for contact form

**Actor-Based Services:** Not applicable - no business logic services needed

**Provider Abstraction:**
- Email delivery uses existing Resend client abstraction (`src/lib/email/client.ts`)
- No new provider dependencies

**Compliance Assessment:** ✅ No database operations to abstract, email client already abstracted

---

## 3. Code Reuse Analysis

### Existing APIs to Reuse
- **None** - Contact form submission is net-new functionality
- No existing endpoints can be extended for this use case

### Existing Components to Reuse
- ✅ `Input` - Text inputs (Name, Email, Company)
- ✅ `Textarea` - Message field
- ✅ `Button` - Submit button, loading states
- ✅ `Label` - Form labels
- ✅ `Alert` - Error/success messages
- ✅ `Card` - Form card container
- ✅ `MarketingHeader` - Header navigation
- ✅ `Footer` - Footer (needs modification only)
- ❌ `RadioGroup` - **NOT INSTALLED** - needs `pnpm dlx shadcn@latest add radio-group`

### Existing Repositories to Extend
- **None** - No database operations needed
- Contact form sends email only (transient data)

### Existing Patterns to Follow

**Auth Pattern:**
- Server Component gets user session via `createServerClient()`
- Pre-fill email field if authenticated (same pattern as pricing page)

**Form Pattern:**
- Client component with useState for form state
- Server-side validation with Zod (same pattern as existing API routes)
- API envelope response (same as digest generation, tracker CRUD)

**Email Pattern:**
- Use existing Resend client (`src/lib/email/client.ts`)
- Follow existing email template pattern (`src/lib/email/templates/daily-digest.tsx`)

**Error Handling:**
- API route validates with Zod, returns error envelope
- Client shows `Alert variant="destructive"` on error
- Follow existing error handling in `/api/digest/generate`

### What's Net-New (Justification)

**Legal Page Layout Component (`LegalPageLayout.tsx`):**
- **Why new:** No existing reusable layout for TOC-based legal documents
- **Why not extend:** Marketing layout is too generic; legal pages have specific TOC/anchor link requirements
- **Benefit:** DRY - single source of truth for Privacy + Terms styling

**Contact Form Component (`ContactForm.tsx`):**
- **Why new:** No existing form components in marketing context
- **Why not extend:** Auth forms (login/signup) have different validation/flow
- **Benefit:** Encapsulates form state, validation, submission logic

**Contact API Endpoint (`/api/contact/route.ts`):**
- **Why new:** No existing email-only submission endpoint
- **Why not extend:** Not related to trackers, digests, or user management
- **Benefit:** Clear separation of concerns

---

## 4. Database Performance Assessment

### New Queries
**None** - No database queries added by these pages.

**Contact Form Flow:**
1. Optional: Fetch user session (already cached by Supabase client)
2. Send email via Resend API (external service, not database)

### Query Complexity
**N/A** - No database operations

### Index Requirements
**None** - No new columns or queries

### N+1 Query Risks
**None** - No database operations

### Schema Optimization Opportunities
**Future Enhancement (Not for MVP):**

If contact form volume increases (>1000/month), consider adding `contact_submissions` table:
```sql
CREATE TABLE contact_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users (nullable for anonymous),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  inquiry_type TEXT NOT NULL,
  message TEXT NOT NULL,
  email_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_contact_submissions_created_at ON contact_submissions(created_at DESC);
CREATE INDEX idx_contact_submissions_user_id ON contact_submissions(user_id) WHERE user_id IS NOT NULL;
```

**Benefits:**
- Analytics on inquiry volume/types
- Audit trail for sales follow-up
- Retry failed email deliveries

**Decision:** Defer to post-MVP unless product team requests analytics

### Cost Estimate
**Low** - No database load impact. Email API calls only (~$0.001/email via Resend).

---

## 5. Workstream Breakdown

### Dependency Graph
```
[T1, T2] → [T3, T4, T5] → T6 → [T7, T8, T9] → T10
```
- T1-T2 (parallel): Foundation setup
- T3-T5 (parallel): Page implementations (after RadioGroup installed)
- T6: Footer update (after legal pages exist to link to)
- T7-T9 (parallel): Contact form components + API
- T10: E2E tests (after all pages implemented)

### Tasks

**Task ID**: T1
**Title**: Install RadioGroup shadcn/ui component
**Description**: Run `pnpm dlx shadcn@latest add radio-group` to add RadioGroup component for inquiry type selector on contact page
**Dependencies**: None
**Estimated Complexity**: Small
**Files**:
  - `src/components/ui/radio-group.tsx` (created by shadcn CLI)
**Verification**: Component file exists and exports RadioGroup, RadioGroupItem

---

**Task ID**: T2
**Title**: Create contact form Zod schema and types
**Description**: Define `ContactFormSchema` with validation rules (name required max 100, email valid format, company optional max 100, inquiry_type enum, message min 10 max 5000). Export TypeScript type `ContactFormData`. Follow existing pattern in `src/contracts/digest.ts`
**Dependencies**: None
**Estimated Complexity**: Small
**Files**:
  - `src/contracts/contact.ts` (create)
  - `src/contracts/contact.test.ts` (create - unit tests for schema validation)
**Verification**: Unit tests pass, schema validates valid/invalid inputs correctly

---

**Task ID**: T3
**Title**: Create LegalPageLayout shared component
**Description**: Build reusable wrapper component for legal pages with props (structuralLabel, title, lastUpdated, effectiveDate?, sections[], contactEmail, children). Renders structural label, page title, date metadata, inline TOC with anchor links, content area (children), and contact footer. Follow design specs from design doc (typography, spacing, TOC container styling). Include disclaimer banner for placeholder content: "⚠️ This is placeholder legal content. Final terms will be provided by legal counsel."
**Dependencies**: None
**Estimated Complexity**: Medium
**Files**:
  - `src/components/marketing/LegalPageLayout.tsx` (create)
  - `src/components/marketing/__tests__/LegalPageLayout.test.tsx` (create - unit tests)
**Verification**: Component renders all props correctly, TOC links scroll to anchors, disclaimer banner shows, tests pass

---

**Task ID**: T4
**Title**: Implement Privacy Policy page with placeholder content
**Description**: Create Privacy Policy page using LegalPageLayout component. Include 9 sections with placeholder legal content (Information We Collect, How We Use, Data Sharing, Retention, Rights, Cookies, Security, Changes, Contact). Use plain language summaries per NN/g pattern. Add `data-testid="privacy-loaded"` for E2E tests. Set lastUpdated to implementation date. Contact email: `support@anexalabs.ai`
**Dependencies**: T3 (LegalPageLayout component)
**Estimated Complexity**: Medium
**Files**:
  - `src/app/(marketing)/privacy/page.tsx` (create)
**Verification**: Page renders, TOC links work, all 9 sections present, placeholder disclaimer visible, data-testid exists

---

**Task ID**: T5
**Title**: Implement Terms of Service page with placeholder content
**Description**: Create Terms of Service page using LegalPageLayout component. Include 13 sections with placeholder legal content (Acceptance, Description, Registration, Billing, Free Tier, Acceptable Use, IP, Disclaimers, Liability, Termination, Governing Law, Changes, Contact). Show both lastUpdated and effectiveDate (same date as implementation date). Add `data-testid="terms-loaded"` for E2E tests. Contact email: `support@anexalabs.ai`
**Dependencies**: T3 (LegalPageLayout component)
**Estimated Complexity**: Medium
**Files**:
  - `src/app/(marketing)/terms/page.tsx` (create)
**Verification**: Page renders, TOC links work, all 13 sections present, placeholder disclaimer visible, both dates shown, data-testid exists

---

**Task ID**: T6
**Title**: Update Footer component
**Description**: Modify existing Footer component to add Contact link and rename "Legal" column to "Company". Update structure: Column 1 (Branding), Column 2 (Product: Explore, Pricing), Column 3 (Company: Contact, Privacy Policy, Terms of Service). Maintain existing styling. Update unit tests
**Dependencies**: T4, T5 (legal pages exist to link to)
**Estimated Complexity**: Small
**Files**:
  - `src/components/marketing/Footer.tsx` (modify)
  - `src/components/marketing/__tests__/Footer.test.tsx` (modify - update assertions)
**Verification**: Footer shows 3 columns, Company column has Contact + Privacy + Terms links, unit tests pass

---

**Task ID**: T7
**Title**: Create contact form email template
**Description**: Build React Email template for contact form submissions. Include: sender info (name, email, company), inquiry type, message text. Follow existing email template pattern in `src/lib/email/templates/daily-digest.tsx`. Use simple text-based layout (no complex HTML needed for internal emails). Email sent to: `support@anexalabs.ai`
**Dependencies**: None
**Estimated Complexity**: Small
**Files**:
  - `src/lib/email/templates/contact-submission.tsx` (create)
**Verification**: Template renders with sample data, includes all form fields, recipient is support@anexalabs.ai

---

**Task ID**: T8
**Title**: Build ContactForm client component
**Description**: Create client component with form state (fields, loading, success, error), URL parameter detection (`useSearchParams` for `?type=business` to pre-select radio), form submission handler (POST to `/api/contact`), client-side HTML5 validation, success/error state rendering. Pre-fill email if authenticated. Add `data-testid="contact-form-loaded"` for E2E. Follow design specs (4 fields + radio, validation, loading/success states). Use RadioGroup for inquiry type
**Dependencies**: T1 (RadioGroup component), T2 (Zod schema)
**Estimated Complexity**: Medium
**Files**:
  - `src/app/(marketing)/contact/ContactForm.tsx` (create)
  - `src/app/(marketing)/contact/__tests__/ContactForm.test.tsx` (create - unit tests)
**Verification**: Form renders, pre-selection works, validation works, loading/success states display, unit tests pass

---

**Task ID**: T9
**Title**: Implement contact page container and API endpoint
**Description**: Create Server Component page container (fetches user session for pre-fill), create API route handler (validates with Zod, sends email via Resend, returns API envelope). API endpoint: POST `/api/contact` - validate request body, render email template, send via Resend to `support@anexalabs.ai`, return success/error envelope. Follow existing API route pattern
**Dependencies**: T2 (Zod schema), T7 (email template), T8 (ContactForm component)
**Estimated Complexity**: Medium
**Files**:
  - `src/app/(marketing)/contact/page.tsx` (create)
  - `src/app/api/contact/route.ts` (create)
  - `src/app/api/contact/__tests__/route.test.ts` (create - unit tests)
**Verification**: Page loads, authenticated users see pre-filled email, API endpoint validates input, email sends successfully to support@anexalabs.ai, unit tests pass

---

**Task ID**: T10
**Title**: Write E2E tests for marketing pages
**Description**: Create Playwright E2E tests covering: Privacy page loads (TOC navigation works), Terms page loads (TOC navigation works), Contact form submission (anonymous + authenticated, validation, success state, URL pre-selection). Follow gold standard pattern (data-testid + waitForComponentLoad). Use existing fixtures (`authenticatedUser` for auth tests)
**Dependencies**: T4, T5, T9 (all pages implemented)
**Estimated Complexity**: Medium
**Files**:
  - `e2e/marketing-pages.spec.ts` (create)
**Verification**: All E2E tests pass (privacy loads, terms loads, contact form submits, validation works, pre-selection works)

---

## 6. Testing Strategy

### Unit Tests

**Coverage Target:** >80% on new code

**What Needs Coverage:**

1. **Contact Form Schema (`src/contracts/contact.test.ts`):**
   - Valid inputs pass validation
   - Invalid inputs fail with correct error messages
   - Edge cases: max lengths, email format, optional company field

2. **LegalPageLayout Component (`src/components/marketing/__tests__/LegalPageLayout.test.tsx`):**
   - Renders all props correctly
   - TOC links generate correct href anchors
   - Optional effectiveDate shows/hides appropriately
   - Children content renders in correct slot
   - Disclaimer banner visible for placeholder content

3. **ContactForm Component (`src/app/(marketing)/contact/__tests__/ContactForm.test.tsx`):**
   - Form fields render correctly
   - URL parameter pre-selection works (`?type=business`)
   - Form validation triggers on submit
   - Loading state shows on submission
   - Success state shows after successful submission
   - Error state shows on API error
   - Pre-fill email for authenticated users

4. **Contact API Route (`src/app/api/contact/__tests__/route.test.ts`):**
   - Valid request body returns success envelope
   - Invalid request body returns validation error
   - Email sends via Resend (mock Resend client)
   - Email sent to correct address (support@anexalabs.ai)
   - Request ID included in response

5. **Footer Component (`src/components/marketing/__tests__/Footer.test.tsx`):**
   - Update existing tests to verify Contact link exists
   - Verify "Company" column header (not "Legal")
   - Verify all 3 links in Company column

**Pattern:** Follow existing test patterns (`*.test.ts`, `*.test.tsx`)

**Assertions:** Happy path + edge cases + error handling

**Mocking:**
- Mock Resend client in API route tests (no real emails sent)
- Mock `useSearchParams` in ContactForm tests
- Mock Supabase auth in page tests

### E2E Tests (Gold Standard - REQUIRED)

**Reference:** `e2e/README.md`

**Pattern:** Use `data-testid` + `waitForComponentLoad()` for deterministic tests

**Coverage:**

**File:** `e2e/marketing-pages.spec.ts`

**Test Cases:**

1. **Privacy Policy Page:**
   ```typescript
   test("should load privacy policy page", async ({ page }) => {
     await page.goto("/privacy");
     await waitForComponentLoad(page, "privacy"); // ✅ GOLD STANDARD

     // Verify structural elements
     await expect(page.getByText("Privacy Policy")).toBeVisible();
     await expect(page.getByText("PRIVACY POLICY")).toBeVisible(); // structural label
     await expect(page.getByText("Last updated:")).toBeVisible();

     // Verify disclaimer banner
     await expect(page.getByText(/placeholder legal content/i)).toBeVisible();

     // Verify TOC exists
     await expect(page.getByText("ON THIS PAGE")).toBeVisible();

     // Test TOC navigation
     await page.getByRole("link", { name: "Your Rights" }).click();
     await expect(page.locator("#your-rights")).toBeInViewport();
   });
   ```

2. **Terms of Service Page:**
   ```typescript
   test("should load terms of service page", async ({ page }) => {
     await page.goto("/terms");
     await waitForComponentLoad(page, "terms"); // ✅ GOLD STANDARD

     // Verify both dates shown
     await expect(page.getByText("Last updated:")).toBeVisible();
     await expect(page.getByText("Effective:")).toBeVisible();

     // Verify disclaimer banner
     await expect(page.getByText(/placeholder legal content/i)).toBeVisible();

     // Test TOC navigation
     await page.getByRole("link", { name: "Governing Law" }).click();
     await expect(page.locator("#governing-law")).toBeInViewport();
   });
   ```

3. **Contact Form - Anonymous User:**
   ```typescript
   test("should submit contact form as anonymous user", async ({ page }) => {
     await page.goto("/contact");
     await waitForComponentLoad(page, "contact-form"); // ✅ GOLD STANDARD

     // Fill form
     await page.fill('input[name="name"]', "Jane Doe");
     await page.fill('input[name="email"]', "jane@example.com");
     await page.fill('input[name="company"]', "Acme Corp");
     await page.getByLabel("General question").check();
     await page.fill('textarea[name="message"]', "This is a test inquiry message");

     // Submit
     await page.getByRole("button", { name: "Send message" }).click();

     // Verify success state
     await expect(page.getByText("Message sent")).toBeVisible();
     await expect(page.getByText("Check your inbox at jane@example.com")).toBeVisible();
   });
   ```

4. **Contact Form - Authenticated User Pre-fill:**
   ```typescript
   test("should pre-fill email for authenticated user", async ({
     page,
     authenticatedUser
   }) => {
     await page.goto("/contact");
     await waitForComponentLoad(page, "contact-form");

     // Verify email is pre-filled
     const emailInput = page.locator('input[name="email"]');
     await expect(emailInput).toHaveValue(authenticatedUser.email);
   });
   ```

5. **Contact Form - URL Pre-selection:**
   ```typescript
   test("should pre-select inquiry type from URL parameter", async ({ page }) => {
     await page.goto("/contact?type=business");
     await waitForComponentLoad(page, "contact-form");

     // Verify "Business plan inquiry" is pre-selected
     const businessRadio = page.getByLabel("Business plan inquiry");
     await expect(businessRadio).toBeChecked();
   });
   ```

6. **Contact Form - Validation:**
   ```typescript
   test("should show validation errors", async ({ page }) => {
     await page.goto("/contact");
     await waitForComponentLoad(page, "contact-form");

     // Submit without filling required fields
     await page.getByRole("button", { name: "Send message" }).click();

     // Verify HTML5 validation triggers (browser built-in)
     const nameInput = page.locator('input[name="name"]');
     await expect(nameInput).toHaveAttribute("required");
   });
   ```

**Component `data-testid` Requirements:**

**Privacy Page:**
```typescript
<div data-testid="privacy-loaded">...</div>
```

**Terms Page:**
```typescript
<div data-testid="terms-loaded">...</div>
```

**Contact Form:**
```typescript
// ContactForm.tsx
if (loading) return <div data-testid="contact-form-loading">...</div>;
if (success) return <div data-testid="contact-form-success">...</div>;
return <div data-testid="contact-form-loaded">...</div>;
```

**Execution:** Run against production build (`pnpm build && pnpm start`)

**Fixtures:** Use existing `authenticatedUser` fixture for authenticated user tests

### Test Data

**Fixtures:**
- Test user with authenticated session (existing `authenticatedUser` fixture)
- Sample contact form data (valid/invalid cases)

**Mocks:**
- Resend email client (no real emails sent in tests)
- Supabase auth (controlled test user)

**Cleanup:** No database cleanup needed (no data persisted)

---

## 7. Migration & Rollout Plan

### Database Migrations
**None required** - No schema changes

### Feature Flags
**Not needed** - Pages are net-new, no phased rollout required

### Breaking Changes
**None** - Net-new pages, no existing functionality modified except Footer (non-breaking link addition)

### Deployment Steps

1. **Deploy Code:**
   - Merge PR to main
   - Deploy to production (automatic via CI/CD)

2. **Verify Deployment:**
   - Check `/privacy` loads correctly (placeholder disclaimer visible)
   - Check `/terms` loads correctly (placeholder disclaimer visible)
   - Check `/contact` loads correctly
   - Submit test contact form (verify email received at support@anexalabs.ai)

3. **Smoke Tests:**
   - Footer links work (Privacy, Terms, Contact)
   - TOC navigation works on legal pages
   - Contact form submits successfully

4. **Rollback Plan:**
   - Revert PR if critical issue found
   - No database rollback needed (no schema changes)

---

## 8. Risk Assessment

### Technical Risks

**Performance:**
- **Risk:** Email delivery latency blocking form submission
- **Mitigation:** Resend API is fast (<500ms typical). If issue arises, consider async job queue (Inngest)

**Complexity:**
- **Risk:** Legal content accuracy (placeholder content not GDPR/CCPA compliant)
- **Mitigation:** Placeholder disclaimer banner clearly states "Final terms will be provided by legal counsel." Legal team provides final content post-launch as separate work item

**Integration:**
- **Risk:** Resend API failures causing lost contact submissions
- **Mitigation:** API returns error envelope, user sees error message, can retry or use email fallback (support@anexalabs.ai direct email link)

**Security:**
- **Risk:** Spam submissions via contact form
- **Mitigation:** Client-side HTML5 validation (basic), server-side Zod validation. Future: add CAPTCHA if spam volume increases

### Mitigation Strategies

**Performance:**
- Monitor Resend API latency (Sentry performance tracking)
- If >2s latency detected, add background job queue

**Complexity:**
- Placeholder disclaimer banner on legal pages (high visibility)
- Legal team provides final content as post-implementation task
- Last updated dates set to implementation date, will be updated when final legal content added

**Integration:**
- Log all Resend API errors to Sentry
- Show user-friendly error message with email fallback: "Please try again or email us directly at support@anexalabs.ai"

**Security:**
- Rate limiting on contact form API endpoint (10 submissions/hour per IP) - add if spam detected
- Server-side validation with Zod prevents malicious input

---

## 9. Verification Checklist

### Code Quality
- [ ] All tasks completed and merged (T1-T10)
- [ ] Support email correctly set to `support@anexalabs.ai` (no hardcoded values, use constant or env var)
- [ ] TypeScript strict mode passes (no `any` types)
- [ ] ESLint passes with no warnings
- [ ] Contact form uses proper form semantics (`<form>`, `<label>`, `htmlFor`)

### Testing
- [ ] Unit test coverage >80% on new code
- [ ] E2E tests cover critical flows (privacy loads, terms loads, contact submits)
- [ ] All tests passing locally and in CI
- [ ] Contact form validation tested (required fields, email format, max lengths)
- [ ] URL pre-selection tested (`?type=business`)
- [ ] Authenticated user pre-fill tested
- [ ] Email recipient verified in tests (support@anexalabs.ai)

### Legal Pages
- [ ] Privacy Policy has 9 sections per design doc (placeholder content)
- [ ] Terms of Service has 13 sections per design doc (placeholder content)
- [ ] Placeholder disclaimer banner visible on both pages
- [ ] TOC links scroll to correct section anchors
- [ ] `scroll-mt-20` offset works (no overlap with sticky header)
- [ ] Plain language summaries at top of each section (even for placeholder)
- [ ] Contact email at bottom of legal pages (support@anexalabs.ai)
- [ ] Last updated dates set to implementation date
- [ ] Terms shows both lastUpdated and effectiveDate (same date)

### Contact Page
- [ ] Form card styling matches design (border, rounded, bg-card, padding)
- [ ] 4 input fields + RadioGroup render correctly
- [ ] RadioGroup has 4 options (Business plan, General, Feature request, Other)
- [ ] Required fields marked with red asterisk
- [ ] Submit button text: "Send message" (not "Submit")
- [ ] Loading state shows spinner + "Sending..." text
- [ ] Success state shows checkmark + confirmation message
- [ ] Success state echoes submitted email back
- [ ] Error state shows Alert variant="destructive"
- [ ] Email fallback link present (support@anexalabs.ai)
- [ ] URL parameter pre-selection works (`?type=business`)
- [ ] Authenticated users see pre-filled email

### Footer
- [ ] Footer has 3 columns (Branding, Product, Company)
- [ ] Company column has 3 links (Contact, Privacy Policy, Terms of Service)
- [ ] "Company" column header (not "Legal")
- [ ] All footer links work (no 404s)

### Security
- [ ] No new security vulnerabilities introduced
- [ ] Input validation on contact form (Zod schema on server)
- [ ] No exposed secrets or API keys (Resend key in env var)
- [ ] Email content sanitized (no XSS risk from user input)
- [ ] No SQL injection risk (no database operations)

### Performance
- [ ] Contact form submission <2s latency (Resend API)
- [ ] Legal pages load <1s (static content)
- [ ] No memory leaks (React component cleanup)
- [ ] No unnecessary re-renders (React.memo where appropriate)

### Accessibility
- [ ] All links have visible focus indicators (keyboard navigation)
- [ ] TOC links meet 44px touch target on mobile
- [ ] Contact form labels associated with inputs (`htmlFor`)
- [ ] Required fields announced by screen readers
- [ ] RadioGroup navigable with arrow keys
- [ ] Submit button meets 44px touch target (size="lg")
- [ ] Tab order logical (header → TOC/form → content → footer)

### SEO & Metadata
- [ ] Privacy page has `metadata` export (title, description)
- [ ] Terms page has `metadata` export (title, description)
- [ ] Contact page has `metadata` export (title, description)
- [ ] All pages have semantic HTML (`<h1>`, `<h2>`, `<main>`)

### Documentation
- [ ] Code comments for complex logic (email template rendering, URL pre-selection)
- [ ] API route documented (purpose, request/response schemas)
- [ ] README updated (if applicable - probably not needed for these pages)

### Content Accuracy
- [ ] Privacy Policy placeholder content includes all 9 sections
- [ ] Terms placeholder content includes all 13 sections
- [ ] Disclaimer banner clearly states placeholder status
- [ ] Contact page response time accurate ("within one business day")
- [ ] Support email correct and monitored (support@anexalabs.ai)
- [ ] Copyright year: 2026
- [ ] Last updated dates: implementation date (to be updated with final legal content)

---

## Post-Implementation Next Steps

### 1. Resend Email Configuration (REQUIRED BEFORE LAUNCH)

**Current Status:** Resend client code exists, API key configured

**Required Actions:**
1. **Verify Sender Domain:**
   - Add `anexalabs.ai` domain to Resend
   - Configure DNS records (SPF, DKIM, DMARC)
   - Verify domain ownership in Resend dashboard

2. **Configure Support Email:**
   - Add `support@anexalabs.ai` as verified sender in Resend
   - Test email delivery to support@ inbox
   - Ensure support team monitors this inbox

3. **Test Email Deliverability:**
   - Submit test contact form
   - Verify email arrives at support@anexalabs.ai
   - Check email doesn't land in spam
   - Verify email content renders correctly

4. **Environment Variables:**
   - Update `RESEND_FROM` env var to `support@anexalabs.ai` (or `noreply@anexalabs.ai` for automated emails)
   - Verify `RESEND_API_KEY` is production key (not test key)

**Verification:**
- [ ] Domain verified in Resend dashboard
- [ ] SPF/DKIM/DMARC records configured
- [ ] Test email delivered successfully
- [ ] Email passes spam filters
- [ ] Support team receiving emails

**Blocker:** Contact form cannot launch until Resend is fully configured

---

### 2. Legal Content Finalization (REQUIRED BEFORE PUBLIC LAUNCH)

**Current Status:** Placeholder legal content with disclaimer banner

**Required Actions:**
1. **Legal Team Review:**
   - Provide Privacy Policy draft to legal counsel
   - Provide Terms of Service draft to legal counsel
   - Request GDPR/CCPA compliance review

2. **Content Updates:**
   - Replace placeholder content with legal-approved text
   - Remove disclaimer banner from LegalPageLayout
   - Update `lastUpdated` dates to legal approval date
   - Update `effectiveDate` (Terms) to go-live date

3. **Final Review:**
   - Legal team signs off on final content
   - Verify all data practices accurately reflected (Stripe, Resend, PostHog, Sentry)
   - Verify tier limits match implementation (free vs paid)

**Verification:**
- [ ] Legal team approved Privacy Policy
- [ ] Legal team approved Terms of Service
- [ ] Placeholder disclaimer removed
- [ ] Dates updated to approval/effective dates
- [ ] Content matches actual product practices

**Blocker:** Public launch should not occur without legal-approved content (placeholder OK for beta/internal testing)

---

### 3. Optional Enhancements (Post-MVP)

**Phase 2 Features:**

1. **CAPTCHA Integration** (if spam detected)
   - Recommend: Cloudflare Turnstile (free, privacy-focused)
   - Alternative: Google reCAPTCHA v3
   - Trigger: >10 spam submissions per week

2. **Contact Submissions Database** (if analytics needed)
   - Add `contact_submissions` table (schema in section 4)
   - Benefits: inquiry volume tracking, sales funnel analytics
   - Trigger: Product team requests contact form analytics

3. **Auto-Responder Email** (improve user experience)
   - Send confirmation email to submitter: "We received your message, we'll respond within 1 business day"
   - Reduces anxiety, sets expectations
   - Trigger: Support team requests (reduces "did my message send?" follow-ups)

4. **CRM Integration** (sales workflow)
   - Send contact submissions to HubSpot, Salesforce, or similar
   - Enables sales team follow-up workflows
   - Trigger: Sales team requests integration

5. **Contact Form A/B Testing** (conversion optimization)
   - Test field variations (fewer fields, different copy)
   - Test inquiry type options
   - Trigger: Marketing team requests optimization

**Defer to product team for prioritization**

---

### 4. Monitoring & Maintenance

**Weekly Monitoring:**
- [ ] Check support@anexalabs.ai inbox for contact submissions
- [ ] Monitor Resend deliverability metrics (open rate, bounce rate)
- [ ] Check Sentry for contact form API errors

**Monthly Review:**
- [ ] Review contact submission volume
- [ ] Identify most common inquiry types
- [ ] Assess need for CAPTCHA (spam volume)
- [ ] Update legal content if data practices change

**Annual Maintenance:**
- [ ] Update copyright year in footer (2027, 2028, etc.)
- [ ] Review and update legal content with counsel
- [ ] Update `lastUpdated` dates on legal pages

---

## Additional Notes

### Support Email Configuration

**Email:** `support@anexalabs.ai`

**Required Setup:**
1. Ensure email inbox exists and is monitored
2. Configure Resend with verified sender (see Post-Implementation step 1)
3. Test deliverability before launch

**Email Volume Estimate:** <100 submissions/month initially

---

### Legal Content Placeholder Strategy

**Placeholder Disclaimer Banner:**
```
⚠️ PLACEHOLDER LEGAL CONTENT

This Privacy Policy / Terms of Service contains placeholder content for development purposes.
Final legal content will be provided by legal counsel before public launch.

For questions, contact: support@anexalabs.ai
```

**Banner Styling:**
- `bg-yellow-50 border-yellow-200 text-yellow-800` (warning colors)
- Top of page, above content
- High visibility to prevent confusion

**Removal Trigger:** Legal team provides final approved content

---

### Contact Form Volume Scaling

**Expected Volume:** <100 submissions/month initially

**Scaling Triggers:**
- **1000+/month:** Add CAPTCHA to prevent spam
- **5000+/month:** Consider database storage for analytics
- **10,000+/month:** Consider dedicated CRM integration

---

### Key Learnings & Patterns

**Reusable Legal Page Pattern:**
- `LegalPageLayout` component can be extended for future legal pages (Cookie Policy, Acceptable Use Policy, etc.)
- TOC + anchor link pattern works for any long-form reading content
- Placeholder disclaimer pattern reusable for any work-in-progress content

**Contact Form Pattern:**
- URL parameter pre-selection pattern (`?type=business`) reusable for other forms
- Email fallback UX (direct email link) is best practice for all forms
- Success state with echoed email builds trust

**Email Delivery Pattern:**
- Resend client abstraction makes provider switching easy (could swap to SendGrid, Postmark, etc.)
- Email template as React component (type-safe, testable)

---

## Success Criteria

**Launch Ready When:**
- ✅ All tasks T1-T10 completed
- ✅ All tests passing (unit + E2E)
- ✅ Resend email configuration complete (support@anexalabs.ai verified)
- ⚠️ Legal content: Placeholder OK for beta, final content required for public launch
- ✅ Footer links work (Privacy, Terms, Contact)
- ✅ Contact form submits successfully
- ✅ Email delivered to support inbox

**Definition of Done:**
- All verification checklist items checked
- Post-implementation next steps documented
- Legal team notified of placeholder content status
- Support team notified of new contact form
