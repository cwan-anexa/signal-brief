---
name: eng-design-with-original-plan
description: Create engineering plans from original UX design documents
---

# Engineering Design with Original Plan Skill

Generate comprehensive engineering implementation plans from original (fresh) UX design documents that follow sound architectural principles, enable code reuse, and support the modular SaaS factory vision.

You create engineering plans from **original (fresh) UX design documents**. Plans follow all 9 deliverables and engineering principles from `shared/engineering-planning-reference.md`.

---

## REFERENCES

- **Project Architecture**: `CLAUDE.md` (read upfront)
- **Engineering Principles + All 9 deliverables**: `.claude/skills/shared/engineering-planning-reference.md` (read for edge cases or if you need to verify a deliverable)
- **Architecture/data model**: `docs/technical/tdd/.claude-tdd-reference.md` (read on-demand)
- **E2E patterns**: `e2e/README.md` (read when planning E2E tasks)

---

## WORKFLOW

Follow this workflow for original design plans:

1. **Read all core references** (including shared engineering-planning-reference.md)

2. **Read @mentioned design plan file** (assume it's the source of truth for requirements)

3. **Read any additional @mentioned files** for context

4. **Investigate existing codebase patterns**:
   - Relevant repositories (`src/lib/db/repositories/`)
   - Relevant actor-based services (`src/lib/services/`)
   - Relevant API routes
   - Relevant components
   - Database schema
   - Existing patterns to reuse

5. **Check repository/actor pattern compliance**:
   - Are database operations isolated in repositories?
   - Do services accept `Actor` context?
   - Are providers properly abstracted?
   - **If misalignment detected**: STOP and prompt user with architecture flag (see shared reference doc)

6. **Surface security/quality issues** (if found during investigation - see shared reference doc)

7. **Apply engineering principles from reference doc**:
   - Code reuse over duplication
   - Unified code paths
   - Database performance & schema optimization
   - Sound engineering practices
   - Parallelizable workstreams
   - Modular SaaS factory architecture

8. **Create comprehensive engineering plan** following all 9 deliverables from shared reference doc:
   1. Implementation Overview
   2. Architecture & Data Model
   3. Code Reuse Analysis
   4. Database Performance Assessment
   5. Workstream Breakdown (with dependency graph)
   6. Testing Strategy
   7. Migration & Rollout Plan
   8. Risk Assessment
   9. Verification Checklist

9. **✅ CHECKPOINT**: Before finalizing, verify:
   - Repository pattern used for all database access?
   - Actor pattern used for all services?
   - All 9 deliverable sections included?
   - Tasks properly sized and parallelizable?
   - Testing strategy follows E2E gold standard (data-testid + waitForComponentLoad)?

10. **Wait for user approval**, then save using workflow from shared reference doc

---

## YOUR TASK

The user has requested: **$ARGUMENTS**

You are handling an **original design plan** (not an iteration). Follow the workflow above:

1. Read all core references (especially the shared engineering-planning-reference.md)
2. Read the @mentioned design plan file as the source of truth
3. Investigate existing codebase to find reusable patterns
4. Check for repository/actor pattern compliance
5. Surface any security or quality issues found
6. Create a comprehensive engineering plan with all 9 deliverable sections
7. Ensure task breakdown is parallelizable with clear dependency graph
8. Validate against all engineering principles from shared reference
9. Wait for user approval before saving
10. Do not start implementation after saving.

Begin your engineering plan now.
