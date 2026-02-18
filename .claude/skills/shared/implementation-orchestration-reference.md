# Implementation Orchestration Reference

## Purpose

This document defines the implementation orchestration standards for all imp skills (`imp-with-plan`, `imp-from-description`).

All imp specialists MUST read and follow these workflows, delegation patterns, and verification checklists.

---

## Core References to Read

**When operating without an engineering plan (Mode 2 only):**

1. **CLAUDE.md** - Project architecture, tech stack, patterns, conventions
2. **engineering-planning-reference.md** - Engineering principles (repository/actor patterns, security gates)

**⚠️ Why reference instead of duplicate:**

This file avoids duplicating engineering principles that already exist in `engineering-planning-reference.md`. The engineering-planning-reference.md file contains:
- All 6 engineering principles (code reuse, unified code paths, database performance, sound practices, parallelizable workstreams, modular SaaS factory architecture)
- Repository pattern requirements (data access layer abstraction)
- Actor pattern requirements (business logic with unified authorization context)
- Security & quality gates (comprehensive vulnerability checklist)

**Do NOT duplicate these in your implementation** — reference the file instead.

---

## Security & Quality Gates (Mode 2 Only)

**CRITICAL**: When operating in Mode 2 (direct description, no engineering plan), during codebase investigation (Step 1), surface these issues immediately:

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

## Task Orchestration Workflow

Complete 9-step workflow for all imp specialists to follow.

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
1. Read CLAUDE.md and engineering-planning-reference.md for principles
2. Investigate existing codebase patterns (repositories, services, components, API routes)
3. **APPLY SECURITY GATES** (see Security & Quality Gates section above)
   - If issues found: STOP and report to user
4. Create task breakdown with:
   - Clear task descriptions
   - File locations to create/modify
   - Dependencies between tasks
   - Verification criteria

---

### Step 2: Create Task Breakdown

**Task format** (if not provided by engineering plan):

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

---

### Step 3: Orchestrate Parallel Execution

**Launch subagents in parallel** for independent tasks:

```
Use Task tool with multiple invocations in SINGLE message:
- subagent_type: "general-purpose"
- model: "sonnet" (default) or "haiku" (for simple tasks only - see Model Selection below)
- description: Short 3-5 word summary
- prompt: Detailed task description with:
  - What to implement
  - Files to create/modify
  - Code patterns to follow (reference existing files)
  - Verification steps
  - Engineering principles to follow (repository/actor patterns, etc.)
  - **Output discipline instruction** (see Subagent Output Discipline section)
```

**Model selection:**
- **Sonnet** (default): Complex tasks requiring reasoning, multi-file changes, architecture decisions
- **Haiku**: Simple, well-defined tasks (add Zod schema, simple component, unit test for existing function)

**Execution mode:**
- **Background** (default) for implementation tasks (parallel execution)

**⚠️ E2E Test Tasks — MANDATORY PROTOCOL:**

Any task that involves writing E2E tests MUST follow this protocol:

```
E2E Test Task:
- Model: SONNET (never haiku — requires understanding user flows)
- The subagent MUST invoke the write-e2e skill via the Skill tool
- The subagent passes the feature/flow description as args
- The write-e2e skill handles: coverage check against user-flow-map.md,
  user type matrix (anonymous/free/paid), gold standard enforcement,
  anti-mocking discipline, and foundation protocol for new services
- The subagent does NOT write E2E tests directly
```

**Example E2E subagent prompt:**
```
Run /write-e2e with args: "Watch creation form added inline on trackers page.
Files changed: src/app/(app)/trackers/TrackerList.tsx (new inline form),
src/components/CreateWatchForm.tsx (new component).
The feature allows free and paid users to create watches without navigating to /watch/create."

The write-e2e skill will check user-flow-map.md coverage, write tests for all 3 user
types where applicable, and enforce gold standard patterns. Do not write any E2E tests
directly — invoke the skill only.
```

**Why this matters:** Direct E2E test writing bypasses the flow coverage check (risking duplicate or missing tests), skips the user type matrix, and can introduce mocks or flaky waiting patterns that the write-e2e skill actively prevents.

**⚠️ Handling new flow discovery from write-e2e subagent:**

If the write-e2e subagent returns a `⚠️ NEW USER FLOW DETECTED` block in its output:
1. **Pause orchestration** — do NOT continue with remaining tasks
2. **Surface to user** using `AskUserQuestion`:
   - Present the new flow details from the subagent output
   - Ask: "The E2E task detected a new user flow not documented in user-flow-map.md. How should we proceed?"
   - Options: "Add it to user-flow-map.md now (I'll do it)", "I'll add it manually — continue after", "Skip documentation — write tests now"
3. **After user responds:**
   - If "Add now": Use the Edit tool to add the flow to `docs/design/ux/user-flow-map.md`, then re-invoke the write-e2e subagent to write the tests
   - If "Manually / continue after": Re-invoke the write-e2e subagent with confirmation that the flow is documented
   - If "Skip": Re-invoke the write-e2e subagent with `--undocumented-ok` flag in the args so it proceeds with an undocumented annotation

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

---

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

---

### Step 5: Final Verification

After all tasks complete:

**⚠️ CRITICAL: Delegate verification to FOREGROUND SONNET subagent**

1. **Launch verification subagent**:
   - Use Task tool with `subagent_type: "general-purpose"`
   - **Model: `"sonnet"`** (REQUIRED - do NOT use haiku)
   - **Foreground execution** (blocking - do NOT use `run_in_background: true`)

   **Task tool parameters**:
   ```typescript
   Task tool:
   {
     subagent_type: "general-purpose",
     model: "sonnet",  // ← REQUIRED: Use sonnet for verification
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

     If tests fail, report the failures but do NOT attempt to fix them yet.

     **Output discipline**: Minimize descriptive narration. Report ONLY pass/fail status per test suite and error details for failures. No step-by-step commentary."
     // DO NOT SET run_in_background (defaults to false = foreground)
   }
   ```

2. **Wait for verification completion**: Subagent will run all tests and report results (foreground = blocking execution)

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

**⚠️ CRITICAL: Launch FOREGROUND SONNET subagent for code review**

1. **Launch review subagent**:
   - Use Task tool with `subagent_type: "general-purpose"`
   - **Model: `"sonnet"`** (REQUIRED - do NOT use haiku)
   - **Foreground execution** (blocking - do NOT use `run_in_background: true`)
   - Prompt the subagent to run `/review` skill

   **Example Task tool call**:
   ```typescript
   Task tool:
   {
     subagent_type: "general-purpose",
     model: "sonnet",  // ← REQUIRED: Use sonnet for code review
     description: "Review PR #123",
     prompt: "Run /review on PR #123. Analyze the code changes and identify any critical issues that must be fixed before merge.

     **Output discipline**: Minimize descriptive narration. Report ONLY: issue severity, location (file:line), and concise description. No code explanations or reasoning narratives."
     // DO NOT SET run_in_background (defaults to false = foreground)
   }
   ```

2. **Wait for review completion**: Subagent will analyze PR and return findings (foreground = blocking execution)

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

2. **⚠️ CRITICAL: Launch fix subagents in FOREGROUND** (only for user-selected issues):
   - **CRITICAL**: Use **FOREGROUND** execution (do NOT use `run_in_background: true`)
   - **CRITICAL**: Use **`model: "sonnet"`** explicitly (do NOT use haiku)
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

   **Output discipline**: Minimize descriptive narration. Report ONLY: what was fixed (file:line), test results (pass/fail), and any remaining issues. No step-by-step commentary.
   ```

3. **Wait for all fix subagents to complete** (foreground execution = blocking)

4. **⚠️ CRITICAL: Verify fixes with FOREGROUND SONNET subagent**:
   - Launch verification subagent (same pattern as Step 5)
   - **Model: `"sonnet"`** (REQUIRED - do NOT use haiku)
   - **Foreground execution** (blocking - do NOT use `run_in_background: true`)
   - Subagent runs: `pnpm tsc --noEmit`, `pnpm test`, `pnpm test:e2e`
   - Wait for verification completion
   - Ensure all tests pass

   **Task tool parameters**:
   ```typescript
   Task tool:
   {
     subagent_type: "general-purpose",
     model: "sonnet",  // ← REQUIRED: Use sonnet for verification
     description: "Verify critical issue fixes",
     prompt: "Verify the critical issue fixes:

     1. Run type check: pnpm tsc --noEmit
     2. Run unit tests: pnpm test
     3. Run E2E tests: pnpm test:e2e

     Report results:
     - Confirm all tests pass
     - If any test fails, report the failure details

     Do NOT attempt to fix any failures - just report them.

     **Output discipline**: Minimize descriptive narration. Report ONLY pass/fail status per test suite and error details for failures."
     // DO NOT SET run_in_background (defaults to false = foreground)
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

## When to Implement Directly (NOT Delegate)

**You should implement directly ONLY when:**
- **Trivial changes**: 1-line fix, typo correction, simple rename
- **Final integration**: Wiring together subagent outputs (imports, exports, routing)
- **Blocker resolution**: Subagent stuck on simple issue you can fix immediately
- **Cross-cutting changes**: Requires understanding of multiple subagent outputs

**⚠️ You should NEVER do directly (ALWAYS delegate to foreground sonnet subagent):**
- **Running tests**: Type checks, unit tests, E2E tests
- **Verification**: Final verification, fix verification
- **Test interpretation**: Analyzing test failures or outputs
- **Code review**: Running /review skill

**For everything else**: Delegate to subagents.

---

## Subagent Delegation Best Practices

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

---

### Model Selection (CRITICAL)

**⚠️ When to use Sonnet** (default for most tasks):
- Complex tasks requiring reasoning or architectural decisions
- Multi-file changes or refactoring
- API design, database schema changes
- Security-sensitive code
- Test writing (requires understanding code behavior)
- **Code review and verification** (MANDATORY)
- Bug fixes (requires root cause analysis)
- E2E test writing (requires understanding user flows)

**When to use Haiku** (simple, well-defined tasks only):
- Adding a simple Zod schema (single file, clear structure)
- Creating a trivial component with no state or logic
- Writing a unit test for an existing, simple function (NOT E2E tests, NOT integration tests)
- Simple formatting or linting fixes
- Adding simple type definitions

**Unit & integration test writing**: All test-writing subagents must follow conventions in `.claude/skills/shared/unit-integration-test-writing-reference.md`. Include this reference in subagent prompts. Key requirements: apply the 4-question decision framework before writing tests, use shared mock factories, remove stale tests found during review.

**⚠️ CRITICAL - NEVER use haiku for:**
- **Verification tasks** (type checks, test execution, test analysis)
- **Code review tasks** (running /review skill)
- **Security-sensitive tasks** (auth, validation, data access)
- **Multi-file changes** (refactoring, feature implementation)
- **Complex logic or state management**
- **E2E test writing** (requires understanding of user flows)

---

### Execution Mode Selection (CRITICAL)

**⚠️ When to use FOREGROUND** (blocking execution - wait for completion):
- **MANDATORY for verification**: Type checks, unit tests, E2E tests
- **MANDATORY for code review**: Running /review skill
- **MANDATORY for fixes**: Fixing critical issues from review
- **MANDATORY for fix verification**: Re-running tests after fixes
- Any task where you need the result before proceeding to next step

**When to use BACKGROUND** (non-blocking execution):
- Independent implementation tasks that can run in parallel
- Long-running builds (if not needed immediately)
- Tasks where you'll check results later

**⚠️ DEFAULT**: If unsure, use **FOREGROUND with SONNET** (safest option)

---

### Subagent Output Discipline

**⚠️ CRITICAL**: ALL subagent prompts MUST include this instruction:

```
**Output discipline**: Minimize descriptive narration in your response. Focus ONLY on:
- Final result (what was created/modified, with file paths)
- Errors or blockers encountered (with full details)
Do NOT include: step-by-step commentary, reasoning narratives, code explanations, or progress updates. The orchestrator only needs outcomes.
```

**Why**: Subagent output goes back to the orchestrator, not the user. Verbose output wastes context window and obscures actionable information. The orchestrator only cares about: "did it work?" and "what went wrong?"

---

### Subagent Context

Every subagent needs:
- **What to do**: Clear task description
- **How to do it**: Reference existing patterns/files
- **Why it matters**: Context on how it fits into larger implementation
- **How to verify**: Concrete success criteria

---

## Example Orchestration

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
   - T6: Write E2E test for settings flow (sonnet) — **subagent invokes `/write-e2e` skill**

7. **Verify integration** (delegate to FOREGROUND SONNET subagent):
   - Launch verification subagent to run tests
   - Subagent runs: `pnpm tsc --noEmit`, `pnpm test`, `pnpm test:e2e`
   - Wait for completion (foreground = blocking)
   - All tests pass

8. **Create PR**:
   - Use `/commit` to commit all changes
   - Run `gh pr create` with proper title/body
   - Note PR number: #123

9. **Launch review subagent** (FOREGROUND SONNET):
   - Run `/review` on PR #123
   - Wait for review completion (foreground = blocking)
   - Review finds 2 critical issues (missing auth check, SQL injection risk)

10. **Ask user which issues to fix**:
    - Present issues: "Missing auth check (Critical), SQL injection risk (Critical)"
    - Use AskUserQuestion with multiSelect: true
    - User selects both → proceed to fix

11. **Fix selected issues** (FOREGROUND SONNET):
    - Launch 2 foreground sonnet subagents in parallel
    - Subagent 1: Fix missing auth check in API endpoint
    - Subagent 2: Fix SQL injection risk in repository query
    - Wait for completion (foreground = blocking)

12. **Verify fixes** (FOREGROUND SONNET):
    - Launch verification subagent to re-run tests
    - Subagent runs: `pnpm tsc --noEmit`, `pnpm test`, `pnpm test:e2e`
    - All tests pass
    - Push commits to PR (if needed)
    - Add comment to PR summarizing fixes

13. **Report completion**: "Implemented user settings page with 6 tasks + 2 critical fixes. All tests passing. PR #123 ready for merge."

---

## Verification Checklist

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
- [ ] Unit tests written and passing (follow `unit-integration-test-writing-reference.md`)
- [ ] Stale/redundant tests removed when modifying existing test files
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
