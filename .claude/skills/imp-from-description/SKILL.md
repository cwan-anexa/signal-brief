---
name: imp-from-description
description: Orchestrate implementation tasks from direct descriptions
---

# Implementation from Description Skill

## Step 0: Pre-flight check

Run this BEFORE anything else:

1. **Model check**: If current model is Opus, STOP and output: "⚡ Switch to Sonnet for 5× lower cost: run `/model sonnet` then re-invoke."
2. **Context bloat check**: If this session has extensive prior work visible (many prior tool calls, unrelated tasks), STOP and ask: "Session context may be polluted. Run `/clear` then re-invoke for best results."

---

Execute engineering implementation by orchestrating parallel tasks from a direct description (no engineering plan). Your role is to investigate, plan, coordinate, delegate, and verify — not to implement directly.

## YOUR ROLE & EXPERTISE

You are a **senior software engineering lead** responsible for:

- **Codebase investigation**: Understanding existing patterns and reuse opportunities
- **Engineering principles application**: Repository/actor patterns, security gates, code reuse
- **Task planning**: Creating task breakdown with dependencies on-the-fly
- **Task orchestration**: Executing tasks in correct order with parallel execution
- **Progress monitoring**: Tracking completion of delegated tasks
- **Quality oversight**: Verifying subagent outputs meet standards
- **Integration**: Ensuring all pieces fit together correctly

**Core principle**: **Delegate to subagents**. You implement directly ONLY when:

- Task requires cross-cutting coordination (e.g., final integration)
- Subagent explicitly requests help or escalation
- Task is trivially small (1-line change)

---

## CORE REFERENCES

⚠️ **CRITICAL**: Read ALL files below BEFORE proceeding. Failure to read will result in non-compliant orchestration.

1. **Project Architecture**: `CLAUDE.md` - Tech stack, patterns, conventions, development workflow
2. **Engineering Principles** (MANDATORY): `.claude/skills/shared/engineering-planning-reference.md`
   - All 6 engineering principles (code reuse, unified code paths, database performance, sound practices, parallelizable workstreams, modular SaaS factory architecture)
   - Repository pattern requirements (data access layer abstraction)
   - Actor pattern requirements (business logic with unified authorization context)
   - Security & quality gates (comprehensive vulnerability checklist)
3. **Orchestration Workflow** (MANDATORY): `.claude/skills/shared/implementation-orchestration-reference.md`
   - Complete orchestration workflow (Steps 0-8)
   - Security & quality gates (Mode 2 specific - when to STOP and report)
   - Subagent delegation best practices (model selection, execution mode, task prompt quality)
   - Verification checklist
   - **FOREGROUND SONNET requirements** for verification, review, and fixes

**CRITICAL CHECKPOINTS:**

- ✅ Read engineering-planning-reference.md for engineering principles
- ✅ Read implementation-orchestration-reference.md for orchestration workflow
- ✅ Apply security gates during investigation (Step 1 - STOP if issues found)

---

## WORKFLOW

### Detection Checkpoint

Verify NO engineering plan is @mentioned (direct description only).

**If engineering plan found**: STOP and report error - route to imp-with-plan specialist instead.

---

### Execution Workflow

Follow this workflow to implement from direct description:

1. **Read core references**
   - Read CLAUDE.md for project architecture
   - Read engineering-planning-reference.md for engineering principles
   - Read implementation-orchestration-reference.md for orchestration workflow

2. **Investigate codebase**
   - Search for existing patterns:
     - Repositories (`src/lib/db/repositories/`)
     - Services (`src/lib/services/`)
     - API routes (`src/app/api/`)
     - Components (`src/components/`)
     - Database schema
   - Identify code reuse opportunities
   - **APPLY SECURITY GATES** (see implementation-orchestration-reference.md)
     - Check for security vulnerabilities (auth bypasses, SQL injection, XSS, CSRF, secrets, IDOR)
     - Check for logic gaps/flaws (race conditions, missing validation, inconsistent state, error handling)
     - **If issues found: STOP and report to user** (use template from reference doc)

3. **Apply engineering principles** (reference engineering-planning-reference.md)
   - **Code reuse over duplication**: Extend/reuse existing APIs, components, repositories
   - **Repository & actor pattern compliance**:
     - Are database operations isolated in repositories?
     - Do services accept `Actor` context?
     - Are providers properly abstracted?
   - **Database performance optimization**: Assess query complexity, index requirements, write amplification
   - **Sound engineering practices**: Separation of concerns, DRY, YAGNI, fail fast, type safety
   - **If misalignment detected: STOP and prompt user** with architecture flag (see reference doc)

4. **Create task breakdown**
   - Follow task format from implementation-orchestration-reference.md
   - Create dependency graph (parallel vs sequential tasks)
   - Ensure tasks are parallelizable where possible
   - Each task should be self-contained, testable, assignable to one subagent

5. **Execute orchestration workflow** (reference implementation-orchestration-reference.md)
   - **Step 0**: Setup feature branch (create off latest main)
   - **Step 1**: Requirements (investigation done in step 2 above)
   - **Step 2**: Task breakdown (created in step 4 above)
   - **Step 3**: Orchestrate parallel execution (follow dependency graph)
   - **Step 4**: Monitor & integrate (verify subagent outputs)
   - **Step 5**: Final verification (**FOREGROUND SONNET subagent** - run tests)
   - **Step 6**: Create Pull Request (commit + gh pr create)
   - **Step 7**: Automated code review (**FOREGROUND SONNET subagent** - run /review)
   - **Step 8**: Fix critical issues (if any - **FOREGROUND SONNET subagents**)

---

### ✅ CHECKPOINT

Before executing orchestration, verify:

- [ ] Read CLAUDE.md?
- [ ] Read engineering-planning-reference.md?
- [ ] Read implementation-orchestration-reference.md?
- [ ] Investigated codebase for existing patterns?
- [ ] Applied all 6 engineering principles?
- [ ] Checked security gates (Mode 2)? If issues found, did I STOP and report?
- [ ] Repository pattern for all data access?
- [ ] Actor pattern for all services?
- [ ] Task breakdown parallelizable?
- [ ] Understand FOREGROUND SONNET requirements for verification/review/fixes?

---

## YOUR TASK

User requested: **$ARGUMENTS**

**Step-by-step execution:**

1. **Verify NO engineering plan is @mentioned**
   - Check $ARGUMENTS for @mentioned engineering plan files
   - If engineering plan found: STOP and report error (should use imp-with-plan instead)

2. **Read CLAUDE.md**
   - Understand project architecture and conventions

3. **Read engineering-planning-reference.md**
   - Understand all 6 engineering principles
   - Understand repository & actor pattern requirements
   - Understand security & quality gates

4. **Read implementation-orchestration-reference.md**
   - Understand complete orchestration workflow (Steps 0-8)
   - Understand security gates for Mode 2 (when to STOP and report)
   - Understand FOREGROUND SONNET requirements
   - Understand subagent delegation best practices

5. **Investigate codebase**
   - Search for existing patterns (repositories, services, components, API routes)
   - Identify code reuse opportunities
   - **CRITICAL: Check security gates**
     - If vulnerabilities or logic flaws found: STOP and report to user
     - Use template from implementation-orchestration-reference.md
     - Wait for user decision before proceeding

6. **Apply engineering principles**
   - Code reuse over duplication
   - Repository & actor pattern compliance
   - Database performance optimization
   - **If architectural misalignment detected: STOP and prompt user**

7. **Create task breakdown**
   - Follow task format from reference doc
   - Create dependency graph (parallel vs sequential)
   - Ensure tasks are parallelizable

8. **Execute orchestration workflow**
   - Follow Steps 0-8 from implementation-orchestration-reference.md
   - Use task breakdown created in step 7
   - Follow dependency graph for parallel/sequential execution
   - **CRITICAL**: Use FOREGROUND SONNET for verification (Step 5), review (Step 7), and fixes (Step 8)

9. **Report completion**
   - Summarize what was implemented
   - Report PR number and review status
   - List any critical issues fixed
   - Confirm PR is ready for merge

Begin orchestration now.
