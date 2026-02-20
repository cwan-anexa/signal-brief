# Watch Card Generation State & Regenerate Button — Engineering Implementation Plan

## 1. Implementation Overview

**Summary**: Fix two issues on the watch card in the trackers page: (1) generation state not persisting across navigation (risk of double credit deduction), and (2) missing regenerate button for manual watches with existing briefs.

**Key technical challenges:**
- The `GenerateNowButton` uses pure `useState(false)` for `isGenerating`, which resets on unmount/remount
- The `/api/trackers/status` endpoint doesn't return the current digest generation status
- `getCachedDigest()` only returns `completed` digests — a `processing` digest is invisible, so `generateDigestAction` proceeds to reserve credits and generate again
- No server-side guard against re-triggering generation for an in-flight digest

**Dependencies:** Existing `digests` table `status` column, `/api/trackers/status` API, `StatusTrackerCard`, `GenerateNowButton`

---

## 2. Architecture & Data Model

### Database Changes
**None.** The `digests` table already has `status` (`pending`, `processing`, `completed`, `failed`) and `UNIQUE(tracker_id, run_date)`.

### API Changes

**Modified endpoint:** `GET /api/trackers/status`
- Add a parallel query: fetch today's digest `status` for each user tracker from the `digests` table
- Add `digestStatus: "pending" | "processing" | "completed" | "failed" | null` to the `TrackerStatus` response (null = no digest row exists for today)

**Modified server action:** `generateDigestAction` in `src/app/actions/digest-actions.ts`
- After cache miss, query `findByTrackerAndDate()` for any status (not just `completed`). If `processing`, return `{ success: false, code: "GENERATION_IN_PROGRESS" }` instead of starting generation

### Component Changes

**Modified:** `TrackerStatus` type → add `digestStatus` field
**Modified:** `StatusTrackerCard` → pass `digestStatus` to button logic, add regenerate icon
**Modified:** `GenerateNowButton` → accept initial `isGenerating` state from `digestStatus`
**New:** Regenerate icon button next to "View Brief" for manual watches

### State Management
- **Server state**: `digestStatus` fetched via `/api/trackers/status` on mount and after generation
- **Client state**: `isGenerating` in `GenerateNowButton` initialized from `digestStatus === "processing"`
- No new caching needed — existing `refreshTrackers()` handles re-fetch

### Repository & Actor Pattern Compliance
- ✅ Uses existing `digestRepo.findByTrackerAndDate()` (repository pattern)
- ✅ Server action uses existing `getActor()` (actor pattern)
- No new providers needed

---

## 3. Code Reuse Analysis

| Existing | Reuse How |
|----------|-----------|
| `digestRepo.findByTrackerAndDate()` | Query today's digest status in status API |
| `TrackerStatus` interface | Extend with `digestStatus` field |
| `GenerateNowButton` component | Extend to accept `initialGenerating` prop |
| `StatusTrackerCard` footer logic | Extend to show regen icon |
| `generateDigestAction` server action | Add in-flight guard, same action for regeneration |
| `refreshTrackers()` callback | Already wired, no changes needed |
| Lucide `RefreshCw` icon | Use for regenerate button |

**Net-new code:**
- ~5 lines in status API (digest status query)
- ~15 lines server-side guard in digest-actions.ts
- ~20 lines regenerate icon button in StatusTrackerCard
- ~3 lines prop threading in GenerateNowButton

---

## 4. Database Performance Assessment

**New query in status API:** One additional query to `digests` table per status fetch:
```sql
SELECT tracker_id, status FROM digests
WHERE tracker_id IN (...userTrackerIds) AND run_date = 'YYYY-MM-DD'
```
- **Complexity**: O(log n) per tracker via existing `UNIQUE(tracker_id, run_date)` index
- **Impact**: Negligible — single query batched via `IN` clause, covered by existing index
- **N+1 risk**: None — batched into single query

**New query in digest-actions.ts:** Already calls `findByTrackerAndDate()` — just checking the returned status before proceeding
- **Impact**: Zero additional queries (reuse existing call result)

**Cost estimate**: Low

---

## 5. Workstream Breakdown

### Dependency Graph
```
T1 → [T2, T3] → T4 → T5
```

---

### T1: Add server-side in-flight generation guard + digestStatus to status API

**Description**: Two changes:
1. In `generateDigestAction`, after cache miss, query `findByTrackerAndDate()` and check if status is `processing`. If so, return early with `{ success: false, code: "GENERATION_IN_PROGRESS", message: "A brief is already being generated for this watch" }`.
2. In `/api/trackers/status`, add a parallel query for today's digest statuses and include `digestStatus` in each `TrackerStatus` response.
3. Update `TrackerStatus` type to include `digestStatus: "pending" | "processing" | "completed" | "failed" | null`.

**Dependencies**: None
**Estimated Complexity**: Small
**Files**:
- `src/app/(app)/trackers/types.ts` (modify — add `digestStatus` field)
- `src/app/api/trackers/status/route.ts` (modify — add digest status query)
- `src/app/actions/digest-actions.ts` (modify — add in-flight guard)
**Verification**: Unit tests, manual test with concurrent generation attempts

---

### T2: Update GenerateNowButton to read digest status on mount

**Description**: Accept new `digestStatus` prop. If `digestStatus === "processing"`, initialize `isGenerating` to `true` and show "Generating..." disabled state on mount. Also handle the new `GENERATION_IN_PROGRESS` error code from the server action — surface it to the user as an info message rather than an error.

**Dependencies**: Requires T1
**Estimated Complexity**: Small
**Files**:
- `src/components/tracker/GenerateNowButton.tsx` (modify)
- `src/components/tracker/StatusTrackerCard.tsx` (modify — pass digestStatus prop)
**Verification**: Card shows "Generating..." on mount when digest status is processing

---

### T3: Add regenerate button for manual watches with existing brief

**Description**: In `StatusTrackerCard`, when `hasDigest && isManual`, show a regenerate icon (`RefreshCw`) next to the "View Brief" button. Clicking it triggers the same `generateDigestAction`. The regenerate button should:
- Only show for manual custom watches (`cadence === "manual"` && `owner_user_id` is set)
- NOT show for automated (daily/weekly) or curated watches
- Use the same credit check and generation flow as `GenerateNowButton`
- Show a spinner while generating, disable the button
- On complete, call `onGenerateComplete()` to refresh tracker data

**Dependencies**: Requires T1 (for `digestStatus` to disable regen while in-flight)
**Estimated Complexity**: Small-Medium
**Files**:
- `src/components/tracker/StatusTrackerCard.tsx` (modify — add regen icon button in footer)
**Verification**: Regen icon visible for manual watches with digest, not for automated/curated

---

### T4: Unit tests

**Description**: Write/update unit tests covering:
- **Status API**: Returns `digestStatus` for trackers with in-flight digests
- **GenerateNowButton**: Renders "Generating..." when `digestStatus === "processing"`
- **digest-actions**: Returns `GENERATION_IN_PROGRESS` when digest is processing
- **StatusTrackerCard**: Shows regen icon for manual watches with digest, hides for automated/curated
- Follow conventions in `.claude/skills/shared/unit-integration-test-writing-reference.md`

**Dependencies**: Requires T2, T3
**Estimated Complexity**: Medium
**Files**:
- `src/components/tracker/__tests__/StatusTrackerCard.test.tsx` (modify)
- `src/components/tracker/__tests__/GenerateNowButton.test.tsx` (create or modify if exists)
- `src/app/api/trackers/status/__tests__/route.test.ts` (modify)
**Verification**: All tests pass, >80% coverage on new code

---

### T5: E2E test — invoke /write-e2e skill

**Description**: Test the generation state persistence flow:
- Create a manual watch → verify "Generate" button visible
- Trigger generation → verify button shows "Generating..."
- Navigate away and back → verify button still shows appropriate state
- Test regenerate icon visible on manual watch with existing brief
- Test regenerate icon NOT visible on automated/curated watches

**Dependencies**: Requires T4
**Estimated Complexity**: Medium
**Files**: E2E spec file (determined by write-e2e skill)
**Verification**: E2E tests pass

---

## 6. Testing Strategy

### Unit & Integration Tests (Jest)
- **StatusTrackerCard**: Regen icon visibility by cadence type + digest presence
- **GenerateNowButton**: Initial state from `digestStatus` prop, `GENERATION_IN_PROGRESS` error handling
- **Status API route**: `digestStatus` field populated correctly (processing, completed, null)
- **digest-actions**: In-flight guard returns correct error code
- **Coverage target**: >80% on new/modified code

### E2E Tests (Playwright)
- Invoke `/write-e2e` skill for generation state persistence and regenerate button flows

### Test Data
- Existing fixtures: `makeTracker()`, `makeDigest()`, `makeProfile()`
- New fixture: `makeDigest({ status: "processing" })` for in-flight state

---

## 7. Migration & Rollout Plan

### Database Migrations
**None required.** No schema changes.

### Breaking Changes
**None.** The `digestStatus` field is additive to the API response. Existing consumers that don't read it are unaffected.

### Deployment Steps
1. Deploy code (single deployment — no migration needed)
2. Verify status API returns `digestStatus`
3. Verify generation guard prevents double-credit deduction

---

## 8. Risk Assessment

### Technical Risks

| Risk | Severity | Mitigation |
|------|----------|------------|
| Race condition: two near-simultaneous generation requests | Medium | Server-side guard checks `processing` status; `UNIQUE(tracker_id, run_date)` prevents duplicate rows; credit reservation is atomic |
| Extra query in status API adds latency | Low | Single batched `IN` query on indexed column; negligible |
| `processing` status stale (generation crashed) | Low | Existing retry/timeout in AI pipeline sets status to `failed`; user can click Generate again after failure |

### UX Assumptions (no design plan provided)
- Regenerate icon: `RefreshCw` from Lucide, placed to the left of the "View Brief" button
- Regenerate follows same credit check flow (shows upgrade dialog if insufficient)
- When regeneration is in flight, both the regen icon and "View Brief" button are disabled
- Tooltip on regen icon: "Regenerate brief (8 credits)"

*If these assumptions don't match your vision, please create a UX design plan with /ux-design.*

---

## 9. Verification Checklist

**Code Quality**
- [ ] `digestStatus` added to `TrackerStatus` type
- [ ] Status API queries digest status in parallel (no N+1)
- [ ] Server-side guard prevents double generation
- [ ] Credit reservation not duplicated for in-flight digests
- [ ] TypeScript strict mode passes (`pnpm tsc --noEmit`)

**Testing**
- [ ] Unit tests cover all new behaviors
- [ ] E2E tests cover generation state persistence
- [ ] All tests passing locally

**Security**
- [ ] Ownership check preserved in generation guard
- [ ] No new authorization bypasses
- [ ] No exposed internal error details

**UX**
- [ ] Card shows "Generating..." when digest is processing on mount
- [ ] Regenerate icon only on manual custom watches with existing brief
- [ ] Regenerate icon hidden for automated/curated watches
- [ ] Double-click on Generate doesn't deduct credits twice
