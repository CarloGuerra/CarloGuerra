# AGENTS.md

## Read Before Major Changes

- [ARCHITECTURE.md](./ARCHITECTURE.md): system boundaries, layering, and ownership.
- [docs/design-docs/core-beliefs.md](./docs/design-docs/core-beliefs.md): operating principles for humans and agents.
- [docs/PLANS.md](./docs/PLANS.md): when to open an execution plan and how to keep it current.
- [docs/PRODUCT_SENSE.md](./docs/PRODUCT_SENSE.md): users, outcomes, product tradeoffs, and non-goals.
- [docs/QUALITY_SCORE.md](./docs/QUALITY_SCORE.md): current quality bar and the biggest gaps.
- [docs/SECURITY.md](./docs/SECURITY.md): security constraints and review checklist.
- [docs/RELIABILITY.md](./docs/RELIABILITY.md): runtime expectations, SLOs, and failure posture.
- [docs/COMPOUND_ENGINEERING.md](./docs/COMPOUND_ENGINEERING.md): compound engineering workflow, decision gate, and capture rules.

## Conditional Reads

- UI/product surface changes: read [docs/DESIGN.md](./docs/DESIGN.md) and [docs/FRONTEND.md](./docs/FRONTEND.md).
- Database/model/query/migration work: read [docs/generated/db-schema.md](./docs/generated/db-schema.md).
- Product/spec work: read [docs/product-specs/index.md](./docs/product-specs/index.md).
- Design-system work: read [docs/design-docs/index.md](./docs/design-docs/index.md).

## Required Working Rules

1. Keep durable context in the repo, not only in chat history.
2. Update architecture or docs when code changes invalidate them.
3. Use an execution plan for substantial or multi-step work.
4. Prefer small diffs that preserve architectural boundaries.
5. For substantial work, do not report completion while its execution plan remains in `docs/exec-plans/active/`.
6. Run `npm run harness:validate` before opening a PR.

## Pre-Mutation Gate

Before any edit, dependency install, codegen, or formatting rewrite, decide whether the task is substantial. If it is, read `AGENTS.md`, `docs/PLANS.md`, `ARCHITECTURE.md`, and the relevant active plan before editing.

If substantial work has no active plan, create one with `node scripts/new-plan.mjs "Title"` before mutation. If editing already started, stop, acknowledge the miss, create or update the plan, record current state, then continue.

Final reports must include the plan used, validations run, results, compound capture decision, and whether the plan was moved to completed.
