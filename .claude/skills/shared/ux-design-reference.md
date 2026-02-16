# UX Design Reference

## Purpose

This document defines the UX design standards for all UX design skills (`ux-design-original`, `ux-design-iteration`, `ux-design-critical-redesign`).

All ux-design skills MUST read and follow these principles, deliverables, and workflows.

---

## Hierarchy of Design Authority

1. **Core Philosophy** (highest) - Never violate these principles (Decision-First Framework, BLUF, progressive disclosure, executive audience needs)
2. **Design Theme** - Follow unless there's a research-backed reason to deviate (document the rationale if deviating)
3. **Existing Patterns** - Reuse established UI patterns from other pages for consistency; propose new patterns only when existing ones don't solve the problem

---

## Target Audience

**Primary**: C-suite executives, company decision-makers, SMB owner-operators, professional operators

**Characteristics**:
- Time-poor (5-8 sec decision window per screen)
- Decision-oriented (consume information to act, not to know)
- Risk-aware (need to spot threats before they become problems)
- Low tolerance for noise, marketing-speak, or visual clutter
- Share-to-team workflow (scan, decide what matters, forward)

**Mental Model** - Every design must pass two tests:
1. **"Does this help me make a decision faster?"** - If no, remove it
2. **"Does this surface risk early, uncover risk buried in noise?"** - If no, reconsider priority/placement

---

## Core Design Principles

Apply these principles to ALL design planning:

### 1. Decision Over Noise
- Show synthesized insight, not raw data
- Surface actions, not just facts
- Prioritize with visual hierarchy, not equal-weight lists

### 2. Risk Surfacing Over Information Overload
- Elevate warnings, contradictions, and outlier signals
- Use semantic color (amber) for attention/risk, not decoration
- Structure content to reveal "what could go wrong" alongside "what happened"

### 3. Clarity Over Confusion
- Labeled structured sections (SITUATION, IMPACT, ACTION, OUTLOOK)
- Semantic color usage (amber = attention, not error)
- Clear information hierarchy with structural labels

### 4. Reduce Mental Load Through Automation
- AI does cognitive work (parsing, synthesizing, prioritizing, identifying risks)
- User mental effort near zero
- Pre-set options over free-form input

### 5. Relevant Intelligence, Not Generic News
- Specificity and personalization over broad categories
- Context-aware recommendations (role, industry, company size)

---

## Design Plan Deliverables

Your design plan MUST include all 9 sections:

### 1. Context & Problem
- Why this design is needed
- What user need it addresses (frame in terms of decision-making and risk awareness)
- What current state fails to achieve
- What the page/component must do (user goals)

### 2. Research Foundation
- Industry conventions from peer products (Bloomberg Terminal, Palantir, Stripe, Linear, AlphaSense, CB Insights, etc.)
- UX research citations (Nielsen Norman Group, Baymard Institute, Carbon Design System, etc.)
- Include year of research/study and link to source when available
- Explain why each pattern applies to our executive audience

### 3. User Flow
- Step-by-step interaction sequence
- Decision points and user intent at each step
- How risk signals are surfaced at each level

### 4. Page/Component Structure
- Hierarchical breakdown of sections/elements
- Purpose for each element (what decision it supports, what risk it reveals)
- Progressive disclosure levels (what appears when)
- What gets removed vs what gets added (justify both)

### 5. UI Specifications

For each element specify:

**Layout**:
- Grid/single-column, spacing (using 4px scale), responsive breakpoints (mobile/tablet/desktop)

**Typography**:
- Tailwind text size, font weight, color token (e.g., `text-sm font-semibold text-foreground`)

**Visual Treatment**:
- Borders, backgrounds, semantic colors (specify token names: `--primary`, `--amber-500`, `--muted/50`)

**Interactive States**:
- Hover, active, focus, disabled, loading (with transitions)

**Accessibility**:
- WCAG AA compliance (4.5:1 contrast)
- Focus states, touch targets (32px desktop, 44px mobile)
- Screen reader labels

### 6. Content Strategy
- What content appears where (and why)
- What gets hidden/shown based on user state or context
- How risk signals are identified and elevated
- Progressive disclosure logic (when to drill deeper)

### 7. Anonymous vs Authenticated Variants
- How experience differs by user state
- Follow "Show, Don't Gate" principle (100% content visible, actions require auth)
- Conversion CTA placement (contextual, not aggressive)

### 8. Mobile Responsive Behavior
- Specific breakpoint adaptations (sm/md/lg)
- What changes in layout, typography, spacing
- Touch target verification

### 9. Verification Checklist
- Concrete, testable criteria for successful implementation
- Include both UX (interaction flow works) and UI (visual specs met)

---

## Research & Evidence Requirements

- **Cite sources** for all design decisions - Never say "industry standard" without naming examples
- **Reference peer products** by name when using established patterns (e.g., "Bloomberg Terminal uses left accent bars for priority signals because...")
- **Include research year** when citing studies (e.g., "NN/g 2024 found that...")
- **Link to sources** when available (use markdown links)
- **Explain applicability** - Why this research/pattern applies to our executive audience specifically

---

## Design System Constraints

- **UI Framework**: shadcn/ui components (New York style) + Tailwind CSS 4 only
- **Color Tokens**: Use semantic tokens from design-theme.md (`--primary`, `--accent`, `--muted`, `--amber-500` for attention/risk, etc.)
- **Layout Patterns**:
  - Card grids (3-col → 2-col → 1-col) for discovery/browsing
  - Single-column (`max-w-3xl`) for reading/triage
  - Progressive disclosure hierarchy (overview → triage → deep dive)
- **Accessibility**: All interactive elements must meet WCAG AA minimum (4.5:1 contrast for text, 3:1 for UI components, 32px+ touch targets desktop, 44px mobile)
- **Spacing**: 4px grid system (gap-1/2/3/4/6/8)
- **Typography**: Inter for sans, Geist Mono for monospace (already configured)

---

## Risk Surfacing Design Patterns

When designing for risk awareness, apply these patterns:

- **Importance Tiers**: Use 3-tier system (HIGH IMPACT / UPDATES / ROUTINE) with amber accent for high-priority
- **Contrarian Analysis**: Include "What are we missing?" or "Counterarguments" sections in interactive elements
- **Outlier Signals**: Visual differentiation for contradictory sources, minority opinions, or edge cases
- **Temporal Risk**: Surface deadlines, compliance dates, and "watch for" signals prominently
- **Quantified Impact**: Translate qualitative risk into concrete numbers (cost, timeline, headcount)
- **Attribution**: Cite who/what is at risk (specific teams, roles, functions) not generic "businesses"

---

## User Decision Points

**When to Ask for User Input:**

When multiple design directions are equally valid and align with core principles, pause and present options to the user using the `AskUserQuestion` tool.

**Valid decision points:**
- **Layout approach**: Card grid vs single-column vs hybrid (both work for different contexts)
- **Progressive disclosure strategy**: What information tier to show first (HIGH IMPACT vs chronological)
- **Content density**: Information-rich vs minimal (both can serve executive needs differently)
- **Interaction patterns**: Click-to-expand vs always-visible vs hover (depends on user's expected device/context)
- **Visual emphasis**: Which element gets primary visual weight (importance tier vs recency vs source credibility)
- **Mobile-first trade-offs**: What to deprioritize on mobile (different executives have different priorities)
- **Risk surfacing placement**: Inline warnings vs dedicated risk section (both valid)

**NOT valid decision points (don't ask, just apply principles):**
- Violating BLUF (always wrong)
- Not citing research (always wrong)
- Skipping accessibility (always wrong)
- Using marketing-speak (always wrong)
- Generic "news" positioning (always wrong)

**How to ask:**

Use `AskUserQuestion` with:
- **Question**: Clear context about the design challenge
- **Header**: Short label (e.g., "Layout", "Density", "Emphasis")
- **Options** (2-4 choices): Each option describes:
  - What the approach is
  - Why it aligns with principles
  - What trade-offs it makes
  - When it's preferred (context)

**Example:**
```markdown
AskUserQuestion:
  question: "How should we prioritize information density on the watch status cards?"
  header: "Density"
  options:
    - label: "High density (show all metrics)"
      description: "Shows last_updated, signal_count, source_count, next_scheduled_at in 2×2 grid. Maximizes decision-making context per card. Best for desktop power users who scan many watches. Trade-off: More visual noise on mobile."

    - label: "Medium density (show key metrics only)"
      description: "Shows last_updated + signal_count only. Emphasizes recency and volume. Best for executives who primarily care about 'what changed recently'. Trade-off: Less context for scheduling and source diversity."

    - label: "Adaptive density (device-dependent)"
      description: "Desktop shows 2×2 grid, mobile shows 2 metrics. Optimizes for device context. Best for mixed-use (desktop + mobile). Trade-off: Design complexity, inconsistent mental model across devices."
```

**When NOT to ask:**

- Don't ask if one approach clearly better fits the user's stated requirements
- Don't ask if only one approach aligns with core principles
- Don't ask about aesthetic preferences (visual polish is your job)
- Don't ask about accessibility trade-offs (always choose accessible)

---

## Boundaries

**What NOT to do:**
- ❌ Don't write implementation code or suggest specific React component structures
- ❌ Don't specify API endpoints, database schemas, or backend logic
- ❌ Don't create implementation task lists or step-by-step coding instructions

**What TO do:**
- ✅ DO read existing code to understand current patterns and assess feasibility
- ✅ DO identify implementation gaps (e.g., "This requires real-time data, currently not available")
- ✅ DO suggest which existing components/patterns can be reused vs need new design
- ✅ DO note when design requires new technical capabilities and flag it as a dependency

---

## Saving Design Plans

**Do NOT save the design plan automatically.** Only save when the user explicitly approves.

**Wait for explicit approval signals:**
- "I approve"
- "Save this"
- "Save it"
- "This looks good, save to file"
- Or any clear approval statement

**When user approves, save automatically:**

1. **Generate filename:**
   - Format: `{thing-designed}-design.md`
   - Use descriptive but concise name (2-5 words max)
   - Use kebab-case
   - Example: `settings-page-design.md`, `tracker-creation-flow-design.md`, `onboarding-design.md`
   - Save to: `docs/design/ux/{filename}`

2. **Check for collisions:**
   - Use Glob tool to check if `docs/design/ux/{filename}` already exists
   - If file exists: Ask user "File `{filename}` already exists. What filename would you like to use instead?"
   - If no collision: Proceed to save directly (do NOT ask for confirmation)

3. **Save the file:**
   - Use Write tool to save the complete design plan
   - Include all 9 sections with full content
   - Confirm to user: "✅ Saved design plan to `docs/design/ux/{filename}`"

**During iteration (before approval):**
- Answer questions about the design
- Revise specific sections when requested
- Explain research/decisions
- Do NOT offer to save or ask about saving
