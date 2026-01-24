# Documentation

This folder contains all project documentation for AI Intelligence Briefing, organized by category.

---

## Quick Links

| Document | Description |
|----------|-------------|
| [TDD](./technical/tdd/ai_intelligence_briefing_tdd_mvp.md) | Technical Design Document with milestones |
| [Task Breakdown](./technical/tdd/ai_intelligence_briefing_task_breakdown.md) | Implementation tasks (30-60 min each) |
| [PRD](./technical/pdd/ai_intelligence_briefing_prd_mvp.md) | Product Requirements with user journeys |
| [UX Design](./design/ux/ai_intelligence_briefing_ux_design_mvp.md) | User experience specifications |
| [Tech Stack](./reference/tech_stack.md) | Technology reference guide |

---

## Structure

### Technical Documentation
- **`technical/tdd/`** - Technical Design Documents
  - `ai_intelligence_briefing_tdd_mvp.md` - Main TDD with architecture and milestones
  - `ai_intelligence_briefing_task_breakdown.md` - Detailed implementation tasks
- **`technical/pdd/`** - Product Design Documents
  - `ai_intelligence_briefing_prd_mvp.md` - Product requirements, user journeys, metrics

### Design Documentation
- **`design/ux/`** - UX Design documents
  - `ai_intelligence_briefing_ux_design_mvp.md` - Full UX specifications
  - `ai_intelligence_briefing_wireframe_checklist_mvp.md` - Component/state checklist

### Content Documentation
- **`content/copywriting/`** - Copywriting guidelines
  - `ai_intelligence_briefing_microcopy_mvp.md` - UI copy and messaging

### Reference Documentation
- **`reference/`** - Technical reference materials
  - `tech_stack.md` - Technologies and patterns
  - `share_content_spec.md` - Sharing functionality spec

### Business Documentation
- **`business/strategy/`** - Business strategy documents
- **`business/marketing/`** - Marketing plans and campaigns

### Draft Documentation
- **`draft/`** - Work-in-progress documents (reference only)

---

## Document Relationships

```
PRD (What to build)
 │
 ├── TDD (How to build it)
 │    │
 │    └── Task Breakdown (Step-by-step tasks)
 │
 └── UX Design (User experience)
      │
      ├── Wireframe Checklist (Components)
      │
      └── Microcopy (UI text)

Reference Docs (Supporting information)
 ├── Tech Stack
 └── Share Content Spec
```

---

## For New Team Members

### Start Here
1. Read the [PRD](./technical/pdd/ai_intelligence_briefing_prd_mvp.md) to understand what we're building
2. Review the [TDD](./technical/tdd/ai_intelligence_briefing_tdd_mvp.md) for technical architecture
3. Check [Tech Stack](./reference/tech_stack.md) for technology overview

### Implementation
1. Follow the [Task Breakdown](./technical/tdd/ai_intelligence_briefing_task_breakdown.md) for step-by-step guidance
2. Reference [UX Design](./design/ux/ai_intelligence_briefing_ux_design_mvp.md) for user flows
3. Use [Microcopy](./content/copywriting/ai_intelligence_briefing_microcopy_mvp.md) for UI text

---

## Naming Conventions

- All MVP documents include `_mvp` suffix
- Product name: **AI Intelligence Briefing** (not "news aggregator")
- File naming: `ai_intelligence_briefing_[type]_[version].md`

---

## Updating Documentation

When updating documentation:
1. Keep the "Date" field current at the top of each document
2. Maintain cross-references between documents
3. Update this README if adding new documents
4. Draft documents in `draft/` until ready for production use
