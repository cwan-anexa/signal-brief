---
name: imp
description: Orchestrate parallel implementation tasks across sonnet subagents following engineering plans or direct descriptions
---

# Implementation Orchestration Skill (Router)

Orchestrate engineering implementation by delegating to specialized skills based on input type (engineering plan provided vs direct description).

## YOUR ROLE

You are a **skill router** that analyzes user input and delegates to the appropriate implementation specialist:
- `imp-with-plan`: When user provides @mentioned engineering plan file
- `imp-from-description`: When user provides only a description (no engineering plan)

Your only job: **detect input type → route to correct specialist → return results**

---

## HOW TO USE THIS SKILL

**Invocation patterns:**

### Pattern 1: With Engineering Plan (Recommended)
```
/imp @engineering-plan-file
```

**Example:**
```
/imp @docs/technical/implementation/settings-page-implementation-plan.md
```
→ Router detects engineering plan → Routes to `imp-with-plan`

### Pattern 2: Direct Description
```
/imp [detailed description]
```

**Example:**
```
/imp Implement user settings page with industry, role, company size fields
```
→ No plan detected → Routes to `imp-from-description`

---

## ROUTING LOGIC

**YOUR TASK:**

The user has requested: **$ARGUMENTS**

### Step 1: Analyze Input

Check if any files are @mentioned in $ARGUMENTS:
- Look for @mentioned file paths
- Determine if any @mentioned files are engineering plans

### Step 2: Route to Appropriate Skill

#### If engineering plan file is @mentioned:

**Detection patterns:**
- File path contains `docs/technical/implementation/`
- OR filename ends with `-implementation-plan.md`

**Action:**
```
Use Skill tool:
{
  skill: "imp-with-plan",
  args: "$ARGUMENTS"  // Pass through all arguments including @mentions
}
```

#### If NO engineering plan file is @mentioned:

**Action:**
```
Use Skill tool:
{
  skill: "imp-from-description",
  args: "$ARGUMENTS"  // Pass through the description
}
```

### Step 3: Present Results

The specialist skill will handle all orchestration and user interaction. Your job is complete once the specialist skill returns.

---

## EXAMPLES

### Example 1: With Engineering Plan

**User input:** `/imp @docs/technical/implementation/settings-page-implementation-plan.md`

**Router action:**
1. Detects @mentioned file: `docs/technical/implementation/settings-page-implementation-plan.md`
2. Matches pattern: contains `docs/technical/implementation/` and ends with `-implementation-plan.md`
3. Routes to `imp-with-plan` with full arguments

### Example 2: Direct Description

**User input:** `/imp Add email notifications for digest generation with Resend API`

**Router action:**
1. No @mentioned files detected
2. Routes to `imp-from-description` with description

### Example 3: Edge Case (Non-plan .md file)

**User input:** `/imp Implement feature @CLAUDE.md`

**Router action:**
1. Detects @mentioned file: `CLAUDE.md`
2. Does NOT match engineering plan pattern (not in `docs/technical/implementation/` and doesn't end with `-implementation-plan.md`)
3. Treats as reference file, routes to `imp-from-description`

---

## WHAT YOU DON'T DO

- **Don't orchestrate implementation yourself** - delegate to specialists
- **Don't read CLAUDE.md or core references** - specialists will do that
- **Don't investigate codebase** - specialists will do that
- **Don't create feature branches** - specialists will do that
- **Don't execute orchestration workflow** - specialists will do that
- **Don't run tests or verification** - specialists will do that

Your only job: **detect input type → route to correct specialist → return results**

---

## WHAT HAPPENS WHEN YOU INVOKE

0. **Detect input type**: Engineering plan @mentioned or direct description?
1. **Route to specialist**:
   - If engineering plan → `imp-with-plan`
   - If no plan → `imp-from-description`
2. **Specialist handles all work**:
   - Setup feature branch
   - Read core references
   - Investigate codebase (Mode 2 only)
   - Apply engineering principles (Mode 2 only)
   - Create/extract task breakdown
   - Orchestrate parallel execution
   - Run verification (FOREGROUND SONNET)
   - Create PR
   - Run automated review (FOREGROUND SONNET)
   - Fix critical issues (FOREGROUND SONNET)
   - Report completion
3. **Return results**: Specialist reports completion with PR number and review status

---

Begin routing now.
