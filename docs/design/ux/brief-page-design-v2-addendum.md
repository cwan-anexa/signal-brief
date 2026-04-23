# Brief Page Design v2 — v3.1 Addendum: Artifact-Frame Title Row

**Extends:** [`brief-page-design-v2.md`](./brief-page-design-v2.md) (v2)
**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.2
**Date:** 2026-04-22
**Priority:** P1 (post-launch polish; v2 base ships first, addendum follows)
**Scope:** Minor — title-row affordances + timestamp discipline + footer cue. No structural changes to signal layout.

---

## Context

Brief Page v2 dropped the Executive Summary and strengthened per-signal information — the right structural call. v2's signal layout, HIGH IMPACT / UPDATES tiering, and amber semantics all stay.

What v2 didn't tighten is **artifact-product framing**: the title row, the timestamp, and the page footer. Artifact products (Notion, Substack, Google Docs, Medium) all share the same title-row anatomy: title left, share/export right, persistent absolute timestamp underneath. v2 has the share affordance buried (or in a menu) and the timestamp may render relatively in places.

This addendum tightens those three elements.

---

## Changes from v2

| #   | Change                                                                                                                             | Section | Why                                                                                                                                                                                 |
| --- | ---------------------------------------------------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Title-row right cluster: Share · Export PDF · Export Markdown** (Pro+ tier-gated; Free / Starter see upsell tooltip)             | §3      | Artifact products place share next to the title, not in a footer or hamburger menu. Failing this breaks the "Artifact, Not Alert" framing — alerts have no share.                   |
| 2   | **Timestamp under title is absolute and primary**: "Week of April 22, 2026 · Delivered Monday 6:00 AM" — no relative-time fallback | §3      | The brief is a record of a week. Relative time ("2 days ago") loses meaning when the user opens it next month from archive or a shared link.                                        |
| 3   | **Strip "last updated" / "as of" language anywhere on the page**                                                                   | §3, §6  | The brief is a final artifact for that week. "Last updated" implies a live document. (For mid-week regen flows, stamp the regenerated copy with a new "Generated" line — see §3.4.) |
| 4   | **Add page footer "Next brief arrives Monday April 29" (relative-anchored to brief's delivery cadence, computed from config)**     | §4      | Reading the brief should naturally close with the rhythm cue: "more coming next Monday." Subscription-product convention (Substack: "Subscribe to never miss next week's post").    |

---

## 1. Context Recap

`/brief/[id]` — the artifact page for a single delivered weekly brief. v2 base structure remains:

```
[Brief title row]
[HIGH IMPACT signals — full cards]
[UPDATES section — collapsed rows, tap-to-expand]
[(end of content)]
```

This addendum modifies the title row, the timestamp under it, and adds a footer rhythm cue.

---

## 2. Research Foundation (additive)

| Pattern                                    | Evidence                                                                                                               | Application                                                             |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Title-adjacent share = artifact convention | Notion (Share top-right), Substack (Share + Like at top), Medium (top-right Share menu), Google Docs (top-right Share) | Place Share + Export controls in a right cluster on the brief title row |
| Absolute timestamps for persistent content | NN/g "Date Stamps in Web Page Design" (2024)                                                                           | "Week of April 22, 2026" — absolute, no relative ("2 days ago")         |
| Subscription rhythm cue                    | Substack: "Next post by Mon, Apr 29"; Morning Brew end-of-email: "See you tomorrow"                                    | Page footer with next delivery date                                     |
| PDF export expectation in artifact tools   | Notion (export → PDF/MD/HTML), Substack (export to PDF), Google Docs (download), Medium (download as Markdown)         | PDF and Markdown are first-class export formats; tier-gated per pricing |

---

## 3. Title Row Specification

### 3.1 Layout (desktop)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ EU Fintech Regulation                       [Share] [Export ⌄] [Ask ⌄] │
│ Week of April 22, 2026 · Delivered Monday 6:00 AM                       │
│                                                                          │
│ ─────────────────────────────────────────────────────────────────────── │
└──────────────────────────────────────────────────────────────────────────┘
```

- Title: `text-2xl font-bold tracking-tight text-foreground` (desktop), `text-xl` (mobile)
- Right cluster: `flex gap-2 items-center`, button group right-aligned
- Timestamp: `text-sm text-muted-foreground` immediately under title
- Subtle horizontal rule below: `border-b border-border/50 mt-4 mb-6`

### 3.2 Right cluster — buttons

| Button       | Variant                              | Tier behavior                                                                                                      |
| ------------ | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| **Share**    | `Button variant="outline" size="sm"` | All tiers. Opens share sheet (copy URL + OG preview). Tracks `share_created` analytics event.                      |
| **Export ⌄** | `Button variant="outline" size="sm"` | Pro+: dropdown shows PDF, Markdown (+ CSV for Business). Free / Starter: button visible but disabled with tooltip. |
| **Ask ⌄**    | `Button variant="default" size="sm"` | All tiers (1 credit per question). Opens chat panel anchored to this brief.                                        |

**Export tooltip for Free / Starter:**

> Export to PDF · Pro feature — from $19.99/mo

Tooltip uses `cursor-help` cursor; click on disabled Export button opens the upgrade modal directly.

### 3.3 Timestamp specification

**Format (always):**

```
Week of {Month} {Day}, {Year} · Delivered {DayName} {Time}
```

**Examples:**

- "Week of April 22, 2026 · Delivered Monday 6:00 AM"
- "Week of April 22, 2026 · Delivered Thursday 7:30 AM" (when user configured a different delivery day)

**Generation logic:**

- `Week of` = ISO week start of the brief's `delivery_date` (Monday 00:00 UTC, formatted in user locale)
- `Delivered {DayName} {Time}` = the actual delivery moment from the digest record (`digests.created_at` or `email_sent_at`, formatted in user timezone)

**Banned formats anywhere on the page:**

- Relative: "2 days ago", "earlier today", "this morning"
- Vague absolute: "April 22" (no year), "Monday" (no date)
- Ambiguous: "Today's brief" (use the absolute Week-of stamp)

### 3.4 Mid-week regeneration handling

When a user manually regenerates a brief (8 credits — see §2.8 Credit UI), the regenerated brief overwrites the artifact for that week. The timestamp updates to:

```
Week of April 22, 2026 · Originally delivered Monday 6:00 AM
                       · Regenerated Wednesday 2:14 PM
```

This is the **only** place on the page where two timestamps coexist. The "Originally delivered" line preserves rhythm; the "Regenerated" line preserves audit transparency. Both absolute. No relative time.

### 3.5 Mobile title row

```
┌──────────────────────────────────────┐
│ EU Fintech Regulation               │
│ Week of April 22, 2026              │
│ Delivered Monday 6:00 AM            │
│                                      │
│ [Share] [Export] [Ask]              │
│ ─────────────────────────────────── │
└──────────────────────────────────────┘
```

- Title takes full width
- Timestamp wraps to two lines (Week-of / Delivered)
- Action buttons stack into a horizontal row below the timestamp, full-width with `gap-2`
- All buttons `h-11` for touch targets

---

## 4. Footer Specification

After the last signal in the brief (or after the UPDATES accordion if expanded), append a centered footer block:

```
                  ─ ─ ─ ─

           Next brief arrives Monday, April 29
              [Edit delivery schedule]
```

**Specs:**

- Container: `mt-12 pt-8 border-t border-border/50 text-center`
- Primary text: `text-sm text-muted-foreground`
- Edit link: `Button variant="link" size="sm"` linking to `/watch/[id]/edit`
- "Next brief arrives" date: computed from brief's `delivery_day_of_week` config + current week + 7 days

**Variants:**

| User state                                   | Footer copy                                                                              |
| -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Paid, scheduled (default)                    | "Next brief arrives Monday, April 29"                                                    |
| Paid, scheduled, brief paused                | "This brief is paused. [Resume schedule]"                                                |
| Free user (no autopilot)                     | "Generate this brief again anytime — 8 credits per regeneration."                        |
| Cap reached (paid, but regenerated mid-week) | "You've used your weekly slot. Next scheduled brief: Monday, April 29."                  |
| Anonymous viewer (shared link)               | "Like this? [Get your own weekly brief on EU Fintech Regulation]" — see Share Page §2.11 |

**Why this footer?**
The brief's reading experience should close with a rhythm cue, not a void. Subscription products (Substack, Morning Brew) all close with a "see you next time" cue. It also gives the user an obvious way to adjust the delivery cadence at the moment they're thinking about consumption pace.

---

## 5. UI Specifications

### 5.1 Right-cluster button visual states

**Default:**

```
[Share]   border-input bg-background hover:bg-accent
[Export ⌄] border-input bg-background hover:bg-accent
[Ask ⌄]   bg-primary text-primary-foreground hover:bg-primary/90
```

**Disabled (Export for Free / Starter):**

```
[Export ⌄] border-input bg-background text-muted-foreground cursor-help
```

**Loading (Export PDF in progress):**

```
[Exporting…] disabled with spinner
```

### 5.2 Title row container

- Padding: `pt-6 pb-0` (the horizontal rule provides bottom spacing)
- Container: `max-w-3xl mx-auto px-4` (matches v2 reading-width)
- Sticky behavior: **No sticky title row** for v3.1; reading flow over persistent navigation

### 5.3 Footer container

- Margin: `mt-16 mb-8`
- Top border: `border-t border-border/50`
- Padding: `pt-8`
- Center align all content
- "Edit delivery schedule" inline link below the date line, separated by `mt-2`

---

## 6. Content Strategy (additive)

### Words to add for v3.1

- "Week of [Date]" — the canonical absolute timestamp prefix
- "Delivered" — the verb for when the brief reached the user (replaces "generated", "created", "published")
- "Next brief arrives [DayName], [Date]" — the rhythm cue, always positive ("arrives" not "is due")

### Words to remove for v3.1 (audit pass)

- "Last updated" → remove from page entirely
- "As of" → remove from page entirely
- "Today's brief" → replace with "Week of [Date]" stamp
- "Generated [time] ago" → replace with absolute "Delivered [DayName] [Time]"
- "Live" / "Real-time" / "Streaming" → remove

### Tier-gating microcopy

| Surface                  | Free / Starter                                   | Pro                          | Business                          |
| ------------------------ | ------------------------------------------------ | ---------------------------- | --------------------------------- |
| Export button label      | "Export ⌄" (disabled, tooltip)                   | "Export ⌄" (PDF + Markdown)  | "Export ⌄" (PDF + Markdown + CSV) |
| Export tooltip           | "Export to PDF · Pro feature — from $19.99/mo"   | (none)                       | (none)                            |
| Footer (paid, scheduled) | n/a                                              | "Next brief arrives Monday…" | "Next brief arrives Monday…"      |
| Footer (Free)            | "Generate this brief again anytime — 8 credits." | n/a                          | n/a                               |

---

## 7. Anonymous (Shared-Link) Variant

When the brief is opened via a `/share/[id]` route (anonymous viewer), the title row adapts:

- **Share button**: enabled (lets the visitor re-share)
- **Export button**: visible but gated behind sign-up — "Sign up to export"
- **Ask button**: visible but gated behind sign-up — "Sign up to ask"
- **Footer**: replaced with anonymous-conversion CTA per share-page-design.md (§2.11)
- **Timestamp**: same absolute format, with "Shared by [Name]" prefix as a `text-xs text-muted-foreground` line above the title

Detail handled in the Share Page design doc — this addendum only flags the integration points.

---

## 8. Mobile Responsive Behavior

### Title row

- Title `text-xl`, full width
- Timestamp wraps to two lines on `<sm` breakpoint
- Button row stacks below, `flex gap-2`, all `h-11` touch targets
- Export tooltip for Free / Starter triggers on long-press (700ms) instead of hover

### Footer

- Same centered layout
- "Edit delivery schedule" link `h-11` touch target
- Shared variant: anonymous CTA gets `Button size="lg"` for prominence

---

## 9. Verification Checklist

### Title row

- [ ] Title `text-2xl font-bold` (desktop) / `text-xl` (mobile), left-aligned
- [ ] Right cluster shows Share, Export, Ask buttons in this order
- [ ] Export button disabled on Free / Starter with hover tooltip
- [ ] Export tooltip text matches §3.2 exactly
- [ ] Click on disabled Export opens upgrade modal
- [ ] Timestamp under title in absolute format only (no "ago")

### Timestamp discipline

- [ ] Format matches §3.3 exactly
- [ ] No instances of "last updated", "as of", "today's brief", "X ago" anywhere on page
- [ ] Regenerated briefs show both Originally / Regenerated lines per §3.4

### Footer

- [ ] Footer renders below all content with top border + center alignment
- [ ] "Next brief arrives [DayName], [Date]" computed correctly
- [ ] "Edit delivery schedule" link points to `/watch/[id]/edit`
- [ ] Variant copy matches §4 table for each user state
- [ ] Anonymous variant per share-page integration

### Mobile

- [ ] Title row stacks correctly at `<sm`
- [ ] All buttons `h-11` touch target
- [ ] Long-press triggers tier tooltip on Export
- [ ] Footer "Edit delivery schedule" `h-11` touch target

### Vocabulary (per word-level audit §1)

- [ ] No "daily" framing on the brief page
- [ ] No "today's brief" — only Week-of stamp
- [ ] "Delivered" verb used consistently for when the brief arrived

### Done-criteria from alignment-tasks §6

- [ ] Doc references core-design-philosophy.md as source
- [ ] No "daily / real-time / live / alert / dashboard" framing
- [ ] Implemented page passes browser review for "supports periodic workflow"

### Build

- [ ] `pnpm tsc --noEmit` — no type errors
- [ ] `pnpm build` — successful
- [ ] Visual check on /brief/[id] in dev mode

---

## Implementation Notes

### Component changes (engineering-handoff)

| Component (path)                                      | Change                                                                                         |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `src/components/brief/BriefTitle.tsx` (or equivalent) | Add right-cluster button group; render timestamp directly below title in absolute format       |
| `src/components/brief/BriefFooter.tsx` (NEW)          | Centered footer with "Next brief arrives" + Edit link; variant logic per user state            |
| `src/components/brief/ExportButton.tsx` (NEW)         | Tier-gated Export dropdown with tooltip; integrates with PDF + Markdown + CSV export endpoints |
| `src/components/brief/ShareButton.tsx` (existing)     | No change beyond placement                                                                     |
| `src/lib/dates.ts` (or equivalent)                    | Add `formatBriefTimestamp()` helper that returns "Week of…" + "Delivered…" pair                |

### Data needs

- Brief's `delivery_day_of_week` and `delivery_time` (UTC) from `trackers` config — needed to compute Next-brief-arrives date
- `digests.created_at` and `digests.email_sent_at` — needed for "Delivered" line
- Optional `digests.regenerated_at` field — needed for mid-week regen handling (may require schema add)

### Analytics

- Add `brief_export_clicked` event with `{format: 'pdf'|'markdown'|'csv', tier: '...'}` properties
- Add `brief_export_blocked_upsell_shown` event when Free / Starter user clicks disabled Export
- Existing `share_created` continues to fire from Share button

---

## Out of scope for this addendum

- Changes to signal cards / HIGH IMPACT layout (kept from v2)
- Changes to UPDATES accordion behavior (kept from v2)
- Changes to Ask Q&A flow (kept from v2; Ask button placement is the only update)
- New export formats beyond PDF / Markdown / CSV
- Email-rendered version of the brief (covered separately in Weekly Email design — §2.9)

---

## Open questions

1. **Sticky title row on long briefs?** With UPDATES expanded, briefs can run >2000px. A sticky title with persistent Share/Export might help. v3.2 candidate.
2. **Pre-generated PDF?** Currently PDFs are generated on click (a few seconds). For Pro+ with frequent export, pre-generating a PDF at brief-delivery time and linking directly would be instant. Engineering trade-off.
3. **"Edit delivery schedule" inline?** A dropdown with Mon/Tue/…/Sat options that updates without navigation could reduce one click. v3.2 candidate.

These do not block the v3.1 launch alignment.
