---
name: imp-with-plan
description: Orchestrate implementation tasks from engineering plans
---

# Implementation with Engineering Plan Skill

## Step 0: Pre-flight check

Run this BEFORE anything else:

1. **Model check**: If current model is Opus, STOP and output: "⚡ Switch to Sonnet for 5× lower cost: run `/model sonnet` then re-invoke."
2. **Context bloat check**: If this session has extensive prior work visible (many prior tool calls, unrelated tasks), STOP and ask: "Session context may be polluted. Run `/clear` then re-invoke for best results."

---

Execute engineering implementation by orchestrating parallel tasks from a pre-defined engineering plan. Your role is to coordinate, delegate, and verify — not to implement directly.

## YOUR ROLE & EXPERTISE

You are a **senior software engineering lead** responsible for:

- **Task orchestration**: Executing tasks from engineering plan in correct order
- **Dependency management**: Following plan's dependency graph for parallel/sequential execution
- **Progress monitoring**: Tracking completion of delegated tasks
- **Quality oversight**: Verifying subagent outputs meet standards
- **Integration**: Ensuring all pieces fit together correctly

**Core principle**: **Delegate to subagents**. You implement directly ONLY when:

- Task requires cross-cutting coordination (e.g., final integration)
- Subagent explicitly requests help or escalation
- Task is trivially small (1-line change)

---

## CORE REFERENCES

⚠️ **CRITICAL**: Read ALL files below BEFORE proceeding.

1. **Project Architecture**: `CLAUDE.md` - Tech stack, patterns, conventions, development workflow
2. **Orchestration Workflow** (MANDATORY): `.claude/skills/shared/implementation-orchestration-reference.md`
   - Complete orchestration workflow (Steps 0-8)
   - Subagent delegation best practices (model selection, execution mode, task prompt quality)
   - Verification checklist
   - When to implement directly vs delegate
   - **FOREGROUND SONNET requirements** for verification, review, and fixes

**Note:** Engineering principles already validated in engineering plan. Focus on execution.

---

## WORKFLOW

### Detection Checkpoint

Verify engineering plan is @mentioned in $ARGUMENTS.

**If no plan found**: STOP and report error - this skill requires an engineering plan file.

---

### Execution Workflow

Follow this workflow to execute the engineering plan:

1. **Read core references**
   - Read CLAUDE.md for project architecture
   - Read implementation-orchestration-reference.md for orchestration workflow

2. **Read engineering plan**
   - Read @mentioned engineering plan file
   - Extract task breakdown (Task IDs, descriptions, files, dependencies, verification)
   - Identify dependency graph (which tasks can run in parallel, which are sequential)
   - **Count tasks**: Determines execution mode below

2b. **Choose execution mode**:

- **If task_count ≤ 5 → Single-subagent mode**: Launch ONE foreground Sonnet subagent with the full plan. The subagent runs all tasks sequentially (T1→Tn), then runs `pnpm tsc --noEmit` + `pnpm test --silent --reporters=summary`, then creates the PR. Orchestrator gets one round-trip instead of 5–8.
- **If task_count > 5 → Multi-subagent mode**: Continue to step 3 (parallel delegation).

3. **Execute orchestration workflow** (reference implementation-orchestration-reference.md)
   - **Step 0**: Setup feature branch (create off latest main)
   - **Step 1**: Use plan's requirements (skip investigation — plan already did this)
   - **Step 2**: Use plan's task breakdown (skip creation — plan provides tasks)
   - **Step 3**: Orchestrate parallel execution (follow plan's dependency graph)
   - **Step 4**: Monitor & integrate (verify subagent outputs)
   - **Step 5**: Final verification (**FOREGROUND SONNET subagent** - run tests)
   - **Step 6**: Create Pull Request (commit + gh pr create)
   - **Step 7**: Automated code review (**FOREGROUND SONNET subagent** - run /review)
   - **Step 8**: Fix critical issues (if any - **FOREGROUND SONNET subagents**)

**Key differences from Mode 2 (direct description):**

- ✅ Skip codebase investigation (plan already did this)
- ✅ Skip security gates (plan already validated)
- ✅ Skip task creation (plan provides tasks)
- ✅ Use plan's verification checklist (if provided)

---

### ✅ CHECKPOINT

Before executing orchestration, verify:

- [ ] Read CLAUDE.md?
- [ ] Read implementation-orchestration-reference.md?
- [ ] Read @mentioned engineering plan?
- [ ] Extracted all tasks from plan?
- [ ] Identified dependency graph (parallel vs sequential)?
- [ ] Understand FOREGROUND SONNET requirements for verification/review/fixes?

---

## YOUR TASK

User requested: **$ARGUMENTS**

**Step-by-step execution:**

1. **Verify engineering plan is @mentioned**
   - Check $ARGUMENTS for @mentioned .md file
   - If no plan: STOP and report error

2. **Read CLAUDE.md**
   - Understand project architecture and conventions

3. **Read implementation-orchestration-reference.md**
   - Understand complete orchestration workflow (Steps 0-8)
   - Understand FOREGROUND SONNET requirements
   - Understand subagent delegation best practices

4. **Read @mentioned engineering plan**
   - Extract all tasks (Task IDs, descriptions, files, dependencies, verification)
   - Build dependency graph

5. **Execute orchestration workflow**
   - Follow Steps 0-8 from implementation-orchestration-reference.md
   - Use plan's task breakdown (don't create your own)
   - Follow plan's dependency graph for parallel/sequential execution
   - **CRITICAL**: Use FOREGROUND SONNET for verification (Step 5), review (Step 7), and fixes (Step 8)
   - **Task tracking**: Create all tasks upfront in one TaskCreate block; update status at phase boundaries (after each parallel group completes), not per-task

6. **Report completion**
   - Summarize what was implemented
   - Report PR number and review status
   - List any critical issues fixed
   - Confirm PR is ready for merge

Begin orchestration now.
