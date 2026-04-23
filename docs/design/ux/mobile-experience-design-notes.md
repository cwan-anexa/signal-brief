# Mobile Experience Design Notes (v3.1)

**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.12
**Date:** 2026-04-22
**Priority:** P1 (post-launch polish; per-page mobile sections handle most cases)
**Scope:** Cross-page mobile principles + the four mobile-specific behaviors flagged in alignment-tasks. Not a per-page mobile redesign — that lives in each page's own design doc.

---

## Context

Mobile is **almost always for reading** (Pew 2024: 4× more reading-focused than configuring on mobile). v3.1's artifact-first positioning aligns naturally with mobile usage patterns — but only if mobile defaults to consumption, not configuration.

This doc captures four cross-page mobile decisions called out in alignment-tasks §2.12 + general mobile principles for the v3.1 sprint. Per-page docs reference this for mobile sections.

---

## 1. Mobile Default View — Briefs Page

**Decision:** Mobile `/trackers` defaults to **Zone 1** ("This week's briefs" feed) only. Zone 2 ("Your briefs pipeline") and Archive are accessed via tab strip.

**Rationale:** Mobile users return to the app to read this week's brief. Showing the configuration card grid first inverts the dominant job. Tab strip preserves access without occupying default-view real estate.

**Spec (per `watches-design-v4.md` §8):**

```
Tab strip below header:
[ This week (2) ] [ Manage briefs (3) ] [ Archive ]

Default tab: "This week"
Tab state persists in URL hash: #this-week / #manage / #archive
```

**Touch targets:** Tab items `h-12` (48px) for comfortable thumb-tab switching.

---

## 2. Mobile Brief Page — Vertical Scroll, No Horizontal Accordion

**Decision:** On mobile, the UPDATES section uses a vertical "tap to expand inline" pattern instead of an accordion that competes with horizontal scroll.

**Rationale:** Email clients on mobile and most reading apps use vertical-first patterns. Horizontal accordions add interaction cost without payoff in a vertical-scrolling environment.

**Spec (per `brief-page-design-v2.md` §8):**

- HIGH IMPACT signals: full vertical cards, no collapse on mobile
- UPDATES section: tap-to-expand-in-place (not horizontal accordion)
- Tap row → expands inline showing full significance + ACTION + sources
- Tap again or tap collapse-arrow → collapses
- Multiple UPDATES can be expanded simultaneously (no auto-collapse on next tap)
- "Open signal →" link inside expanded view drills to /signal/[id]

**Why this works on mobile:**

- Single column = single source of attention
- No left/right navigation required
- Scroll context preserved when expanding (no jump-to-top)

---

## 3. Mobile Export — Share-Sheet Integration

**Decision:** Export PDF on mobile triggers the native share sheet (iOS Share, Android Share Intent), not a download dialog.

**Rationale:** Mobile users save artifacts to Notes / Books / Files / Drive / share to apps. A direct download to Files folder buries the artifact. Share sheet exposes all destinations.

**Implementation pattern (engineering-tied):**

```
1. User taps "Export PDF" on /brief/[id]
2. PDF generates server-side (or hits cached PDF endpoint)
3. PDF blob downloaded to memory
4. Mobile-specific: invoke `navigator.share({ files: [pdfFile] })` if supported
   - iOS Safari, Chrome Android (recent versions): supports file sharing
   - Fallback: standard download (older browsers)
5. User selects destination from native share sheet
```

**Tier behavior:** Same as desktop — Pro+ for PDF; Business adds CSV.

**Reference:** Substack, Notion, Medium all use share-sheet integration on mobile for "Export" or "Share" of articles.

---

## 4. Mobile Ask — Floating Action Button

**Decision:** On mobile Brief page, "Ask a question about this brief" surfaces as a floating action button (FAB) bottom-right, not a button in the title row.

**Rationale:** Reading on mobile = thumb-on-screen. The dominant next action after reading is "ask a follow-up question." FAB is the established mobile pattern for primary action available throughout scroll.

**Spec:**

- FAB position: `fixed bottom-6 right-6` (above iOS home indicator if present)
- Size: 56 × 56px (Material Design FAB convention)
- Background: `bg-primary text-primary-foreground`
- Icon: `MessageCircle` from lucide-react
- Shadow: `shadow-lg`
- aria-label: "Ask a question about this brief"
- Tap: opens chat panel as bottom sheet (not modal — bottom sheet preserves brief context above)

**Bottom sheet for Ask:**

- Slides up from bottom, occupying ~80% of viewport height
- Brief title visible at top of sheet for context
- Input at bottom, sticky above the sheet's bottom edge
- Send button: `h-11`
- Drag-to-dismiss handle at top of sheet

**Tier gating:** Free + Starter sees FAB; on tap, if `credits_remaining < 1`, shows credit-exhaustion banner inside sheet.

---

## 5. Cross-Page Mobile Principles (referenced by per-page docs)

### 5.1 Touch targets

- All primary CTAs: `h-11` minimum (44px per Apple HIG / Material guidelines)
- Top-nav items, FABs, modal close buttons: `h-12` (48px)
- Inline links and text-buttons: `h-9` acceptable for dense UI but avoid as primary action surfaces

### 5.2 Typography scaling

- Page titles: `text-xl` on mobile (down from `text-2xl` desktop)
- Section headers: `text-base font-semibold` on mobile (`text-lg` desktop)
- Body text: `text-sm` for dense info, `text-base` for reading content
- Honor system font-scale via `text-[length]` where critical readability matters

### 5.3 Reading widths

- Reading content (Brief page, Signal page): `max-w-3xl mx-auto px-4`
- Discovery content (Briefs page Zone 2, Explore): full viewport width with `px-4` padding

### 5.4 Sticky headers

- Marketing site: header sticky
- Authenticated app: header sticky on Briefs / Explore pages
- Brief / Signal pages: NOT sticky — preserves reading flow over persistent navigation

### 5.5 Modal vs bottom sheet

- **Modal**: destructive confirmations (Delete brief, Cancel subscription)
- **Bottom sheet**: action panels with form inputs (Ask, Export options, Quick edit)
- **Drawer (left/right)**: navigation overflow (rare; only on settings nav at narrow widths)

### 5.6 Reduced motion

- All animated transitions wrapped in `motion-reduce:transition-none`
- FAB scale-up on mount: skip if `prefers-reduced-motion: reduce`
- Bottom-sheet slide animations: replace with instant render in reduced-motion

---

## 6. Mobile Verification Checklist (cross-cutting)

### Briefs page (per watches-design-v4 §8)

- [ ] Default mobile view = "This week" tab
- [ ] Tab strip renders with state in URL hash
- [ ] Manage briefs and Archive tabs accessible
- [ ] All tabs `h-12`

### Brief page (per brief-page-design-v2-addendum §8 + this doc §2)

- [ ] HIGH IMPACT signals render full vertical cards
- [ ] UPDATES uses tap-to-expand-in-place (not horizontal accordion)
- [ ] Title row stacks correctly
- [ ] Action buttons `h-11`

### Brief page Ask (per this doc §4)

- [ ] FAB renders bottom-right, 56×56px
- [ ] Tap opens bottom-sheet chat panel
- [ ] Brief context visible at top of sheet
- [ ] Send button `h-11`

### Brief page Export (per this doc §3)

- [ ] Tap Export → invokes `navigator.share()` if supported
- [ ] Fallback to download for older browsers
- [ ] Tier gating preserved (Free / Starter blocked)

### Signal page (per signal-detail-page-design-v4-addendum §8)

- [ ] Title row stacks; Copy citation full-width primary
- [ ] All buttons `h-11`
- [ ] Long-press triggers tier tooltips

### Settings page

- [ ] Two-column desktop → single-column mobile with tab strip nav
- [ ] All form controls `h-11` minimum

### Landing page (anonymous-only, mobile-critical)

- [ ] Hero stacks correctly
- [ ] Persona section: 2-col grid on mobile
- [ ] Pricing tiers: 1-col stack with Pro highlighted at top
- [ ] All CTAs `Button size="lg"` h-11+

### Cross-page

- [ ] Reduced-motion respected on all animated transitions
- [ ] No `text-xs` for primary content (a11y minimum 14px)
- [ ] Native share sheet works for any "Share" action

---

## 7. Implementation Notes

### Component additions

| Component (path)                          | Status                | Notes                                                            |
| ----------------------------------------- | --------------------- | ---------------------------------------------------------------- |
| `src/components/shared/MobileFAB.tsx`     | **NEW**               | Reusable floating action button primitive                        |
| `src/components/shared/BottomSheet.tsx`   | **NEW** or **EXISTS** | Bottom-sheet primitive (might exist in shadcn already as Drawer) |
| `src/components/brief/AskBottomSheet.tsx` | **NEW**               | Mobile-specific Ask UI inside bottom sheet                       |
| `src/lib/mobile/share.ts`                 | **NEW**               | `shareFile()` helper that invokes Web Share API + fallback       |

### Browser support detection

- `navigator.share` and `navigator.canShare({ files: [...] })` for share-sheet PDF
- Fallback: standard `<a download>` link

### Analytics

- `mobile_tab_changed` (page, from_tab, to_tab) — for Briefs tab strip
- `mobile_fab_clicked` (page, action: 'ask')
- `mobile_share_invoked` (page, format: 'pdf' | 'markdown')

---

## 8. Out of scope

- Native iOS / Android app design — web-first only at v3.1
- Push notifications — v3.2 if added
- Offline reading (PWA) — v3.2
- Mobile-specific gesture patterns (swipe to delete, pull to refresh) — defer to per-page if value is clear

---

## 9. Open questions

1. **FAB on iOS web app vs Safari**: PWA-installed app handles FAB position differently. Test both.
2. **Bottom-sheet snap points**: Half-screen vs full-screen vs custom snap. Recommendation: 80% by default with drag-to-collapse to 30%.
3. **Mobile keyboard handling for Ask**: When keyboard opens, bottom sheet should reposition above it. iOS/Android behavior differs — needs cross-platform testing.

These do not block v3.1 launch; per-page mobile sections cover the launch-critical patterns.
