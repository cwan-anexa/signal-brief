# Product Requirements Document: AI Intelligence Briefing (MVP)

**Date:** January 23, 2026
**Status:** Draft for Review
**Owner:** Product / Engineering
**Version:** 2.0

---

## Document Overview

This PRD defines the product requirements for AI Intelligence Briefing MVP. It covers user personas, journeys, features, success metrics, and prioritization.

### Related Documents
- [Technical Design Document](../tdd/ai_intelligence_briefing_tdd_mvp.md) - Implementation details
- [UX Design](../../design/ux/ai_intelligence_briefing_ux_design_mvp.md) - User experience specifications
- [Microcopy Guide](../../content/copywriting/ai_intelligence_briefing_microcopy_mvp.md) - UI text guidelines

---

## 1. Executive Summary

AI Intelligence Briefing is a business intelligence tool that delivers personalized, AI-generated briefs to professionals and small businesses. Users define what they want to monitor in plain language, and the system delivers scheduled, consolidated briefs that answer:

- **What changed?** - Recent developments and news
- **Why it matters** - Business impact analysis
- **What to do next** - Lightweight suggestions
- **Where it came from** - Source citations for trust

### Value Proposition
> "Your daily business intelligence brief - tailored to what you care about - without the reading."

---

## 2. Problem Statement

### User Pain Points

**For Business Owners:**
- Information is scattered across news sites, press releases, blogs, and social media
- Hours spent scanning headlines to find relevant updates
- Generic news aggregators deliver noise, not signal
- Enterprise intelligence tools are expensive and complex

**For Professionals (Sales, BD, Consultants):**
- Need to monitor multiple accounts/competitors efficiently
- Research is repetitive and time-consuming
- Difficulty staying current without dedicated research staff
- Hard to share insights with teams quickly

### Market Opportunity
- Small businesses lack access to competitive intelligence tools
- Professionals need efficient ways to stay informed
- AI enables personalized, on-demand briefings at low cost

---

## 3. Target Users

### Persona A: Local SMB Owner/Operator

| Attribute | Description |
|-----------|-------------|
| **Title** | Small business owner (dental clinic, restaurant, retail) |
| **Tech Literacy** | Low - prefers simple tools |
| **Primary Channel** | Email |
| **Job to be Done** | "Tell me what's happening that affects my business so I can act without research" |
| **Success Looks Like** | Reads brief in 2 minutes, forwards to partner/staff, takes concrete action |
| **Acquisition** | Consultancy referral, local SEO |
| **Willingness to Pay** | $15-30/month for clear value |

### Persona B: Online Inbound Pro

| Attribute | Description |
|-----------|-------------|
| **Title** | Sales rep, BD manager, growth marketer, consultant |
| **Tech Literacy** | High - comfortable with SaaS tools |
| **Primary Channel** | Web app + share links |
| **Job to be Done** | "Give me a monitoring system I can tune to stay ahead in my niche" |
| **Success Looks Like** | Uses multiple trackers, shares briefs with team, asks follow-up questions |
| **Acquisition** | SEO, social, referral |
| **Willingness to Pay** | $30-50/month for productivity gains |

---

## 4. User Journey Maps

### Journey A: Local SMB (Guided Setup, Email-First)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        LOCAL SMB USER JOURNEY                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  AWARENESS          CONSIDERATION        ACTIVATION         RETENTION        │
│  ─────────          ─────────────        ──────────         ─────────        │
│                                                                              │
│  Consultancy    →   Landing page    →   Guided setup   →   Daily email      │
│  referral           "I run a             (3-5 questions)    brief            │
│                     business"                               ↓                │
│  Local SEO          ↓                    First brief   →   "More/Less       │
│  search             Template tiles       generated         like this"        │
│                     ↓                    ↓                  ↓                │
│                     Sample              "This is about     Weekly habit      │
│                     StoryCard           MY business!"      formed            │
│                                          ↓                  ↓                │
│                                         Sign up with       Forward to        │
│                                         Google/Facebook    partner/staff     │
│                                          ↓                  ↓                │
│                                         Enable email       Consider          │
│                                         delivery           upgrade           │
│                                                                              │
│  TOUCHPOINTS:                                                                │
│  • Email (primary)                                                           │
│  • Web (setup only)                                                          │
│  • Mobile web (email links)                                                  │
│                                                                              │
│  KEY MOMENTS:                                                                │
│  • "Aha!" - First brief is about MY business                                 │
│  • "Trust" - Sources visible, timestamp clear                                │
│  • "Action" - First time forwarding a brief                                  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Journey B: Online Pro (Power Setup, Web App)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       ONLINE PRO USER JOURNEY                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  AWARENESS          CONSIDERATION        ACTIVATION         RETENTION        │
│  ─────────          ─────────────        ──────────         ─────────        │
│                                                                              │
│  SEO / Social   →   Landing page    →   Anonymous try  →   Multiple         │
│  search             "I'm a pro"         (one brief)        trackers         │
│                     ↓                    ↓                  ↓                │
│  Referral           Template tiles →    Real brief     →   Share links      │
│  from peer          Competitor          generated          to team          │
│                     Moves               ↓                  ↓                │
│                     ↓                   Copy blocks        Ask follow-up    │
│                     "Try it now"        shared             questions        │
│                     ↓                   ↓                  ↓                │
│                     CAPTCHA             Sign up to         Daily check-in   │
│                     gate                save tracker       habit            │
│                                         ↓                  ↓                │
│                                         Create more        Hit quota →      │
│                                         trackers           Upgrade          │
│                                                                              │
│  TOUCHPOINTS:                                                                │
│  • Web app (primary)                                                         │
│  • Share links                                                               │
│  • Email (optional)                                                          │
│                                                                              │
│  KEY MOMENTS:                                                                │
│  • "Aha!" - Anonymous try produces real value                                │
│  • "Power" - Multiple trackers with tuning                                   │
│  • "Team" - Sharing briefs replaces manual research                          │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Success Metrics

### Primary Metrics (North Stars)

| Metric | Target | Measurement |
|--------|--------|-------------|
| **Activation Rate** | 40% | % of visitors who generate first brief |
| **D7 Retention** | 25% | % of activated users returning day 7 |
| **Share Rate** | 15% | % of briefs that get shared (copy or link) |

### Secondary Metrics

| Category | Metric | Target | Notes |
|----------|--------|--------|-------|
| **Engagement** | Brief opens per user/week | 3+ | In-app + email |
| **Engagement** | Story detail views per brief | 1.5+ | Indicates depth interest |
| **Engagement** | Ask usage (logged-in) | 20% try Ask | Feature adoption |
| **Conversion** | Anonymous → Signed up | 30% | After first brief |
| **Conversion** | Free → Paid | 5% | At quota exhaustion |
| **Efficiency** | Cost per brief | < $0.50 | AI + infrastructure |
| **Efficiency** | % served from cache | > 80% | No regeneration |
| **Quality** | Brief satisfaction (thumbs up) | > 70% | Post-brief feedback |

### Funnel Metrics

```
Landing Page Visits
        ↓ (50% click CTA)
Template Selection
        ↓ (80% complete prompt)
Brief Generation
        ↓ (60% scroll full brief)
Brief Consumption
        ↓ (30% sign up)
Account Creation
        ↓ (50% enable email)
Email Enabled
        ↓ (70% D7 return)
Retained User
```

---

## 6. Feature Prioritization (MoSCoW)

### Must Have (MVP Launch Blockers)

| Feature | Rationale |
|---------|-----------|
| Anonymous try with CAPTCHA | Prove value before commitment |
| Template-based tracker creation | Guided entry for both personas |
| AI-generated briefs with sources | Core value proposition |
| Google + Facebook SSO | Reduce signup friction |
| Email delivery (daily/weekly) | Primary SMB success path |
| Copy-to-clipboard sharing | Minimum viable team feature |
| Basic rate limiting | Prevent abuse |
| Mobile-responsive web | All users access via mobile |

### Should Have (Launch Week)

| Feature | Rationale |
|---------|-----------|
| Share snapshot links (unlisted) | Professional sharing |
| Ask follow-up questions | Differentiation, engagement |
| Tracker edit/delete | Basic management |
| Usage dashboard (simple) | Transparency |
| Link revocation | User control |

### Could Have (Post-Launch)

| Feature | Rationale |
|---------|-----------|
| Stripe payment integration | Monetization ready |
| Advanced tracker filters | Power user needs |
| "More/Less like this" feedback | Quality improvement |
| Multiple email schedules | Flexibility |
| Story clustering | Reduce redundancy |

### Won't Have (Out of Scope)

| Feature | Rationale |
|---------|-----------|
| Workspace invites | Complexity; sharing covers team needs |
| Real-time breaking alerts | Cost; scheduled sufficient for MVP |
| Mobile native app | Web responsive is sufficient |
| API for integrations | No enterprise tier yet |
| Personalized "why it matters" | AI complexity |

---

## 7. Functional Requirements

### 7.1 Authentication

| Requirement | Priority | Notes |
|-------------|----------|-------|
| Google SSO | Must | Primary provider |
| Facebook SSO | Must | Secondary provider |
| Anonymous session tracking | Must | For try-before-login |
| Session persistence (7 days) | Must | Reduce re-auth friction |
| Logout | Must | Basic account control |

### 7.2 Tracker Management

| Requirement | Priority | Notes |
|-------------|----------|-------|
| Create tracker from template | Must | 3 templates |
| Guided SMB wizard (3-5 steps) | Must | Low-tech persona |
| Power pro single-prompt creation | Must | High-tech persona |
| Edit tracker description | Should | Basic management |
| Delete tracker | Should | Basic management |
| Pause/resume tracker | Could | Reduce generation costs |
| Tracker limit per user (free tier) | Must | 3 trackers |

### 7.3 Brief Generation

| Requirement | Priority | Notes |
|-------------|----------|-------|
| Daily scheduled generation | Must | Core functionality |
| On-demand generation (anonymous) | Must | Try flow |
| Idempotent per tracker+date | Must | Cost control |
| StoryCard format with sources | Must | Trust |
| "Why it matters" per story | Must | Business framing |
| Token limit per brief | Must | Cost control |
| Failed generation retry | Must | Reliability |

### 7.4 Brief Consumption

| Requirement | Priority | Notes |
|-------------|----------|-------|
| Feed view (tracker list with status) | Must | Daily utility |
| Digest detail (StoryCard list) | Must | Core experience |
| Story detail (expanded view) | Must | Depth |
| Sources list with links | Must | Trust |
| "Generated on" timestamp | Must | Freshness signal |
| Empty state (no updates) | Must | Clarity |
| Loading states | Must | UX |

### 7.5 Ask (Follow-up Questions)

| Requirement | Priority | Notes |
|-------------|----------|-------|
| Ask from story detail | Should | Logged-in only |
| Grounded to story sources | Should | Prevent hallucination |
| Suggested question chips | Should | Reduce friction |
| Response in conversation format | Should | Familiar UX |
| Ask limit per day (free tier) | Should | 5 questions |
| Anonymous teaser (no model call) | Should | Conversion hook |

### 7.6 Sharing

| Requirement | Priority | Notes |
|-------------|----------|-------|
| Copy short paragraph | Must | Quick share |
| Copy bullets | Must | Meeting prep |
| Copy markdown | Should | Slack/Notion |
| Create snapshot link | Should | Logged-in only |
| Revoke snapshot link | Should | User control |
| Share link expiry (30 days) | Should | Security |
| Public share page (no auth) | Should | Team access |

### 7.7 Email Delivery

| Requirement | Priority | Notes |
|-------------|----------|-------|
| Daily email option | Must | SMB success path |
| Weekly email option | Must | Lower frequency choice |
| Email includes top StoryCards | Must | Value in inbox |
| Email includes web link | Must | Deep engagement |
| Unsubscribe link | Must | Compliance |
| Email enable/disable toggle | Must | User control |

---

## 8. Error States & Edge Cases

### 8.1 Generation Errors

| Scenario | User Impact | Handling |
|----------|-------------|----------|
| AI API timeout | Brief not generated | Retry 3x with backoff; show "Try again" CTA |
| AI API error (5xx) | Brief not generated | Log error; show friendly message; retry later |
| Rate limit exceeded | Cannot generate | Show limit message; prompt sign-in or upgrade |
| CAPTCHA failed | Cannot generate | Show retry CAPTCHA |
| Empty results | Brief with no stories | Show "No meaningful updates found" with explanation |
| Quota exceeded | Cannot generate | Show quota message; prompt upgrade |

### 8.2 Data Errors

| Scenario | User Impact | Handling |
|----------|-------------|----------|
| Database unavailable | Cannot load briefs | Show cached content if available; retry banner |
| Tracker not found | 404 on detail | Redirect to feed with toast |
| Digest not found | 404 on detail | Show "Brief not available" with action |
| Share link expired | Cannot view | Show "Expired" message with CTA to request new |
| Share link revoked | Cannot view | Show "No longer available" message |

### 8.3 Auth Errors

| Scenario | User Impact | Handling |
|----------|-------------|----------|
| OAuth failed | Cannot sign in | Show error with retry button |
| Session expired | Logged out unexpectedly | Redirect to login with return URL |
| Permission denied | Action blocked | Show "Sign in required" message |

### 8.4 Input Validation

| Field | Validation | Error Message |
|-------|------------|---------------|
| Tracker description | Min 10 chars, max 500 | "Please describe what you want to monitor (10-500 characters)" |
| Business type | Required | "Please select your business type" |
| Location | Required for SMB | "Please enter your location" |
| Email | Valid format | "Please enter a valid email address" |

---

## 9. Non-Functional Requirements

### 9.1 Performance

| Metric | Target |
|--------|--------|
| Feed page load | < 2 seconds |
| Brief generation (p95) | < 30 seconds |
| Share page load | < 1 second |
| Email delivery | < 5 minutes after scheduled time |

### 9.2 Reliability

| Metric | Target |
|--------|--------|
| API uptime | 99.5% |
| Scheduled job success rate | 99% |
| Email delivery rate | 98% |

### 9.3 Security

| Requirement | Notes |
|-------------|-------|
| HTTPS only | Enforce in production |
| API keys server-side only | Never expose to client |
| Input sanitization | Prevent XSS/injection |
| Rate limiting | Per IP, session, user |
| Data encryption at rest | Supabase default |

### 9.4 Privacy

| Requirement | Notes |
|-------------|-------|
| Minimal data collection | Only what's needed |
| No PII in logs | Redact email, names |
| User data deletion | On account delete |
| Share pages exclude user identity | No personalization |

---

## 10. Templates (MVP)

### Template 1: Competitor Moves
**Best for:** Founders, Product, Growth
**Why it updates frequently:** Launches, pricing changes, partnerships, hiring, funding
**Default for:** Online inbound pros

**Example prompt:** "Track competitors in the Vancouver dental implant market - new promotions, Google reviews, staffing changes"

### Template 2: Market Opportunities & Risks
**Best for:** SMB owners, Operations
**Why it updates frequently:** Local regulations, supplier changes, seasonal shifts, sector signals
**Default for:** Local SMB funnel

**Example prompt:** "Watch for new restaurant regulations in BC, food cost changes, and local grant opportunities"

### Template 3: Account Signals
**Best for:** Sales/BD, Agencies
**Why it updates frequently:** Funding, leadership changes, hiring spikes, partnerships
**Constraint:** Cap list size to 10 accounts in MVP

**Example prompt:** "Monitor these 10 target accounts for funding rounds, new executives, and expansion news"

---

## 11. Access Tiers

### Anonymous Try

| Limit | Value |
|-------|-------|
| Briefs per day | 1 |
| Ask | Not available (teaser only) |
| Share links | Not available (copy only) |
| Trackers saved | 0 (ephemeral) |
| CAPTCHA | Required |

### Free (Logged In)

| Limit | Value |
|-------|-------|
| Trackers | 3 |
| Briefs per day | 3 on-demand + scheduled |
| Ask per day | 5 questions |
| Share links | Unlimited |
| Email delivery | Yes |

### Pro (Future)

| Limit | Value |
|-------|-------|
| Trackers | 20 |
| Briefs per day | 20 + scheduled |
| Ask per day | 50 questions |
| Share links | Unlimited |
| Priority generation | Yes |
| Advanced filters | Yes |

---

## 12. Rollout Plan

### Phase 1: Anonymous Try (Week 1)
- Landing page with templates
- Anonymous brief generation
- Copy sharing
- Basic rate limiting

### Phase 2: Authentication (Week 2)
- Google + Facebook SSO
- Saved trackers
- Persistent feed

### Phase 3: Email Delivery (Week 3)
- Scheduled generation
- Email sending
- Delivery preferences

### Phase 4: Sharing (Week 4)
- Snapshot links
- Public share pages
- Link management

### Phase 5: Ask (Week 5)
- Follow-up questions
- Quota enforcement
- Anonymous teaser

---

## 13. Open Questions

| Question | Options | Decision |
|----------|---------|----------|
| Default email cadence for SMB | Daily vs Weekly | TBD - test both |
| Anonymous share links | Allow vs Logged-in only | Logged-in only (recommended) |
| Ask in anonymous try | Full vs Teaser only | Teaser only (cost control) |
| Exact quotas per tier | See above | Adjust based on usage data |

---

## 14. Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Low relevance → churn | High | Start with templates; guided setup; narrow scope |
| Publisher access issues | Medium | Always link to sources; store minimal snippets |
| Cost spikes | High | CAPTCHA + quotas + circuit breaker + Ask logged-in only |
| SMB adoption friction | Medium | Email-first; consultancy-assisted onboarding |
| Abuse/spam | Medium | Rate limits; CAPTCHA; anonymous restrictions |

---

## 15. Appendix

### A. Glossary

| Term | Definition |
|------|------------|
| **Tracker** | A saved monitoring definition created by a user |
| **Brief/Digest** | A generated summary for a tracker at a point in time |
| **StoryCard** | A single consolidated story with sources |
| **Ask** | Follow-up Q&A feature grounded to story sources |
| **Share Link** | Unlisted URL to view a snapshot of a brief |

### B. Competitor Analysis

| Competitor | Positioning | Our Differentiation |
|------------|-------------|---------------------|
| Google Alerts | Free, broad | Consolidated, business-framed |
| Feedly | RSS aggregation | AI summarization, no setup |
| Crayon | Enterprise CI | SMB-friendly, lower cost |
| Owler | Company tracking | Flexible topics, not just companies |

### C. References
- [Share Content Spec](../../reference/share_content_spec.md)
- [Tech Stack Reference](../../reference/tech_stack.md)
