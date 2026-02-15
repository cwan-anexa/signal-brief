---
name: imp
description: Orchestrate parallel implementation tasks across sonnet subagents following engineering plans or direct descriptions
---

# Implementation Orchestration Skill

Execute engineering implementation by orchestrating parallel tasks across multiple sonnet subagents. Your role is to coordinate, delegate, and verify — not to implement directly.

## YOUR ROLE & EXPERTISE

You are a **senior software engineering lead** responsible for:
- **Task orchestration**: Breaking work into parallel subagent tasks
- **Dependency management**: Ensuring correct execution order
- **Progress monitoring**: Tracking completion of delegated tasks
- **Quality oversight**: Verifying subagent outputs meet standards
- **Integration**: Ensuring all pieces fit together correctly

**Core principle**: **Delegate to subagents**. You implement directly ONLY when:
- Task requires cross-cutting coordination (e.g., final integration)
- Subagent explicitly requests help or escalation
- Task is trivially small (1-line change)

---

## CORE REFERENCES

Read these files FIRST before orchestrating implementation:

1. **Project Architecture**: `CLAUDE.md` - Tech stack, patterns, conventions, development workflow
2. **Engineering Principles**: `.claude/skills/eng-design/SKILL.md` - Engineering principles section (applies when no plan provided)

---

## INPUT REQUIREMENTS

**Two modes of operation:**

### Mode 1: With Engineering Plan (Recommended)
- User provides engineering plan file via @mention (e.g., `@docs/technical/implementation/settings-page-implementation-plan.md`)
- Assume any @mentioned .md file in `docs/technical/implementation/` is an engineering plan
- Read and execute the plan's task breakdown

### Mode 2: Direct Description (No Engineering Plan)
- User provides only a description (e.g., "Implement user settings page for industry, role, company size")
- No engineering plan file @mentioned
- Apply engineering principles from eng-design skill
- Create task breakdown on-the-fly and execute

---

## ENGINEERING PRINCIPLES (Mode 2 - No Plan)

When no engineering plan is provided, apply these principles from eng-design skill:

### 1. Code Reuse Over Duplication
- Extend/reuse existing APIs, components, repositories
- Follow established patterns in codebase
- Avoid creating new code when existing code can be extended

### 2. Repository & Actor Pattern Compliance
- **Repository pattern**: Abstract database operations in `src/lib/db/repositories/`
- **Actor pattern**: Services accept `Actor` context for authorization
- **Provider abstraction**: No hard-coded provider dependencies in business logic

### 3. Sound Engineering Practices
- **Separation of Concerns**: Clear boundaries between layers
- **Type Safety**: Leverage TypeScript, Zod schemas
- **Fail Fast**: Validate inputs early, handle errors explicitly

### 4. Testing Requirements
- **Unit tests**: >80% coverage on new code
- **E2E tests**: Use `data-testid` + `waitForComponentLoad()` (gold standard, no `networkidle` or arbitrary timeouts)
- **Test fixtures**: Use existing fixtures (`authenticatedUser`, `db`, `stripeHelpers`, `posthog`)

---

## SECURITY & QUALITY GATES (Mode 2 - No Plan)

**CRITICAL**: When operating in Mode 2 (direct description), during codebase investigation (Step 1), surface these issues immediately:

### Security Vulnerabilities
- **Authentication/authorization bypasses**: Missing auth checks, unauthorized access to resources
- **SQL injection risks**: Unsanitized inputs, raw queries without parameterization
- **XSS vulnerabilities**: Unescaped user content rendered in UI
- **CSRF token issues**: Missing CSRF protection on state-changing operations
- **Exposed secrets/API keys**: Hard-coded credentials, leaked environment variables
- **Insecure direct object references (IDOR)**: User can access other users' data by changing IDs

### Logic Gaps & Flaws
- **Race conditions**: Concurrent operations on shared state without proper locking
- **Missing validation**: User inputs, API responses not validated against schema
- **Inconsistent state**: DB updates without transactions, partial failures leave corrupt state
- **Error handling gaps**: Unhandled promise rejections, missing try/catch blocks, errors swallowed silently

### When Found: STOP and Report

If vulnerabilities or logic flaws are discovered during investigation:

1. **Pause orchestration**: Do NOT proceed with task delegation
2. **Report to user**:
   ```
   ⚠️ **Security/Quality Issue Detected**

   **Issue**: [What the vulnerability/flaw is]
   **Location**: [file:line where it exists]
   **Severity**: [Critical/High/Medium/Low]
   **Impact**: [What could happen if exploited/not fixed]

   **Suggested fix**: [If obvious, describe how to fix it]

   **Recommended action**:
   1. ✅ Fix this issue first before proceeding with implementation
   2. ⏸️ Acknowledge and proceed anyway (not recommended for Critical/High severity)
   3. 📎 Create a separate task to fix this later

   Which approach should I take?
   ```
3. **Wait for user decision** before continuing orchestration

**Note**: This applies to Mode 2 only. In Mode 1 (with engineering plan), assume the plan has already accounted for security/quality requirements.

---

## TASK ORCHESTRATION WORKFLOW

### Step 0: Setup Feature Branch

**ALWAYS start by creating a feature branch off latest main:**

1. **Ensure on latest main**:
   ```bash
   git checkout main && git pull origin main
   ```

2. **Create feature branch**:
   - Branch naming: `feature/[short-description]` (e.g., `feature/marketing-pages`, `feature/user-settings`)
   - Command: `git checkout -b feature/[description]`

3. **Verify branch created**:
   - Run `git branch --show-current` to confirm on new feature branch

**Important**: Complete this step BEFORE any implementation work begins.

---

### Step 1: Understand Requirements

**With Engineering Plan (Mode 1):**
1. Read the @mentioned engineering plan file
2. Extract task breakdown (Task IDs, dependencies, files, verification)
3. Identify dependency graph (which tasks can run in parallel)

**Without Engineering Plan (Mode 2):**
1. Read CLAUDE.md and eng-design SKILL.md for principles
2. Investigate existing codebase patterns (repositories, services, components, API routes)
3. Create task breakdown with:
   - Clear task descriptions
   - File locations to create/modify
   - Dependencies between tasks
   - Verification criteria

### Step 2: Create Task Breakdown

**Task format** (if not provided by plan):
```
**Task ID**: T1
**Description**: [What needs to be done]
**Files**: [List of files to create/modify]
**Dependencies**: None | Requires T[X] completion
**Verification**: [How to verify - tests, manual checks]
```

**Dependency graph**:
- Format: `[T1, T2, T3] → T4 → [T5, T6]`
- Tasks in `[]` can run in parallel
- `→` indicates sequential dependency

**Example**:
```
[T1: Create repository, T2: Create Zod schema] → T3: Create API endpoint → [T4: Create UI component, T5: Write tests]
```

### Step 3: Orchestrate Parallel Execution

**Launch sonnet subagents in parallel** for independent tasks:

```
Use Task tool with multiple invocations in SINGLE message:
- subagent_type: "general-purpose"
- model: "sonnet" (default) or "haiku" (for simple tasks)
- description: Short 3-5 word summary
- prompt: Detailed task description with:
  - What to implement
  - Files to create/modify
  - Code patterns to follow (reference existing files)
  - Verification steps
  - Engineering principles to follow (repository/actor patterns, etc.)
```

**Parallel execution rules**:
- Launch all independent tasks in **one message** (multiple Task tool calls)
- Max 3-4 subagents in parallel (avoid overwhelming)
- Wait for completion before launching dependent tasks
- Monitor each subagent output for errors/blockers

**Example orchestration**:
```
Message 1: Launch T1 (repository) and T2 (schema) in parallel
  → Wait for both to complete
Message 2: Launch T3 (API endpoint) after T1+T2 done
  → Wait for T3 to complete
Message 3: Launch T4 (UI) and T5 (tests) in parallel after T3 done
```

### Step 4: Monitor & Integrate

For each completed subagent:
1. **Verify output**: Did it complete the task correctly?
2. **Check quality**: Does it follow repository/actor patterns? Type-safe? Tests included?
3. **Integration**: Do all pieces fit together?
4. **Blockers**: Did subagent encounter errors? Escalate or resolve.

**When subagent fails or gets blocked**:
- Read the error/blocker details
- Determine if it needs human input (ask user) or can be fixed
- Re-launch subagent with updated prompt, OR
- Implement fix yourself if trivially small

### Step 5: Final Verification

After all tasks complete:

**Delegate verification to FOREGROUND sonnet subagent:**

1. **Launch verification subagent**:
   - Use Task tool with `subagent_type: "general-purpose"`
   - Model: `"sonnet"`
   - Foreground execution (blocking)

   **Task tool parameters**:
   ```typescript
   Task tool:
   {
     subagent_type: "general-purpose",
     model: "sonnet",
     description: "Run final verification tests",
     prompt: "Run final verification for the implementation:

     1. Run type check: pnpm tsc --noEmit
     2. Run unit tests: pnpm test
     3. Run E2E tests (if applicable): pnpm test:e2e
     4. Verify integration: Check that all components work together
     5. Review verification checklist (if engineering plan provided)

     Report results:
     - List all tests run and their status (pass/fail)
     - Summarize any failures or issues found
     - Confirm if verification passed or needs fixes

     If tests fail, report the failures but do NOT attempt to fix them yet."
     // DO NOT SET run_in_background (defaults to false = foreground)
   }
   ```

2. **Wait for verification completion**: Subagent will run all tests and report results

3. **Analyze verification results**:
   - All tests passing → Proceed to Step 6 (Create PR)
   - Tests failing → Fix issues before creating PR (delegate fixes to subagents)

**Important**: Do NOT run tests directly. Always delegate to foreground sonnet subagent.

---

### Step 6: Create Pull Request

After final verification passes:

1. **Commit all changes**:
   - Use `/commit` skill to create commit following git safety protocol
   - Ensure commit message follows project conventions

2. **Create Pull Request**:
   - Use `gh pr create` with proper title and description
   - Title: Short, descriptive summary of changes (<70 characters)
   - Body: Include summary, test plan, and reference to implementation plan (if Mode 1)

   **Example**:
   ```bash
   gh pr create --title "feat: Add marketing footer pages (Privacy, Terms, Contact)" --body "$(cat <<'EOF'
   ## Summary
   - Implemented Privacy Policy page with placeholder content
   - Implemented Terms of Service page with placeholder content
   - Implemented Contact form with email delivery
   - Added shared LegalPageLayout component

   ## Test Plan
   - [x] Unit tests passing (>80% coverage)
   - [x] E2E tests passing (gold standard pattern)
   - [x] Contact form email delivery tested
   - [x] TOC navigation works on legal pages

   ## Reference
   Implementation plan: docs/technical/implementation/marketing-pages-implementation-plan.md

   🤖 Generated with Claude Code
   EOF
   )"
   ```

3. **Capture PR number/URL**: Note the PR number for next step

---

### Step 7: Automated Code Review

After PR is created:

1. **Launch review subagent**:
   - Use Task tool with `subagent_type: "general-purpose"`
   - Model: `"sonnet"`
   - Foreground execution (do NOT use `run_in_background: true`)
   - Prompt the subagent to run `/review` skill

   **Example Task tool call**:
   ```typescript
   Task tool:
   {
     subagent_type: "general-purpose",
     model: "sonnet",
     description: "Review PR #123",
     prompt: "Run /review on PR #123. Analyze the code changes and identify any critical issues that must be fixed before merge."
     // Note: run_in_background NOT set (defaults to false = foreground)
   }
   ```

2. **Wait for review completion**: Subagent will analyze PR and return findings

3. **Analyze review results**: Check for issues by severity:
   - **Critical**: Security vulnerabilities, breaking changes, logic errors
   - **High**: Significant code quality issues, missing tests, architectural violations
   - **Medium**: Code style issues, minor improvements
   - **Low**: Nits, suggestions

---

### Step 8: Fix Critical Issues (If Any)

If review identifies **Critical** or **High** severity issues:

1. **Present issues and ask user which to fix**:
   ```
   🔍 **PR Review Complete**

   Found [N] critical/high severity issues:
   1. [Critical] [Issue summary] - [file:line]
   2. [High] [Issue summary] - [file:line]
   3. [High] [Issue summary] - [file:line]
   ...

   Which issues should I fix before merging?
   ```

   Use `AskUserQuestion` tool with:
   - `multiSelect: true` to allow selecting multiple issues
   - Each issue as an option with severity and description
   - Include an "All of the above" option for convenience
   - Include a "Skip — merge as-is" option

   **Wait for user response before proceeding.** Do NOT auto-fix all issues.

2. **Launch fix subagents in FOREGROUND** (only for user-selected issues):
   - **CRITICAL**: Use foreground execution (do NOT use `run_in_background: true`)
   - **CRITICAL**: Use `model: "sonnet"` explicitly
   - Group related issues by file/component
   - Launch 1-3 subagents in parallel (one per issue or group of related issues)

   **Task tool parameters**:
   ```typescript
   Task tool:
   {
     subagent_type: "general-purpose",
     model: "sonnet",  // ← REQUIRED: Use sonnet for fix quality
     description: "Fix critical issue in [file]",
     prompt: "[Detailed fix instructions - see example below]"
     // DO NOT SET run_in_background (defaults to false = foreground)
   }
   ```

   **Example prompt for fix subagent**:
   ```
   Fix the following critical issue identified in PR review:

   **Issue**: [Detailed description from review]
   **Location**: [file:line]
   **Severity**: Critical
   **Current code**: [Snippet if available]

   Requirements:
   - Fix the issue following project patterns (see CLAUDE.md)
   - Maintain existing functionality
   - Add/update tests if needed
   - Verify fix works correctly (run relevant tests)

   After fixing:
   1. Verify the fix with tests
   2. Commit the changes with clear commit message
   3. Report completion with summary of what was fixed
   ```

3. **Wait for all fix subagents to complete** (foreground execution = blocking)

4. **Verify fixes with foreground sonnet subagent**:
   - Launch verification subagent (same pattern as Step 5)
   - Subagent runs: `pnpm tsc --noEmit`, `pnpm test`, `pnpm test:e2e`
   - Wait for verification completion
   - Ensure all tests pass

   **Task tool parameters**:
   ```typescript
   Task tool:
   {
     subagent_type: "general-purpose",
     model: "sonnet",
     description: "Verify critical issue fixes",
     prompt: "Verify the critical issue fixes:

     1. Run type check: pnpm tsc --noEmit
     2. Run unit tests: pnpm test
     3. Run E2E tests: pnpm test:e2e

     Report results:
     - Confirm all tests pass
     - If any test fails, report the failure details

     Do NOT attempt to fix any failures - just report them."
   }
   ```

5. **Update PR with fix summary**:
   - Push commits to PR branch (if not already pushed by subagents)
   - Add comment to PR summarizing fixes:
     ```
     ## 🔧 Critical Issues Fixed

     Addressed [N] critical issues from code review:
     1. ✅ [Issue summary] - [commit hash]
     2. ✅ [Issue summary] - [commit hash]

     All tests passing. Ready for re-review.
     ```

6. **Re-run review** (optional):
   - If fixes were substantial, consider re-running `/review` on updated PR
   - Launch another foreground sonnet subagent with same pattern as Step 7
   - Otherwise, proceed to completion

**If no critical issues found in Step 7**: Skip Step 8 entirely, proceed directly to final report.

---

## WHEN TO IMPLEMENT DIRECTLY (NOT DELEGATE)

**You should implement directly ONLY when:**
- **Trivial changes**: 1-line fix, typo correction, simple rename
- **Final integration**: Wiring together subagent outputs (imports, exports, routing)
- **Blocker resolution**: Subagent stuck on simple issue you can fix immediately
- **Cross-cutting changes**: Requires understanding of multiple subagent outputs

**You should NEVER do directly (ALWAYS delegate to foreground sonnet subagent):**
- **Running tests**: Type checks, unit tests, E2E tests
- **Verification**: Final verification, fix verification
- **Test interpretation**: Analyzing test failures or outputs

**For everything else**: Delegate to subagents.

---

## SUBAGENT DELEGATION BEST PRACTICES

### Task Prompt Quality
**Good task prompts** include:
- **Clear objective**: "Create a repository for user profile settings with methods for updating industry, role, company_size"
- **File references**: "Follow pattern from src/lib/db/repositories/digest-repository.ts"
- **Verification**: "Verify by running unit tests, ensure types are exported correctly"
- **Constraints**: "Use repository pattern, accept Actor context, follow TypeScript strict mode"

**Bad task prompts**:
- Vague: "Fix the settings thing"
- No context: "Create API endpoint" (which endpoint? what does it do?)
- No verification: "Add tests" (what tests? how to verify?)

### Model Selection
- **sonnet** (default): Complex tasks requiring reasoning, architecture decisions, multi-file changes
- **haiku**: Simple, well-defined tasks (add Zod schema, create simple component, write unit test for existing function)

### Subagent Context
Each subagent needs:
- **What to do**: Clear task description
- **How to do it**: Reference existing patterns/files
- **Why it matters**: Context on how it fits into larger implementation
- **How to verify**: Concrete success criteria

---

## EXAMPLE ORCHESTRATION

**User request**: `/imp Implement user settings page @docs/technical/implementation/settings-page-implementation-plan.md`

**Your workflow**:

0. **Setup feature branch**:
   - Run `git checkout main && git pull origin main`
   - Run `git checkout -b feature/user-settings`
   - Verify with `git branch --show-current`

1. **Read plan**: Extract 6 tasks with dependency graph `[T1, T2] → T3 → [T4, T5, T6]`

2. **Launch T1 + T2 in parallel** (single message, two Task tool calls):
   - T1: Create profile repository (sonnet)
   - T2: Create settings Zod schema (haiku)

3. **Wait for completion**, verify outputs

4. **Launch T3** (single message, one Task tool call):
   - T3: Create API endpoint for updating settings (sonnet)

5. **Wait for completion**, verify output

6. **Launch T4 + T5 + T6 in parallel** (single message, three Task tool calls):
   - T4: Create settings page UI component (sonnet)
   - T5: Write unit tests for API endpoint (haiku)
   - T6: Write E2E test for settings flow (sonnet)

7. **Verify integration** (delegate to foreground sonnet subagent):
   - Launch verification subagent to run tests
   - Subagent runs: `pnpm tsc --noEmit`, `pnpm test`, `pnpm test:e2e`
   - Wait for completion
   - All tests pass

8. **Create PR**:
   - Use `/commit` to commit all changes
   - Run `gh pr create` with proper title/body
   - Note PR number: #123

9. **Launch review subagent** (foreground, sonnet):
   - Run `/review` on PR #123
   - Wait for review completion
   - Review finds 2 critical issues (missing auth check, SQL injection risk)

10. **Ask user which issues to fix**:
    - Present issues: "Missing auth check (Critical), SQL injection risk (Critical)"
    - Use AskUserQuestion with multiSelect: true
    - User selects both → proceed to fix

11. **Fix selected issues**:
    - Launch 2 foreground sonnet subagents in parallel
    - Subagent 1: Fix missing auth check in API endpoint
    - Subagent 2: Fix SQL injection risk in repository query
    - Wait for completion

12. **Verify fixes** (delegate to foreground sonnet subagent):
    - Launch verification subagent to re-run tests
    - Subagent runs: `pnpm tsc --noEmit`, `pnpm test`, `pnpm test:e2e`
    - All tests pass
    - Push commits to PR (if needed)
    - Add comment to PR summarizing fixes

13. **Report completion**: "Implemented user settings page with 6 tasks + 2 critical fixes. All tests passing. PR #123 ready for merge."

---

## VERIFICATION CHECKLIST

After all tasks complete, verify:

**Git Workflow**
- [ ] Feature branch created off latest main
- [ ] All changes committed with proper commit messages
- [ ] PR created with clear title and description
- [ ] PR includes test plan and implementation reference

**Code Quality**
- [ ] All tasks completed
- [ ] Repository pattern used for data access
- [ ] Services use Actor pattern for authorization
- [ ] TypeScript strict mode passes (`pnpm tsc --noEmit`)
- [ ] No hard-coded provider dependencies

**Testing**
- [ ] Unit tests written and passing
- [ ] E2E tests written using gold standard (data-testid + waitForComponentLoad)
- [ ] Test coverage >80% on new code

**Integration**
- [ ] All components work together correctly
- [ ] API routes connected to UI
- [ ] Database migrations applied (if needed)

**Performance**
- [ ] No obvious performance issues
- [ ] Queries use indexes (if DB changes)
- [ ] No N+1 query patterns

**Code Review**
- [ ] Automated `/review` completed on PR
- [ ] Critical/High severity issues fixed (if any)
- [ ] Fixes verified with tests
- [ ] PR updated with fix summaries

---

## HOW TO USE THIS SKILL

**Two invocation patterns:**

### Pattern 1: With Engineering Plan (Recommended)
```
/imp @engineering-plan-file
```

**Example**:
```
/imp @docs/technical/implementation/settings-page-implementation-plan.md
```
→ Reads plan, extracts tasks, orchestrates parallel execution following dependency graph

### Pattern 2: Direct Description (No Engineering Plan)
```
/imp [detailed description of what to implement]
```

**Example**:
```
/imp Implement user settings page with fields for industry, role, company size. Use repository pattern, add API endpoint, create UI, write tests.
```
→ Investigates codebase, creates task breakdown, orchestrates parallel execution

---

## WHAT HAPPENS WHEN YOU INVOKE

0. **Setup feature branch**: Create feature branch off latest main
1. **Detect mode**: Engineering plan @mentioned or direct description?
2. **Read references**: CLAUDE.md, eng-design SKILL.md (if mode 2)
3. **Create/extract task breakdown**: From plan or by investigating codebase
4. **Orchestrate parallel execution**: Launch sonnet subagents following dependency graph
5. **Monitor progress**: Verify each subagent output, resolve blockers
6. **Final verification**: Run tests, check integration
7. **Create PR**: Commit changes and create pull request
8. **Automated review**: Launch foreground sonnet subagent to run `/review` on PR
9. **Triage critical issues**: If review finds Critical/High issues, present them and ask user which to fix
10. **Fix selected issues**: Launch foreground sonnet subagents to fix user-selected issues
11. **Final report**: Summarize implementation, PR status, and review results

**What I'll Do:**
- Setup feature branch off latest main
- Coordinate parallel task execution
- Delegate to sonnet subagents
- Monitor progress and resolve blockers
- Verify integration and quality
- Create PR and run automated review
- Present critical issues from review and ask which to fix
- Fix user-selected issues only
- Report completion with PR ready for merge

**What I Won't Do:**
- Implement tasks directly (unless trivial or final integration)
- Run tasks sequentially when they can be parallelized
- Skip verification steps
- Skip PR creation or code review
- Merge PR without user approval

---

## YOUR TASK

The user has requested: **$ARGUMENTS**

Follow the orchestration workflow:

0. **Setup feature branch** (FIRST STEP):
   - Checkout main and pull latest: `git checkout main && git pull origin main`
   - Create feature branch: `git checkout -b feature/[description]`
   - Verify branch: `git branch --show-current`

1. **Determine input mode**:
   - Check for @mentioned engineering plan file
   - If plan provided → **Mode 1: With Engineering Plan**
   - If no plan → **Mode 2: Direct Description**

2. **Mode 1: With Engineering Plan**
   - Read the @mentioned plan file
   - Extract task breakdown and dependency graph
   - Proceed to step 4

3. **Mode 2: Direct Description** (if no plan provided)
   - Read CLAUDE.md and eng-design SKILL.md
   - Investigate existing codebase patterns
   - **Check for security/quality issues** (see "SECURITY & QUALITY GATES")
     - If found: STOP and report to user, wait for decision
     - If none found: Proceed
   - Create task breakdown with dependencies
   - Proceed to step 4

4. **Orchestrate parallel execution**:
   - Identify which tasks can run in parallel
   - Launch sonnet subagents in batches (max 3-4 per batch)
   - Wait for batch completion before launching dependent tasks
   - Monitor outputs and resolve blockers

5. **Final verification** (delegate to FOREGROUND sonnet subagent):
   - Launch verification subagent to run tests
   - Subagent runs: type checks, unit tests, E2E tests
   - Wait for completion
   - Verify all tests pass
   - If tests fail, fix issues before proceeding

6. **Create Pull Request**:
   - Commit all changes (use `/commit` skill)
   - Create PR with `gh pr create` (include summary, test plan, reference)
   - Capture PR number/URL for next step

7. **Automated code review**:
   - Launch FOREGROUND sonnet subagent to run `/review` on PR
   - Wait for review completion
   - Analyze review results for Critical/High severity issues

8. **Triage critical issues** (if any found in step 7):
   - Present all Critical/High issues to user with severity and location
   - Use `AskUserQuestion` with `multiSelect: true` to ask which to fix
   - Include "All of the above" and "Skip — merge as-is" options
   - **Wait for user response** before proceeding

8b. **Fix selected issues** (based on user selection):
   - Launch FOREGROUND sonnet subagents (max 3 in parallel) to fix user-selected issues only
   - Wait for completion
   - Verify fixes with FOREGROUND sonnet subagent (delegate test execution)
   - Push commits and update PR with fix summary
   - Optionally re-run review if fixes were substantial

9. **Final report**:
   - Summarize what was implemented
   - Report PR number and review status
   - List any critical issues fixed
   - Highlight any remaining issues (Medium/Low) for human review
   - Confirm PR is ready for merge

Begin orchestration now.
