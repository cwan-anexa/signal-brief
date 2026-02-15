# Watches Page Design v2: Status Dashboard Redesign

## Context

The watches page (`/trackers`) needs UX improvements to better serve executives scanning watch status. Current issues:

1. **Page header is bare** — no context for what this page is for
2. **Summary metrics are system-centric** — "Daily Slots: 2/5" uses internal jargon instead of user-meaningful language
3. **Vocabulary violations** — UI uses "tracker"/"developments"/"digest" instead of SignalBrief standard "watch"/"signals"/"brief"
4. **Typography drift** — Page title and section headings don't match design theme scale
5. **Metrics always show limits** — creates quota anxiety even when user is far from cap

This redesign addresses all five issues while maintaining the correct shift from content-preview cards to status-scanning cards.

---

## Design Changes

### 1. Header + Status Merge (New Component)

**Replace:** Separate page title + OverviewStats card
**With:** Single merged header block with inline stats

**Desktop Layout:**
```
My Watches                    3 active · 2 daily · 1 weekly
Monitors your topics and delivers structured briefs on schedule.
                                                   45 credits
```

**Mobile Layout:**
```
My Watches
Monitors your topics and delivers
structured briefs on schedule.

3 active · 2 daily
1 weekly · 45 credits
```

**Specs:**
- Header title: `text-2xl font-bold tracking-tight` (was `text-3xl`)
- Subtitle: `text-sm text-muted-foreground leading-relaxed`
- Stats line: `text-sm text-foreground` with `·` separators
- Credits: Right-aligned on desktop, inline on mobile

**Escalation Pattern (≥80% of limit):**
```
My Watches                    9 active · 4 daily · 2 weekly
Monitors your topics and delivers structured briefs on schedule.
                                           ⚠ 3 credits left
                                 [9 of 10 watches]  [Upgrade]
```

- Stats near cap show denominator (e.g., "9 of 10 watches")
- Warning icon + amber text for low credits
- Upgrade button appears contextually

**Component:** `src/components/tracker/WatchesHeader.tsx`

**Props:**
```typescript
interface WatchesHeaderProps {
  userTrackersCount: number;
  dailyAutomationCount: number;
  weeklyAutomationCount: number;
  flexCreditsRemaining: number;
  tierLimits: {
    max_trackers: number;
    daily_automation_slots: number;
    weekly_automation_slots: number;
    flex_credits: number;
    flex_credits_allowance: number;
  };
  subscriptionTier: string;
}
```

---

### 2. Vocabulary Corrections (All User-Facing Text)

**Global Find/Replace:**

| Old | New | Scope |
|---|---|---|
| "Tracker" | "Watch" | UI labels, headings, buttons |
| "tracker" | "watch" | Copy, descriptions |
| "developments" | "signals" | Counts, labels |
| "digest" | "brief" | All contexts |
| "My Custom Trackers" | "My Custom Watches" | Section heading |
| "Following Curated Trackers" | "Following Curated Watches" | Section heading |
| "Delete Tracker" | "Delete Watch" | Dropdown menu |
| "Create Tracker" | "Create Watch" | Button labels |
| "Browse Trackers" | "Browse Watches" | Button labels |

**Note:** Internal code (file names, variable names, API routes, database tables) remains unchanged. This is UI text only.

---

### 3. Section Headings Typography Fix

**Current:** `text-xl font-semibold`
**Correct:** `text-lg font-semibold`

Per design theme, section headings should be 18px (`text-lg`), not 20px (`text-xl`).

**Files to update:**
- `src/components/tracker/TrackerSection.tsx`

---

### 4. Card Metrics Grid — Curated Watch Handling

**Issue:** Curated watches without `next_scheduled_at` leave an empty slot in the 2×2 metrics grid.

**Solution:** Show static cadence label instead:
- If curated + no next_scheduled_at: "Updated daily" or "Updated weekly"
- Keeps grid consistent across all cards

**Visual:**
```
🕐 1d ago       📄 8 signals
📅 Updated daily  🔗 20 sources
```

**Implementation:** Check cadence field and render fallback label in `StatusTrackerCard.tsx`.

---

### 5. Accessibility Additions

Add to all interactive elements:

**Status dots:**
```tsx
aria-label={`Status: ${health}`}
```

**Dropdown trigger:**
```tsx
aria-label="Watch actions"
```

**Unread badge:**
```tsx
aria-label={`${unreadCount} new signals`}
```

**Mobile touch targets:**
- All primary CTAs: `h-11` (44px minimum)
- Desktop: `h-9` (36px) acceptable

**Focus indicators:**
- All interactive: `focus-visible:ring-[3px] focus-visible:ring-ring/50`

**Reduced motion:**
```tsx
className="transition-shadow duration-150 motion-reduce:transition-none"
```

---

## Files to Modify

| File | Changes |
|------|---------|
| `src/app/(app)/trackers/page.tsx` | Update metadata title: "My Watches" |
| `src/app/(app)/trackers/TrackersContent.tsx` | Replace title + OverviewStats with WatchesHeader; update section heading text |
| `src/components/tracker/TrackerSection.tsx` | Typography: `text-xl` → `text-lg` |
| `src/components/tracker/StatusTrackerCard.tsx` | Vocabulary updates; add curated fallback label; add aria-labels |
| `src/components/tracker/ConfirmDialog.tsx` | Update button labels ("Delete Watch" not "Delete Tracker") |

**New file:**
| File | Purpose |
|------|---------|
| `src/components/tracker/WatchesHeader.tsx` | Merged header + stats with escalation logic |

---

## Implementation Notes

### WatchesHeader Logic

**Stats display rules:**
1. Default: Show counts only ("3 active · 2 daily · 1 weekly")
2. Near limit (≥80%): Show fraction ("9 of 10 watches")
3. At limit: Amber color + denominator
4. Low credits (<10): Warning icon + "X credits left"

**Escalation thresholds:**
```typescript
const isNearLimit = (used: number, max: number) => used / max >= 0.8;
const isAtLimit = (used: number, max: number) => used >= max;
const isLowCredits = (remaining: number) => remaining < 10;
```

**Responsive behavior:**
- Desktop: Stats inline with title, credits right-aligned
- Mobile: Stats wrap below subtitle, full-width

---

## Verification Checklist

**Vocabulary:**
- [ ] Zero instances of "tracker" in user-facing UI text (code internals OK)
- [ ] Zero instances of "developments" in user-facing UI
- [ ] Zero instances of "digest" in user-facing UI
- [ ] Section headings: "My Custom Watches" / "Following Curated Watches"
- [ ] Buttons: "Create Watch", "Browse Watches", "Delete Watch"

**Typography:**
- [ ] Page title: `text-2xl font-bold tracking-tight`
- [ ] Section headings: `text-lg font-semibold`
- [ ] Card titles: `text-base font-semibold`

**Header + Stats:**
- [ ] Merged header block renders with subtitle
- [ ] Stats show counts only when <80% of limit
- [ ] Stats show fractions when ≥80% of limit
- [ ] Warning appears for low credits (<10)
- [ ] Upgrade button appears contextually
- [ ] Mobile: stats wrap below subtitle

**Card Metrics:**
- [ ] Curated watches without next_scheduled_at show "Updated daily/weekly"
- [ ] All cards maintain 2×2 grid (no empty slots)

**Accessibility:**
- [ ] Status dots have `aria-label="Status: {health}"`
- [ ] Dropdown triggers have `aria-label="Watch actions"`
- [ ] Unread badges have `aria-label="{count} new signals"`
- [ ] Tab through all interactive — focus ring visible
- [ ] Mobile: all primary CTAs meet 44px touch target
- [ ] Test `prefers-reduced-motion: reduce` — transitions disabled

**Build:**
- [ ] `pnpm tsc --noEmit` — no type errors
- [ ] `pnpm build` — successful
- [ ] Visual check in dev mode — all sections render correctly
