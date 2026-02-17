fix# Preview: Watches Page v3

## Overview

The watches page v3 redesign is now available as a **preview feature**. This allows you to compare the old (v2) and new (v3) designs side-by-side in development.

## Using the Preview

### Quick Start

1. **Start dev server**
   ```bash
   pnpm dev
   ```

2. **Open the preview toolbar**
   - Look for the ⚙️ (gear) icon in the bottom-left corner of the page
   - Click to open the developer toolbar

3. **Toggle preview mode**
   - Find the "Preview Mode" section at the top
   - Click the toggle to switch between v2 (production) and v3 (preview)

### What Changes

**When Preview is OFF** (Production - v2):
- Original header with separate title + stats card
- 2×2 grid metadata layout (Last updated, Signals, Next scheduled, Sources)
- Simple list ordering (no unread-first sorting)

**When Preview is ON** (v3 Design):
- Merged dynamic header with "Create Watch" button inline
- Single-line metadata with dot separators (e.g., "2h ago · 5 signals · Wed 3 PM")
- Smart status line: Shows "✓ 2 daily briefs · 1 weekly" when idle, switches to "3 new signals — Watch A, Watch B, Watch C" when unread signals exist
- Unread-first sorting: Cards with new signals float to the top
- Tappable cards: Click anywhere on the card (except dropdown menu) to view digest
- Highlight tint: Unread cards have subtle highlight background

## Files

### Production (v2 - Main Branch)
- `src/components/tracker/WatchesHeader.tsx`
- `src/components/tracker/StatusTrackerCard.tsx`
- `src/app/(app)/trackers/TrackersContent.tsx`

### Preview (v3 - This Branch)
- `src/components/preview/tracker/WatchesHeaderV3.tsx`
- `src/components/preview/tracker/StatusTrackerCardV3.tsx`
- `src/components/preview/tracker/TrackersContentV3.tsx`
- `src/app/(app)/preview/trackers/page.tsx`

### Middleware
- `src/proxy.ts` — `/trackers` added to PREVIEW_ROUTES

## Key v3 Features

### 1. Dynamic Status Line
```
Idle state:        ✓ 2 daily briefs · 1 weekly
With new signals:  3 new signals — Watch A, Watch B, Watch C
Near limit:        9 of 10 watches · (Upgrade button)
Low credits:       ⚠️ 5 credits left
```

### 2. Unread-First Sorting
- Cards with `unread_development_count > 0` appear first
- Within each group, sorted by `last_digest_generated_at` (newest first)

### 3. Compact Metrics (Single Line)
```
🕒 2h ago · 📄 5 signals · 📅 Next: Wed 3 PM
```

Instead of:
```
🕒 Updated 2h ago        📄 5 signals
📅 Next: Wed 3 PM        🔗 10 sources
```

### 4. Tappable Cards
- Click card body → navigate to digest
- Click dropdown menu → actions unaffected
- Cards with unread have highlight background (`bg-highlight/5`)

## Testing Checklist

- [ ] Toggle preview OFF → v2 design visible
- [ ] Toggle preview ON → v3 design visible
- [ ] Status line shows "✓ X daily briefs · Y weekly" when no unread
- [ ] Status line shows "N new signals — [watch names]" when unread exist
- [ ] Cards with unread appear first in each section
- [ ] Card metrics display as single line with dot separators
- [ ] Clicking card body navigates to digest
- [ ] Clicking dropdown menu works independently
- [ ] All buttons ≥44px height on mobile

## Architecture Notes

- **Middleware routing**: When preview mode is ON, `/trackers` requests rewrite to `/preview/trackers`
- **Component reuse**: Preview components import shared UI components (Button, Card, etc.) from production
- **Development-only**: Preview code is NOT included in production builds (`process.env.NODE_ENV === "development"`)
- **Zero production impact**: All preview logic is tree-shaken in production builds
