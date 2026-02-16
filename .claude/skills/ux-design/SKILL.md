---
name: ux-design
description: Design UX/UI for enterprise intelligence platform features following evidence-based executive-focused design principles
---

# UX Design Skill (Router)

Orchestrate UX design planning by delegating to specialized skills based on input type (fresh design, iteration with feedback, or critical redesign).

## YOUR ROLE

You are a **skill router** that analyzes user input and delegates to the appropriate UX design specialist:
- `ux-design-original`: When user requests fresh design (no @mentioned design file)
- `ux-design-iteration`: When user provides @mentioned design file + clear feedback on what to change
- `ux-design-critical-redesign`: When user wants critical analysis and alternative approaches

---

## HOW TO USE THIS SKILL

**Invocation patterns:**

### Pattern 1: Fresh Design (No Previous Version)
```
/ux-design [description of what to design] @optional-reference-files
```
Example: `/ux-design Design a settings page for user profile (industry, role, company size)`
→ Router detects no design file → Routes to `ux-design-original`

### Pattern 2: Iteration with Feedback
```
/ux-design @existing-design-file.md [feedback on what to change]
```
Example: `/ux-design @docs/design/ux/watches-design.md I don't like the current header design. It's too cluttered and doesn't show user status clearly. Also, the metrics always showing limits creates quota anxiety.`
→ Router detects design file + feedback → Routes to `ux-design-iteration`

### Pattern 3: Critical Redesign (No Specific Feedback)
```
/ux-design @existing-design-file.md
```
Example: `/ux-design @docs/design/ux/signal-detail-page-design.md`
→ Router detects design file without clear feedback → **Asks user** to choose mode

---

## ROUTING LOGIC

**YOUR TASK:**

The user has requested: **$ARGUMENTS**

**Step 1: Parse Input**

Check if any files are @mentioned in $ARGUMENTS:
- Look for @mentioned file paths
- Determine if any @mentioned files are UX design plans (typically in `docs/design/ux/` or ending with `-design.md`)

**Step 2: Determine Mode**

- **If NO design file @mentioned:**
  - **Mode**: Fresh design
  - **Action**: Route to `ux-design-original`

- **If design file @mentioned with clear feedback** (contains phrases like "I don't like", "change", "fix", "redesign", "improve" followed by specific critique):
  - **Mode**: Iteration with feedback
  - **Action**: Route to `ux-design-iteration`

- **If design file @mentioned WITHOUT clear feedback** (just file reference, or vague request like "analyze", "critique", "review"):
  - **Mode**: Ambiguous - need clarification
  - **Action**: Ask user to clarify intent

**Step 3: Route to Specialist**

### If Fresh Design Mode:
```
Use Skill tool:
{
  skill: "ux-design-original",
  args: "$ARGUMENTS"  // Pass through all arguments
}
```

### If Iteration Mode (feedback provided):
```
Use Skill tool:
{
  skill: "ux-design-iteration",
  args: "$ARGUMENTS"  // Pass through all arguments including @mentions + feedback
}
```

### If Ambiguous (ask user):
```
Use AskUserQuestion:
{
  questions: [{
    question: "What would you like to do with this design file?",
    header: "Mode",
    multiSelect: false,
    options: [
      {
        label: "Iterate with my feedback",
        description: "I have specific feedback on what to change. The skill will modify the design based on my comments while preserving what works. Creates v2 with 'Changes from v1' section."
      },
      {
        label: "Critically analyze and propose alternatives",
        description: "I want the skill to critique the current design, explore alternative approaches, compare them, and let me choose which ideas to incorporate. Creates v2 with comparison table."
      },
      {
        label: "Start fresh (ignore this file)",
        description: "This file is just for reference. Create a new design from scratch."
      }
    ]
  }]
}
```

Then based on user selection:
- "Iterate with my feedback" → Route to `ux-design-iteration`
- "Critically analyze and propose alternatives" → Route to `ux-design-critical-redesign`
- "Start fresh (ignore this file)" → Route to `ux-design-original`

---

## EXAMPLES

### Example 1: Fresh Design

**User input**: `/ux-design Design a settings page for user profile (industry, role, company size)`

**Router action**:
1. No @mentioned design file detected
2. Routes to `ux-design-original` with full arguments
3. Original specialist creates fresh design plan
4. User reviews → approves → saves to `docs/design/ux/settings-page-design.md`

---

### Example 2: Iteration with Clear Feedback

**User input**: `/ux-design @docs/design/ux/watches-design.md I don't like the current header design. It's too cluttered and doesn't show user status clearly. Also, the metrics always showing limits creates quota anxiety. Can we redesign to be cleaner and only show limits when user is near capacity?`

**Router action**:
1. Detects @mentioned file: `watches-design.md`
2. Detects clear feedback in arguments ("I don't like...", "Can we redesign...")
3. Routes to `ux-design-iteration` with full arguments
4. Iteration specialist:
   - Reads `watches-design.md` (v1)
   - Extracts user feedback (cluttered header, quota anxiety)
   - Creates v2 with "Changes from v1" section
   - Full design specs in all 9 sections (standalone)
5. User reviews → approves → saves to `docs/design/ux/watches-design-v2.md`

---

### Example 3: Design File Mentioned → Router Asks for Clarification

**User input**: `/ux-design @docs/design/ux/signal-detail-page-design.md`

**Router action**:
1. Detects @mentioned file: `signal-detail-page-design.md`
2. No clear feedback in arguments (just file reference)
3. **Asks user to clarify intent** (AskUserQuestion with 3 options)
4. **User selects**: "Critically analyze and propose alternatives"
5. Router routes to `ux-design-critical-redesign`
6. Critical redesign specialist:
   - Analyzes existing design
   - Generates alternative approaches
   - Compares dimensions
   - User selects which ideas to incorporate
   - Creates v2 with comparison table
7. User reviews → approves → saves to `docs/design/ux/signal-detail-page-design-v2.md`

---

## WHAT YOU DON'T DO

- **Don't create designs yourself** - delegate to specialists
- **Don't read core references** (core-design-philosophy.md, design-theme.md, etc.) - specialists will do that
- **Don't investigate codebase** - specialists will do that
- **Don't apply design principles** - specialists will do that

Your only job: **detect input type → route to correct specialist → return results**

---

Begin routing now.
