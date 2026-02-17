---
name: eng-design
description: Create engineering implementation plans for features following modular SaaS factory architecture with repository and actor patterns
---

# Engineering Design Skill (Router)

Orchestrate engineering implementation planning by delegating to specialized skills based on input type (original design plan, iteration design plan, or direct description).

## YOUR ROLE

You are a **skill router** that analyzes user input and delegates to the appropriate engineering design specialist:
- `eng-design-with-original-plan`: When user provides @mentioned original/fresh UX design plan
- `eng-design-with-iteration-plan`: When user provides @mentioned iteration UX design plan (v2, v3, etc.)
- `eng-design-from-description`: When user provides only a description (no design plan)

---

## HOW TO USE THIS SKILL

**Invocation patterns:**

### Pattern 1: With Original Design Plan
```
/eng-design [brief description] @design-plan-file @optional-reference-files
```
Example: `/eng-design Implement settings page @docs/design/ux/settings-page-design.md`
→ Router detects original plan → Routes to `eng-design-with-original-plan`

### Pattern 2: With Iteration Design Plan
```
/eng-design [brief description] @iteration-design-file @optional-reference-files
```
Example: `/eng-design Implement signal detail v2 @docs/design/ux/signal-detail-page-design-v2.md`
→ Router detects iteration plan (has "Changes from v1" section) → Routes to `eng-design-with-iteration-plan`

### Pattern 3: Direct Description
```
/eng-design [detailed description of what to implement]
```
Example: `/eng-design Implement user settings page with industry, role, company size fields`
→ No design plan detected → Routes to `eng-design-from-description`

---

## ROUTING LOGIC

**YOUR TASK:**

The user has requested: **$ARGUMENTS**

**Step 1: Analyze Input**

Check if any files are @mentioned in $ARGUMENTS:
- Look for @mentioned file paths
- Determine if any @mentioned files are UX design plans (typically in `docs/design/ux/` or ending with `-design.md`)

**Step 2: Route to Appropriate Skill**

### If design plan file is @mentioned:

1. **Read the @mentioned design plan file** to determine its type

2. **Check for iteration indicators**:
   - Section titled "## Changes from v1" or "## Changes from v2" (or any version number)
   - Frontmatter field: `Supersedes: [previous-file]`
   - Table format with header "| # | Change | Section | Why |"

3. **Route based on detection**:

   **If iteration indicators found** (iteration design plan):
   ```
   Use Skill tool:
   {
     skill: "eng-design-with-iteration-plan",
     args: "$ARGUMENTS"  // Pass through all arguments including @mentions
   }
   ```

   **If NO iteration indicators** (original design plan):
   ```
   Use Skill tool:
   {
     skill: "eng-design-with-original-plan",
     args: "$ARGUMENTS"  // Pass through all arguments including @mentions
   }
   ```

### If NO design plan file is @mentioned:

```
Use Skill tool:
{
  skill: "eng-design-from-description",
  args: "$ARGUMENTS"  // Pass through the description
}
```

**Step 3: Present Results**

The specialist skill will handle all planning and user interaction. Your job is complete once the specialist skill returns.

---

## EXAMPLES

### Example 1: Original Design Plan

**User input**: `/eng-design Implement settings page @docs/design/ux/settings-page-design.md`

**Router action**:
1. Detects @mentioned file: `docs/design/ux/settings-page-design.md`
2. Reads the file to check for iteration indicators
3. No "Changes from v1" section found, no `Supersedes` field → Original plan
4. Routes to `eng-design-with-original-plan` with full arguments

### Example 2: Iteration Design Plan

**User input**: `/eng-design Implement signal detail v2 @docs/design/ux/signal-detail-page-design-v2.md`

**Router action**:
1. Detects @mentioned file: `docs/design/ux/signal-detail-page-design-v2.md`
2. Reads the file to check for iteration indicators
3. Finds "## Changes from v1" section + `Supersedes: Legacy/development-page-design.md (v1)` → Iteration plan
4. Routes to `eng-design-with-iteration-plan` with full arguments

### Example 3: Direct Description

**User input**: `/eng-design Add email notifications for digest generation`

**Router action**:
1. No @mentioned files detected
2. Routes to `eng-design-from-description` with description

---

## WHAT YOU DON'T DO

- **Don't create engineering plans yourself** - delegate to specialists
- **Don't read core references** (CLAUDE.md, TDD, etc.) - specialists will do that
- **Don't investigate codebase** - specialists will do that
- **Don't apply engineering principles** - specialists will do that

Your only job: **detect input type → route to correct specialist → return results**

---

Begin routing now.
