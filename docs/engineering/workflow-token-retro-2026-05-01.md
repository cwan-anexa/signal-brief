# Workflow Token Usage Retro — V3 Tier Foundation (Phase 0)

**Date:** 2026-05-01
**Workstream:** V3 workflow pivot — Phase 0 (tier-foundation engineering)
**PR:** #94 (`feature/v3-tier-foundation`)
**Trigger:** Implementation blew past the 5-hr Opus token limit. Need to understand where the cost went and reshape future phases.

> **Status: parked.** Resume this analysis after the v3 pivot implementation work is done. Do **not** apply optimizations here while Phase 0 is still merging or while Phase 1 design is in flight — process changes mid-stream tend to introduce more chaos than they save.

---

## 1. Session totals

Source: `~/.claude/projects/-Users-tszfungwan-Repo-news-aggregator/9693559d-1de7-4459-8f1e-23ca0a9c5041.jsonl` (the JSONL transcript for the full session covering: v3.1 cleanup → master plan → tier-model strategic eval → eng-plan creation → Phase 0 implementation → review-fix loop).

| Bucket            |         Tokens |
| ----------------- | -------------: |
| Input (non-cache) |          2,686 |
| Cache **read**    |     29,339,110 |
| Cache **write**   |      3,739,800 |
| Output            |        441,257 |
| **Total**         | **33,522,853** |

- API turns recorded against the **orchestrator** (parent session): 237
- All 237 turns ran on `claude-opus-4-7` (1M context).
- Subagent internal turns are tracked in their own transcripts; only their **summary outputs** flow back into the parent's input/cache-read.

**Approx cost @ Opus 4.7 1M-context rates** (in $15 / out $75 / cache-write $18.75 / cache-read $1.50 per M tokens):

```
($2,686 × 15 + $441,257 × 75 + $3,739,800 × 18.75 + $29,339,110 × 1.50) / 1M
≈ $147
```

Without the prompt cache, this same workload would have been ~$450+. Cache reads are 87% of total volume.

---

## 2. Per-phase breakdown

| Phase                                                 |    Tokens |       % | Notes                                                                                        |
| ----------------------------------------------------- | --------: | ------: | -------------------------------------------------------------------------------------------- |
| **`/imp` Phase 0 implementation**                     | **15.7M** | **46%** | T1–T8 + verification + `/review` + critical-fix orchestration. 11 subagent calls.            |
| **`/eng-design` (eng plan creation)**                 |  **6.3M** |     19% | Tier-foundation engineering plan + the move-to-`v3_pivots` iteration                         |
| Post-implementation Q&A and cleanup                   |     ~8.5M |     25% | Review-fix orchestration, `ask_live_web` 4→10 revert, file moves, this token analysis itself |
| Cleanup / master plan / misc                          |     ~2.5M |      8% | Chaotic v3.1 deletion sweep, master plan creation, minor tweaks                              |
| `/ux-design critical-redesign` (Approach A vs B eval) |      0.5M |    1.5% | Tier-model strategic evaluation                                                              |
| **Total**                                             | **33.5M** |    100% |                                                                                              |

The Phase 0 `/imp` invocation alone (15.7M) was nearly half the entire session.

---

## 3. Why `/imp` was so expensive — anatomy of a single subagent round trip

For each task delegation (e.g., T1, T2, …), the orchestrator (Opus) does the following per round:

1. **Reads the full conversation context** (CLAUDE.md, the eng plan, the orchestration reference, all prior task results) — typically **80–150K cached input tokens per round**.
2. **Sends a fresh agent prompt** (5–15K tokens of detailed task brief) plus pulls in any newly-changed files for context.
3. **Receives the subagent's summary** as a tool result (1–5K tokens, sometimes more for verification).
4. **Cache-writes the new state** for the next round (everything from this round becomes a cache-read on the next).

11 subagent invocations × ~80–150K context replay = ~13.9M cache reads. The orchestrator itself produced only 215K output tokens during `/imp` — the rest is context.

The 11 calls during `/imp`:

| #   | Call                  | Purpose                                               |
| --- | --------------------- | ----------------------------------------------------- |
| 1   | T1                    | Rewrite tier limits constants                         |
| 2   | T2                    | Delete daily-cron + unregister                        |
| 3   | T3                    | DB migration                                          |
| 4   | T4                    | Wire title-gen rate limit                             |
| 5   | T5                    | TS-green call-site patches                            |
| 6   | T6                    | Update tests                                          |
| 7   | T7                    | Sync CLAUDE.md                                        |
| 8   | T8                    | Tighten slot repository sigs (added during execution) |
| 9   | Final verification    | Full test/build sweep                                 |
| 10  | `/review` runner      | PR code review                                        |
| 11  | Critical-fix subagent | C1/H1/H2 fixes + re-verify                            |

**T2 + T3 ran in parallel; everything else was sequential**. Sequential delegation is unavoidable when tasks have ordering dependencies (T1 → T2/T3 → T4 → T5 → T6/T7), but it means each round adds a full context-replay cycle.

---

## 4. Top cost drivers (ranked)

1. **Opus as orchestrator** (~$110 of the $147 estimated cost). Cache reads are billed at $1.50/M for Opus vs $0.30/M for Sonnet — 5× cheaper. If the orchestrator had been Sonnet 4.6, the same 29.3M cache reads would have cost ~$8.80 instead of ~$44, and the 215K output would have been ~$2.15 instead of ~$16.
2. **Long-lived session.** The session also held the v3.1 cleanup, master plan, tier-model evaluation, and eng-plan creation **before** Phase 0 even started. Every Opus turn during `/imp` replayed all of that as cache-read input. None of it was load-bearing for the implementation execution.
3. **Skill preludes injected each invocation.** `/imp`, `/eng-design`, `/ux-design` each re-inject 15–25K of skill instructions on invocation, which then live in the conversation cache for the rest of the session.
4. **Verification + review subagent outputs.** Final verification reads the eng plan + runs all test suites; `/review` reads the entire diff + plan. Their summaries (well-formatted tables, tens of KB) become cached context that all subsequent turns replay.

---

## 5. Recommendations (apply later, not now)

These are ranked by expected savings vs effort. Implement after Phase 0 ships and the working state is stable.

### 5.1 Use Sonnet 4.6 as the orchestrator (highest ROI)

**Estimated savings:** ~$110 → ~$25 per equivalent workstream (about 5× cheaper).

**Mechanism:** Sonnet's 200K context is sufficient when work is delegated task-by-task. The orchestrator only needs CLAUDE.md, the eng plan, and the prior task summaries — well under 200K.

**Tradeoff:** Sonnet is slightly weaker at meta-cognition / strategic course corrections mid-flight. For locked-plan execution (which Phase 0 was), this is fine. Reserve Opus for the _planning_ phase (`/eng-design`, `/ux-design`) where reasoning depth matters more.

**How to apply:** `/model sonnet` before invoking `/imp`. Switch back to Opus for the next planning phase.

### 5.2 Start `/imp` in a fresh session (medium ROI)

**Estimated savings:** ~30–40% on the implementation segment.

**Mechanism:** The eng plan is self-contained — it's the only context `/imp` actually needs. Starting fresh avoids replaying the cleanup-sweep + master-plan + tier-eval + eng-plan-creation history (none of which the implementation references) on every Opus turn.

**How to apply:** `/clear` immediately before `/imp @<plan>.md`. The orchestrator's first turn loads the plan and sets up; cache-reads for the rest of `/imp` only replay the post-`/clear` state.

### 5.3 Don't ask the orchestrator to draft commit messages or PR bodies (small ROI)

**Estimated savings:** ~5%.

**Mechanism:** Those tasks involve large output tokens at $75/M. Delegate them to a Sonnet subagent or use a non-AI template.

### 5.4 Skip the dynamic-task-creation ceremony in auto mode (small ROI)

**Estimated savings:** ~2–5%.

**Mechanism:** TaskCreate/TaskUpdate calls plus their bookkeeping turns are non-trivial when there are 8+ tasks. In auto mode with a clear eng plan, they're not load-bearing. Use them for user visibility, but consolidate updates (don't update one-at-a-time).

### 5.5 For Phase 1+, consider phase-as-single-subagent (potentially huge ROI, higher risk)

**Estimated savings:** Could halve the implementation cost again.

**Mechanism:** Instead of orchestrating task-by-task from the parent, hand the entire eng plan to one Sonnet subagent and let _it_ sequence T1–T7 internally. The orchestrator gets one round trip instead of 11.

**Tradeoff:** Less mid-flight visibility for the user; higher chance of a subagent getting stuck without escalation. Better for well-scoped, low-risk phases. **Phase 0 was a good candidate** in retrospect because the plan was tight and tasks were small.

**How to apply:** The orchestrator launches one foreground Sonnet subagent with `Implement T1–T7 from <plan>. Run verification. Report back.` For higher-risk phases, fall back to per-task delegation.

### 5.6 Trim the `/eng-design` and `/imp` skill preludes (small but durable ROI)

**Estimated savings:** ~5–10% per invocation.

**Mechanism:** Skill files inject sizable instruction blocks. Some sections (e.g., the "Example Orchestration" walkthrough in `implementation-orchestration-reference.md`) are 800+ lines and rarely needed verbatim. Move worked examples to a separate doc that the orchestrator only reads when stuck.

**How to apply:** Refactor `.claude/skills/shared/implementation-orchestration-reference.md` into a tight "spec" + an extended "examples" doc. Skill points at the spec; orchestrator reads examples on-demand.

---

## 6. Action items for next time

When Phase 1 implementation kicks off:

- [ ] Run `/eng-design` for the Phase 1 plan in this (or a fresh) Opus session — keep the planning power.
- [ ] **Before invoking `/imp`**, run `/clear`, then `/model sonnet`, then `/imp @docs/technical/implementation/v3_pivots/<phase-1>.md`.
- [ ] Capture the same metrics post-Phase-1 and compare against this baseline.
- [ ] If Phase 1 scope is < ~5 tasks, try the phase-as-single-subagent pattern (5.5) and measure.

---

## 7. Baseline numbers to beat

| Metric                | This run (Phase 0, Opus orchestrator) | Target (Phase 1, Sonnet orchestrator) |
| --------------------- | ------------------------------------: | ------------------------------------: |
| `/imp` segment tokens |                                 15.7M |                                 < 10M |
| `/imp` segment cost   |                                  ~$70 |                                 < $15 |
| Total session cost    |                                 ~$147 |                                 < $50 |
| 5-hr limit headroom   |                   **0% (overflowed)** |                                 ≥ 50% |

---

**Footnote on "where did 33.5M tokens go":** Cache reads are mostly invisible to the user — they don't show up as text the user typed or saw. They're the cost of Opus rebuilding its working memory each turn from a long conversation. Long sessions + Opus + frequent skill invocations is the worst combination. Short focused sessions + Sonnet + lean preludes is the best.
