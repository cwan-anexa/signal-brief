# Implementation Orchestration — Example Walkthrough

## Example: User Settings Page Implementation

**User request**: `/imp Implement user settings page @docs/technical/implementation/settings-page-implementation-plan.md`

**Orchestration trace**:

0. **Setup feature branch**:
   - `git checkout main && git pull origin main`
   - `git checkout -b feature/user-settings`

1. **Read plan**: Extract 6 tasks with dependency graph `[T1, T2] → T3 → [T4, T5, T6]`

2. **Launch T1 + T2 in parallel** (single message, two Task tool calls):
   - T1: Create profile repository (sonnet, background)
   - T2: Create settings Zod schema (haiku, background)

3. **Wait for completion**, verify outputs

4. **Launch T3** (single message, one Task tool call):
   - T3: Create API endpoint for updating settings (sonnet, background)

5. **Wait for completion**, verify output

6. **Launch T4 + T5 + T6 in parallel** (single message, three Task tool calls):
   - T4: Create settings page UI component (sonnet, background)
   - T5: Write unit tests for API endpoint (haiku, background)
   - T6: Write E2E test for settings flow (sonnet) — **subagent invokes `/write-e2e` skill**

7. **Final verification** (FOREGROUND SONNET): `pnpm tsc --noEmit` → `pnpm test --silent --reporters=summary`
   - All pass → proceed

8. **Commit + PR** (FOREGROUND SONNET subagent): Create commit, `gh pr create`, output PR #123

9. **Review** (FOREGROUND SONNET): Run `/review` on PR #123
   - Finds 2 critical issues → ask user which to fix

10. **Fix selected issues** (FOREGROUND SONNET, parallel):
    - Fix missing auth check
    - Fix SQL injection risk

11. **Verify fixes** (FOREGROUND SONNET): All tests pass → push to PR → add fix comment

12. **Report**: "Implemented user settings page. All tests passing. PR #123 ready for merge."
