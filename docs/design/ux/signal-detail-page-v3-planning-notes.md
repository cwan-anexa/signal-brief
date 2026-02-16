# Signal Detail Page v3: Planning Notes & Analysis

**Date:** 2026-02-16
**Plan file:** `/Users/tszfungwan/.claude/plans/mighty-twirling-shell.md`
**Design document:** `signal-detail-page-design-v3.md` (forthcoming)

---

## Critical Analysis Summary

This document captures the planning process for Signal Detail Page v3, which addresses three key findings:

1. **Typography & Readability Issues** — The page text felt unstructured, with inconsistent alignment and poor readability in dense sections
2. **Cognitive Overload** — The page tried to serve 3 distinct cognitive modes (scan + read + explore) on a single URL
3. **Information Architecture** — Intelligence Assist didn't belong inline; it added ~6 chunks + ~5 micro-decisions of cognitive noise

---

## Evidence-Backed Design Principles

### Cognitive Load Theory

**Working Memory Limit: 4±1 chunks**
- Source: Cowan 2001; updated from Miller's classic 7±2
- Application: Signal detail page v2 presented 20+ chunks across 8 zones — exceeding cognitive capacity

**Decision Fatigue Degradation**
- 76% of global workforce report information overloading causes daily stress/anxiety
- Each micro-decision (expand section? read source? try prompt?) depletes cognitive resources meant for the *actual* business decision
- Source: Rashid 2024, ScienceDirect research on decision fatigue

**Attention Drops Below Fold**
- 57% of viewing time spent above the fold (eyetracking study: 57,453 fixations)
- By 2nd screenful: ~20% attention; by 3rd: negligible
- Source: [NN/g Scrolling and Attention Research](https://www.nngroup.com/articles/scrolling-and-attention-original-research/)

**Information Scent & Scrolling**
- Users decide whether to scroll based on "information scent" of visible content
- If page doesn't signal value above fold, users abandon without scrolling
- Source: [NN/g Information Foraging Theory](https://www.nngroup.com/articles/information-foraging/)

### Reading vs Interaction Design

**Key Principle: Never Mix Cognitive Modes**

The signal detail page v2 tried to serve three modes on one surface:

| Mode | Purpose | Cognitive Type | Time Commitment |
|------|---------|----------------|-----------------|
| **Scan** | "Should I care?" | Passive pattern recognition | 5-8 seconds |
| **Read** | "Give me full context" | Sustained comprehension | 3-5 minutes |
| **Explore** | "I have deeper questions" | Active query + evaluation | 5+ minutes |

**Problem:** Each mode requires a different cognitive posture. Mixing them means:
- Scanners see Intelligence Assist buttons in peripheral vision (noise)
- Readers encounter IA mid-content (context-switch cost)
- Explorers must scroll past content already scanned (friction)

**Design Principle (Bloomberg UX):** ["Conceal complexity from the user, to prevent confusion or workflow disruption."](https://www.bloomberg.com/company/stories/how-bloomberg-terminal-ux-designers-conceal-complexity/)

**Reference:** Krug's *Don't Make Me Think* (Ch. 3) — Every element not directly relevant to current task adds cognitive noise, even if unused.

### Peer Product Patterns

- **Bloomberg Terminal:** Alert (scan) → Separate investigation workspace (explore)
- **Palantir Foundry:** Alert detail (read) → Separate investigation workspace (explore)
- **Linear:** Issue detail (read) → Comments section clearly separated (interact)
- **ChatGPT Canvas / GitHub Copilot:** Content side panel → AI Assistant side panel (parallel surfaces)

---

## V3 Redesign: 9 Changes

### 1. Accordion Sections (Structural)
- SITUATION, IMPACT & OUTLOOK collapsed by default
- ACTION expanded by default (executive priority)
- Reduces ~7 screens → ~2-3 screens

### 2. Merge OUTLOOK into IMPACT (Cognitive Load)
- Reduces section count from 4 → 3
- Temporal distinction (current vs future) preserved via "What's Next" sub-label
- Reduces decision points

### 3. Collapse SOURCES (Cognitive Load)
- Most executives trust AI synthesis; source verification is low-frequency
- Removes 3-5 visible blocks from page
- Users can expand if evidence matters

### 4. Section Dividers + Spacing (Readability)
- `border-b border-border/50` between sections
- Spacing: `mt-10 pb-10` (from `mt-8`)
- Breaks monotonous "label → bullets" rhythm

### 5. Flush Left Bullets (Readability)
- Remove `list-disc pl-5`
- Use em dash `—` prefix in `text-muted-foreground`
- McKinsey/Bloomberg convention: consistent left baseline
- Fixes the "random alignment" feel

### 6. Section Content → text-base (Readability)
- 16px (text-base) instead of 14px (text-sm)
- NN/g: 16px minimum for body text
- Creates proper typography hierarchy

### 7. Intelligence Assist → Right Panel / Bottom Sheet (Architecture)
- **Desktop:** Fixed right-side panel (~420px)
- **Mobile:** Bottom sheet (draggable, ~85vh)
- Separates "reading" from "exploration"
- Allows reference-while-querying (Baymard: +30-40% query quality)
- All IA features preserved in panel

### 8. "Get Analysis" in Metadata Row (IA Entry)
- Replaces v2's "Ask ↓" anchor link
- Opens right panel (desktop) or bottom sheet (mobile)
- Minimal visual footprint

### 9. Remove Mobile Sticky "Ask" Bar (Cleanup)
- Eliminates persistent visual element
- "Get Analysis" in metadata row handles both devices

---

## Cognitive Load Reduction

| Metric | V2 | V3 | Change |
|--------|----|----|--------|
| Visible zones (no interaction) | ~8 | ~4 | **-50%** |
| Micro-decisions on page | ~12-15 | ~5-6 | **-50%** |
| Scroll depth | ~7 screens | ~2 screens | **-71%** |
| Cognitive modes on page | 3 | 2 | **Reading + Scan** |

---

## Implementation Notes

- All existing v2 features preserved (action teaser, valence border, skeleton loading, profile collection, two-tier IA, etc.)
- IA panel maintains all smart prompt logic, follow-ups, Deep Research tier, response formatting
- Accessibility enhanced: aria-expanded, keyboard nav on accordion, focus trap on panel
- Nomenclature: signal (not development), watch (not tracker), brief (not digest)

---

## References

- [Cognitive Load | Laws of UX](https://lawsofux.com/cognitive-load/)
- [NN/g Scrolling and Attention Research](https://www.nngroup.com/articles/scrolling-and-attention-original-research/)
- [NN/g Information Foraging](https://www.nngroup.com/articles/information-foraging/)
- [Where should AI sit in your UI? | UX Collective](https://uxdesign.cc/where-should-ai-sit-in-your-ui-1710a258390e/)
- [Bloomberg UX: Concealing Complexity](https://www.bloomberg.com/company/stories/how-bloomberg-terminal-ux-designers-conceal-complexity/)
- Cowan, N. (2001). The magical number 4 in short-term memory
- Rashid, A. (2024). Decision Fatigue in Organizations
- Krug, S. *Don't Make Me Think*, Ch. 3 — Omitting Words
