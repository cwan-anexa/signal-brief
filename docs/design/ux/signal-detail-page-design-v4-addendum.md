# Signal Detail Page Design v3 — v3.1 Addendum: Citation & Atomic Export

**Extends:** [`signal-detail-page-design-v3.md`](./signal-detail-page-design-v3.md) (v3)
**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.3
**Date:** 2026-04-22
**Priority:** P2 (post-launch polish)
**Scope:** Minor — add Copy Citation primary CTA + Export Signal as Markdown secondary. No changes to ACTION elevation, risk chips, or graceful-empty.

---

## Context

Signal Detail Page v3 nailed the consumption layout: ACTION elevated, inline risk chips, graceful-empty handling. Reading the page works.

What v3 doesn't address is the **next workflow step**: a signal is the user's most-likely-to-be-cited atom. They paste a single signal into a LinkedIn post, a client email, or a board memo before they ever paste a full brief. Today, that means scrolling, selecting text, copying, and reformatting in their target document.

This addendum adds two affordances at the signal level:

1. **Copy citation** (primary) — one click yields a paste-ready citation block (title + 1-line significance + source URL)
2. **Export signal as Markdown** (secondary) — for users who paste into Notion / Obsidian / Markdown editors

Artifact products (Notion, Substack, Medium) all let users extract atomic pieces. Signals are SignalBrief's atomic piece.

---

## Changes from v3

| #   | Change                                                         | Section | Why                                                                                                                            |
| --- | -------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Add **Copy citation** primary CTA in signal title row          | §3      | Workflow-bridge: turns a read into a publishable artifact in one click. Citations are the dominant downstream use of a signal. |
| 2   | Add **Export signal as Markdown** secondary CTA                | §3      | Power-user pattern for Notion / Obsidian / static-site authors. Mirrors brief-page export, but at the atom.                    |
| 3   | Add a **share-this-signal** secondary affordance (link copy)   | §3      | Signals are individually shareable — share the signal-level deep link, not just the brief. Common in research-heavy workflows. |
| 4   | Citation format spec (publish-grade, not engineering-friendly) | §4      | A citation that looks ugly in Twitter / LinkedIn won't get pasted. Format must read well in the destination.                   |

---

## 1. Context Recap

`/signal/[id]` — the artifact page for a single signal inside a brief. v3 base structure remains:

```
[Signal title row]
[ACTION block — elevated, primary visual weight]
[Significance — synthesized BLUF]
[What Happened — raw facts]
[Why It Matters — context]
[Sources — list with diversity indicator]
[Risk chips — inline where relevant]
```

This addendum adds three CTAs to the title row.

---

## 2. Research Foundation (additive)

| Pattern                                     | Evidence                                                                                                                         | Application                                                            |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| One-click citation = workflow accelerator   | Zotero, Mendeley, Google Scholar all offer "Copy Citation" as primary. Adoption: 70% of academic users (Zotero usage stats 2023) | Copy citation as primary affordance on the signal page                 |
| Atomic export expectation in research tools | Notion (Export page → Markdown), Obsidian (export note), Roam Research (export block)                                            | Export signal as Markdown is a peer of the brief-level export          |
| Deep-link sharing for citations             | Twitter (share specific tweet), Substack (share specific paragraph), Wikipedia (cite specific section)                           | Share signal-level URL distinct from brief-level URL                   |
| Citation format for social/business pasting | LinkedIn studies (Hootsuite 2024): citations with source URL inline get 3× engagement vs orphan claims                           | Citation format includes source URL inline, not just numeric reference |

---

## 3. Title Row Specification

### 3.1 Layout (desktop)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ MiCA enforcement update — three nat'l regulators issue licenses        │
│ from EU Fintech Regulation · Week of April 22, 2026                    │
│                              [Copy citation] [Export ⌄] [Share] [Ask]  │
│ ─────────────────────────────────────────────────────────────────────── │
└──────────────────────────────────────────────────────────────────────────┘
```

- Title: `text-2xl font-bold tracking-tight text-foreground` (desktop)
- Breadcrumb under title: `text-sm text-muted-foreground` with link to parent brief
- Right cluster: `flex gap-2 items-center`, button group right-aligned (or wrapped below title on narrow screens)

### 3.2 Right-cluster buttons

| Button            | Variant                              | Tier behavior                                                                               |
| ----------------- | ------------------------------------ | ------------------------------------------------------------------------------------------- |
| **Copy citation** | `Button variant="default" size="sm"` | All tiers. Copies formatted citation to clipboard. Shows "Copied ✓" feedback for 2 seconds. |
| **Export ⌄**      | `Button variant="outline" size="sm"` | Pro+: Markdown enabled. Free / Starter: disabled with tooltip.                              |
| **Share**         | `Button variant="outline" size="sm"` | All tiers. Copies signal URL `/signal/[id]` to clipboard.                                   |
| **Ask**           | `Button variant="outline" size="sm"` | All tiers (1 credit). Opens chat panel scoped to this signal.                               |

**Why Copy citation gets primary weight:** It's the single most-likely-next-action. Promoting it removes a workflow seam.

### 3.3 Mobile title row

```
┌──────────────────────────────────────┐
│ MiCA enforcement update — three…    │
│ from EU Fintech Regulation          │
│ Week of April 22, 2026              │
│                                      │
│ [Copy citation]                     │
│ [Export] [Share] [Ask]              │
│ ─────────────────────────────────── │
└──────────────────────────────────────┘
```

- Title full width
- Breadcrumb wraps to two lines
- Copy citation gets its own row (full width, `Button size="lg"`) — emphasizes primary action
- Other actions stack in a row below

---

## 4. Citation Format Specification

### 4.1 Default citation format (clipboard payload)

```
{Signal title}. {1-line significance}. SignalBrief, {Brief title}, Week of {Date}. {Primary source URL}
```

**Example:**

```
Three EU national regulators issue first MiCA licenses to crypto firms. The licensing wave signals MiCA's enforcement framework is operational, accelerating the timeline for compliant firms to scale across the bloc. SignalBrief, EU Fintech Regulation, Week of April 22, 2026. https://example.com/source-article
```

**Why this format:**

- Title first (the claim)
- Significance second (the so-what)
- Attribution chain (SignalBrief → which brief → which week)
- Source URL last (verifiable)

This reads naturally in LinkedIn, X, Slack, email, and any plain-text destination. No markdown syntax — markdown belongs in the Markdown export, not the citation.

### 4.2 Tone alternates (future v3.2 — flagged but not implemented)

Provide a small dropdown next to "Copy citation" for format style:

- **Default**: Above format
- **Inline link**: Title + significance + "([source](URL))" — for markdown destinations
- **Academic-ish**: Title + "(SignalBrief, Apr 2026)" + URL — for memo-style writing

Not in this addendum; flagged as v3.2.

### 4.3 Markdown export format

```markdown
## Three EU national regulators issue first MiCA licenses to crypto firms

> The licensing wave signals MiCA's enforcement framework is operational, accelerating the timeline for compliant firms to scale across the bloc.

**ACTION:** Compliance teams should map exposure across the three regulator jurisdictions and prioritize license-application sequencing.

**Sources:**

- [Source 1 title](https://example.com/source-article-1)
- [Source 2 title](https://example.com/source-article-2)
- [Source 3 title](https://example.com/source-article-3)

— from [EU Fintech Regulation, Week of April 22, 2026](https://signalbrief.com/brief/abc123)
```

**Why this structure:**

- H2 heading (so it nests cleanly inside a Notion / Obsidian doc)
- Significance as blockquote (visual emphasis matches its semantic role)
- ACTION callout preserved
- Sources as proper Markdown list with link text
- Footer linking back to the brief (preserves attribution chain)

---

## 5. UI Specifications (additive)

### 5.1 Copy feedback

After clicking "Copy citation" or "Share":

- Button label momentarily changes to "Copied ✓"
- Background shifts to `bg-green-500/10` for 2 seconds
- Reverts to default state with `transition-colors duration-300`
- `aria-live="polite"` announces "Citation copied to clipboard" / "Link copied to clipboard"

### 5.2 Export Markdown disabled state (Free / Starter)

- Button label: "Export ⌄"
- Cursor: `cursor-help`
- Tooltip on hover: "Export signal as Markdown · Pro feature — from $19.99/mo"
- Click on disabled button opens upgrade modal (does not silently fail)

### 5.3 Title row on narrow screens

When viewport `<md` (~<768px), the title-row right cluster wraps below the breadcrumb. Copy citation gets its own row at `Button size="lg"` for clear primary affordance; the other three (Export, Share, Ask) sit in a horizontal row below at `Button size="sm"`.

---

## 6. Content Strategy (additive)

### Microcopy

| Surface                                      | Copy                                                               |
| -------------------------------------------- | ------------------------------------------------------------------ |
| Copy citation button label (default)         | "Copy citation"                                                    |
| Copy citation button label (after click, 2s) | "Copied ✓"                                                         |
| Copy citation aria-live announcement         | "Citation copied to clipboard"                                     |
| Export tooltip (Free / Starter)              | "Export signal as Markdown · Pro feature — from $19.99/mo"         |
| Export dropdown options (Pro+)               | "Markdown" (only option in v3.1; PDF and CSV are brief-level only) |
| Share button label                           | "Share"                                                            |
| Share button label (after click, 2s)         | "Link copied ✓"                                                    |
| Ask button label                             | "Ask"                                                              |

### Words to avoid in this addendum

- "Reference" (instead of "citation") — citation is more workflow-recognizable
- "Quote" — implies verbatim text; signal is synthesized, not quoted
- "Snippet" / "Snip" — informal; signal-as-citation deserves more weight

---

## 7. Anonymous (Shared-Link) Variant

When `/signal/[id]` is opened anonymously:

- **Copy citation** — enabled (anonymous viewers can also cite)
- **Export ⌄** — gated; tooltip "Sign up to export"
- **Share** — enabled
- **Ask** — gated; tooltip "Sign up to ask follow-up questions"
- **Page footer**: "Like this signal? [Get a weekly brief on EU Fintech Regulation]" — same anonymous-conversion pattern as Brief page

---

## 8. Mobile Responsive Behavior

### Title row

- Title `text-xl`, full width
- Breadcrumb wraps
- Copy citation full-width primary button on its own row, `Button size="lg"`, `h-12`
- Export / Share / Ask in a horizontal `flex gap-2` row below, each `Button size="sm"`, `h-11`

### Tooltip behavior on mobile

- Tier-gated tooltips trigger on long-press (700ms)

### Copy feedback on mobile

- Same "Copied ✓" 2-second feedback
- aria-live announcement reads through screen reader

---

## 9. Verification Checklist

### Title row CTAs

- [ ] Right cluster shows Copy citation, Export, Share, Ask buttons in this order
- [ ] Copy citation is `variant="default"` (primary weight) on desktop and `size="lg"` on mobile
- [ ] Export disabled on Free / Starter with hover tooltip per §5.2
- [ ] Share copies signal URL (not brief URL) to clipboard
- [ ] Ask opens chat panel scoped to this signal

### Citation format

- [ ] Output exactly matches §4.1 format
- [ ] Title, significance, attribution chain, primary source URL all present
- [ ] No markdown syntax in clipboard payload
- [ ] Edge case: signal with multiple sources — citation uses primary source only

### Markdown export

- [ ] Output matches §4.3 structure
- [ ] H2 title, blockquote significance, ACTION callout, sources list, footer attribution all present
- [ ] All links use proper Markdown `[text](url)` syntax
- [ ] Footer links back to parent brief

### Feedback states

- [ ] "Copied ✓" feedback visible for 2 seconds after click
- [ ] aria-live announcement fires
- [ ] Background tint on success per §5.1

### Mobile

- [ ] Title row stacks correctly at `<md`
- [ ] Copy citation full-width, primary on mobile
- [ ] Long-press triggers tier tooltip on Export
- [ ] All interactive elements `h-11` minimum

### Vocabulary (per word-level audit §1)

- [ ] No "snippet" / "quote" / "reference" — only "citation"
- [ ] "Signal" used consistently for the atomic unit
- [ ] No "daily" framing anywhere on the page

### Done-criteria from alignment-tasks §6

- [ ] Doc references core-design-philosophy.md as source
- [ ] No "daily / real-time / live / alert / dashboard" framing
- [ ] Implemented page passes browser review for "supports periodic workflow"

### Build

- [ ] `pnpm tsc --noEmit` — no type errors
- [ ] `pnpm build` — successful

---

## Implementation Notes

### Component changes

| Component                                               | Change                                                                            |
| ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `src/components/signal/SignalTitle.tsx` (or equivalent) | Add right-cluster button group; Copy citation primary; Export/Share/Ask secondary |
| `src/components/signal/CopyCitationButton.tsx` (NEW)    | Encapsulates citation formatting + clipboard copy + feedback state                |
| `src/components/signal/ShareSignalButton.tsx` (NEW)     | Copies signal URL; same feedback pattern                                          |
| `src/components/signal/ExportMarkdownButton.tsx` (NEW)  | Tier-gated; renders Markdown payload + triggers download                          |
| `src/lib/citation.ts` (NEW)                             | `formatCitation(signal, brief)` returns the §4.1 string                           |
| `src/lib/signal-markdown.ts` (NEW)                      | `formatSignalMarkdown(signal, brief)` returns the §4.3 markdown                   |

### Data needs

All data needed is already loaded for the signal page (signal record, parent brief reference, sources). No new API calls required.

### Analytics

- `signal_citation_copied` — `{signal_id, brief_id, tier}`
- `signal_markdown_exported` — `{signal_id, brief_id, tier}`
- `signal_link_shared` — `{signal_id, brief_id, tier}`

---

## Out of scope for this addendum

- Citation format alternates (default-only in v3.1; alternates flagged for v3.2)
- PDF export at signal level (PDF is brief-level export only — signal is too small for PDF)
- Pre-formatted citations for specific destinations (Twitter card, LinkedIn post template) — v3.2 if data shows demand

---

## Open questions

1. **Should "Copy citation" generate without significance** if significance is too long for some destinations (Twitter has 280-char limit)? A short-form citation variant could help. v3.2.
2. **Pre-cached Markdown export** at signal-detail load time vs on-click generation — engineering perf trade-off.
3. **Copy as image** for Twitter / Instagram destinations? Common in research-quote sharing tools (e.g., Readwise). v3.2 candidate.

These do not block v3.1 launch.
