# Daily Brief Email — Engineering Implementation Plan

## Context

The daily brief email is the highest-frequency touchpoint between SignalBrief and Pro users. The current template (`src/lib/email/templates/daily-digest.tsx`) fails on 7 dimensions: wrong brand identity ("News Aggregator"), wrong content model (`fullSummary` bullets instead of `significance`/`actionHint` BLUF), no importance tiers, no executive summary, generic visual palette, wrong terminology, and no BLUF pattern.

Additionally, the user needs two critical behavioral changes:
1. **Forwarded email access**: When a Pro user forwards the email to their team, team members must access linked content without signing in — a viral acquisition mechanism.
2. **Enhanced unsubscribe**: The unsubscribe landing page must show the user's active watch count and clarify that watches remain active even though email delivery stops.

**Design source of truth**: `docs/design/ux/daily-brief-email-design.md`

---

## Architecture Decisions

### Forwarded Email Access: Pre-generated Share Tokens + Smart Redirect

**Approach**: At email send time, create share tokens for each digest and each included development. All email links point to `/share/{token}`.

**Smart redirect on the share page**: The share page (`src/app/share/[token]/page.tsx`) is a Server Component. Add an auth check at the top using `auth()` from Clerk:
- **Authenticated user** → redirect to the full app route (`/development/[id]?digestId=...` or `/digest/[trackerId]`)
- **Anonymous user** → show existing anonymous share view (no changes)

This means one URL format in the email works optimally for both the Pro user and forwarded recipients.

**Why not open `/digest/[id]` and `/development/[id]` to anonymous?**
- Would require removing routes from middleware's `isProtectedRoute` list
- Would need dual-mode page rewrites (auth + anon)
- Creates IDOR risk (anyone with an ID can view any content)
- Share tokens are unguessable (nanoid 21 chars, ~126 bits entropy)

### Unsubscribe Enhancement

The existing `GET /api/unsubscribe` route already works correctly (HMAC verification → `updateEmailDeliveryEnabled(userId, false)`). Enhancement: query the user's active tracker count before rendering the success HTML page, and include it in the message.

---

## Critical Files

| File | Change |
|------|--------|
| `src/lib/email/templates/daily-digest.tsx` | **Rewrite**: New brand, BLUF structure, importance tiers, dark mode, share links |
| `src/inngest/functions/send-daily-user-emails.ts` | **Modify**: Sort by importance, filter LOW, cap per watch, generate share tokens, dynamic subject line, TOP LINE |
| `src/lib/db/repositories/share-repository.ts` | **Modify**: Add `createBatch()` for bulk share token creation |
| `src/app/share/[token]/page.tsx` | **Modify**: Add auth check + smart redirect for authenticated users |
| `src/app/api/unsubscribe/route.ts` | **Modify**: Query active watch count, enhance success page message |
| `src/lib/email/templates/__tests__/daily-digest.test.tsx` | **Rewrite**: Tests for new template |
| `src/inngest/functions/__tests__/send-daily-user-emails.test.ts` | **Modify**: Tests for new sorting/filtering/share logic |

### Key Existing Code to Reuse

| What | File | How |
|------|------|-----|
| Share token creation (nanoid, collision retry, expiry) | `src/lib/db/repositories/share-repository.ts` → `create()` | Extend pattern for `createBatch()` |
| Anonymous digest viewing | `src/app/share/[token]/page.tsx` | As-is for anonymous visitors |
| `DigestContent` with `mode: "anonymous"` | `src/components/digest/` | Already supports anonymous mode |
| HMAC unsubscribe token | `src/lib/email/unsubscribe-token.ts` | As-is |
| Profile email preference | `src/lib/db/repositories/profile-repository.ts` → `updateEmailDeliveryEnabled()` | As-is |
| Active tracker queries | `tracker-repository.ts` → `findActive()`, `user-tracker-subscription-repository.ts` → `findSubscribedTrackerIds()` | Query count for unsubscribe page |
| `KeyDevelopment` schema with `significance`, `actionHint`, `importance` | `src/contracts/digest.ts` | Fields already exist (optional) |

---

## Task Breakdown

### Dependency Graph
```
T1 → [T2, T3, T4] → T5 → [T6, T7]
```
- **T1** — no deps, start immediately
- **T2, T3, T4** — can run in parallel after T1
- **T5** — integration, needs T2+T3+T4
- **T6, T7** — can run in parallel after T5

---

### T1: Add batch share token creation to ShareRepository

**Files**: `src/lib/db/repositories/share-repository.ts`

Add `createBatch()` method:
- Accepts array of `{ digestId, developmentId?, createdBy, expiresAt }`
- Generates `nanoid(21)` tokens for each
- Single multi-row `INSERT` via Supabase
- Returns created share records with tokens
- Follow existing `create()` collision retry pattern

---

### T2: Rewrite daily digest email template

**Files**: `src/lib/email/templates/daily-digest.tsx`

Complete rewrite following UX design plan. Key changes:

**Brand**: "SignalBrief" wordmark in Deep Teal (#0F4C5C), Inter font stack, off-white body (#F7F8FA)

**Structure**:
- Header: "SignalBrief" + date + signal count ("5 SIGNALS ACROSS 3 WATCHES")
- TOP LINE section (conditional — only when 2+ watches): highest-importance signal's `significance`
- Per-watch sections: watch title linked to `/share/{digestToken}`
- HIGH IMPACT signals (max 2): amber left border, title linked to `/share/{devToken}`, `significance`, `→ actionHint`, source badge
- UPDATES signals (max 2): same minus amber border and actionHint
- "and N more signals →" overflow link
- Footer: CTA button ("View all watches in SignalBrief"), forwarded-recipient line ("New to SignalBrief? Start with 50+ free watches"), manage preferences | unsubscribe, © 2026 SignalBrief

**Dark mode**: `<meta name="color-scheme" content="light dark">` + `@media (prefers-color-scheme: dark)` overrides

**Updated props interface**:
```typescript
interface DailyDigestEmailProps {
  digestsWithTrackers: TrackerDigest[];
  topLineSignificance?: string;
  totalSignalCount: number;
  topHeadline: string;
  watchCount: number;
  appUrl?: string;
  unsubscribeUrl?: string;
  dateFormatted: string;
}

interface TrackerDigest {
  trackerTitle: string;
  trackerShareUrl: string;       // /share/{token} for the digest
  developments: EmailDevelopment[];
  overflowCount: number;
}

interface EmailDevelopment {
  title: string;
  shareUrl: string;              // /share/{token} for this development
  significance?: string;
  actionHint?: string;
  importance: "high" | "medium" | "low";
  sourceCount: number;
}
```

**Graceful fallbacks**: missing `significance` → first `fullSummary` bullet; missing `importance` → `"medium"`; missing `actionHint` → hide action row

---

### T3: Update email send function

**Files**: `src/inngest/functions/send-daily-user-emails.ts`

Modify `sendEmailToUser()`:

1. **Sort developments** by importance: `high` first, then `medium`. Exclude `low`.
2. **Cap per watch**: Max 2 HIGH IMPACT + 2 UPDATES. Calculate overflow count.
3. **Generate share tokens**: Call `shareRepo.createBatch()` — one token per digest + one per included development.
4. **Compute TOP LINE**: When 2+ watches, pick `significance` of highest-importance development across all watches (heuristic, no AI call).
5. **Build subject line**: `{totalCount} signals — {topHeadline}` (truncate at 60 chars).
6. **Build preview text**: TOP LINE significance, truncated to 100 chars.
7. **Format date**: "Tuesday, February 18, 2026".
8. **Pass new props** to template.

---

### T4: Smart redirect on share page + Enhanced unsubscribe

**Files**:
- `src/app/share/[token]/page.tsx`
- `src/app/api/unsubscribe/route.ts`

**Share page smart redirect** — add at the top of `SharePage()`, before any content rendering:
```typescript
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

// After fetching share and validating token/expiry...
const { userId } = await auth();
if (userId && share.digest) {
  // Authenticated user — redirect to full app view
  if (share.development_id) {
    redirect(`/development/${share.development_id}?digestId=${share.digest.id}`);
  } else {
    redirect(`/digest/${share.digest.id}`);
  }
}
// Anonymous user — continue to existing anonymous view
```

**Enhanced unsubscribe page** — after `updateEmailDeliveryEnabled()`, query active tracker count:
```typescript
// Count user's active watches
const supabase = getSupabaseServerClient();
const customTrackers = await trackerRepo.findActive(supabase, userId);
const followedIds = await subscriptionRepo.findSubscribedTrackerIds(userId);
const totalWatches = customTrackers.length + followedIds.length;
```

Update success HTML to include:
- "You have been unsubscribed from daily brief emails."
- "Your **{N} active watches** are still running and collecting signals. You can access them anytime in the app."
- "To re-enable email delivery, visit your settings page."

---

### T5: Integration wiring and edge case handling

**Files**: `src/inngest/functions/send-daily-user-emails.ts`, `src/lib/email/templates/daily-digest.tsx`

Wire everything together and handle edge cases:
- Single watch → hide TOP LINE
- No high-importance signals → top medium signal's significance for TOP LINE
- No significance on any signal → hide TOP LINE
- Share batch creation failure → fall back to `appUrl + "/feed"` (requires auth, but still functional)
- Empty digest → skip watch section
- Verify unsubscribe URL generation still works with new template

---

### T6: Unit tests

**Files**:
- `src/lib/email/templates/__tests__/daily-digest.test.tsx` (rewrite)
- `src/inngest/functions/__tests__/send-daily-user-emails.test.ts` (modify)
- `src/lib/db/repositories/__tests__/share-repository.test.ts` (modify)
- `src/app/api/unsubscribe/__tests__/route.test.ts` (modify)

**Template tests**: brand ("SignalBrief" not "News Aggregator"), TOP LINE conditional, HIGH IMPACT amber border + actionHint, UPDATES no amber/actionHint, LOW excluded, dark mode CSS, share URLs in links, nomenclature, graceful fallbacks

**Send function tests**: importance sorting, LOW filtering, cap 2+2 per watch, overflow count, subject line format + truncation, TOP LINE heuristic, share token generation

**Share repo tests**: `createBatch()` with various sizes

**Unsubscribe tests**: success page shows active watch count, message wording

---

### T7: E2E test — invoke /write-e2e skill

Test anonymous access via share token from email: create a share token programmatically → visit `/share/{token}` as anonymous → verify content renders. Also test smart redirect: visit same URL as authenticated user → verify redirect to `/development/[id]`.

---

## Database Changes

**None.** Existing `shares` table already supports all needed fields (`digest_id`, `development_id`, `created_by`, `expires_at`). Share tokens for email use 30-day expiry (authenticated).

Volume estimate: ~5-10 new share rows per email per user per day. For 1000 Pro users → ~10K rows/day. Negligible.

---

## Verification

1. **Build**: `pnpm tsc --noEmit` — no type errors
2. **Unit tests**: `pnpm test` — all pass, >80% coverage on new code
3. **Visual**: Render email template in React Email dev server, inspect light + dark mode
4. **Manual email test**: Trigger via `POST /api/dev/send-test-email` (if available) or Inngest dev server
5. **Share link flow**: Click share link from rendered email → anonymous view works → click same link while logged in → redirects to app route
6. **Unsubscribe flow**: Click unsubscribe link → page shows active watch count + correct message
7. **Email client testing**: Gmail, Apple Mail, Outlook (light + dark)
8. **Nomenclature audit**: grep rendered HTML for banned words ("news", "development", "tracker", "digest", "NewsAgg", "News Aggregator")
