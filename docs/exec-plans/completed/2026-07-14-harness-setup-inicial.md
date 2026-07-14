# Harness Setup Inicial

## Goal

Adapt the freshly scaffolded Agentic Skills harness to this specific repository so the core docs describe the real state of the project rather than generic template text. The repository is currently greenfield — only the harness scaffold exists, with no application source under `apps/` or `packages/` — so this plan captures that reality honestly and converts every undecided architectural/product/security/reliability question into a targeted `TODO(recall: ...)` that names what is missing and who should provide it.

## Scope

- In scope: Customizing `ARCHITECTURE.md`, `docs/SECURITY.md`, `docs/RELIABILITY.md`, `docs/QUALITY_SCORE.md`, `docs/PRODUCT_SENSE.md`, `docs/generated/db-schema.md`, `docs/DESIGN.md`, and `docs/FRONTEND.md` to reflect the greenfield state; running harness validation.
- Out of scope: Writing any application code, choosing the tech stack, defining product personas, or provisioning infrastructure. Those are team decisions the docs now flag as TODOs.

## Assumptions

- The repository is intentionally greenfield; the empty `apps/.gitkeep` and `packages/.gitkeep` are placeholders, not deleted code.
- No stack, framework, database, or auth model has been chosen yet, so no architecture may be invented.
- `AGENTS.md` and `README.md` already reflect the intended operating model and need no rewrite.

## Risks

- Inventing a stack or product that does not exist would mislead future agents — mitigated by using TODOs instead of guesses.
- Broken relative links or missing required files would fail `npm run harness:validate` — mitigated by running validation before completion.

## Execution Steps

1. Read the scaffold: README, package.json, ARCHITECTURE, all `docs/*`, scripts, and hooks. (done)
2. Confirm no source code exists anywhere outside the harness scaffold. (done)
3. Rewrite the greenfield-facing docs with real state + targeted TODOs.
4. Run `npm run harness:validate` and record the result in the Validation Log.

## Review Checklist

- Relevant checklist: production-readiness (repo bootstrap). No security, data, migration, or runtime surface exists yet, so those checklists are N/A until the first feature.
- Confirmed no generic "describe X here" template text remains in customized docs.

## Validation Log

- `npm run harness:validate` → passed. Recorded 2026-07-14 during first-use customization.
- `npm run harness:validate` → passed again after restoring the real greenfield content into the working tree (the docs had reverted to generic template text) and aligning README wording to "Agentic Skills".
- Confirmed via filesystem scan that no source files (`*.ts/js/py/go/rb/java`) exist outside `scripts/`.
- Outstanding team decisions (stack, persistence, auth, personas, SLOs, hosting) recorded in [../tech-debt-tracker.md](../tech-debt-tracker.md) and mirrored as `TODO(recall: ...)` in the relevant docs.

## Compound Opportunity

- No durable compound note is warranted yet: there is no code, bug, or production lesson to capture. The first real feature is where compound capture begins. This reasoning is recorded so the decision gate is satisfied.

## Lessons Captured

- No compound capture needed for a greenfield bootstrap — recorded here per the compound decision gate. Future capture starts with the first shipped feature.

## Exit Criteria

- [x] Every scaffolded doc contains either real project state or a targeted `TODO(recall: ...)` — no generic template instructions remain.
- [x] `npm run harness:validate` passes.
- [x] Outstanding team decisions (stack, auth, data, personas, SLOs, hosting) captured in [../tech-debt-tracker.md](../tech-debt-tracker.md) and as `TODO(recall: ...)` in the docs — this bootstrap plan's deliverable is complete; those decisions are future feature work, not part of this plan.
