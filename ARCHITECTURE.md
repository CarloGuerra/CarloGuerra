# Architecture

## Current State

This repository is **greenfield**. As of 2026-07-14 it contains only the Agentic Skills harness scaffold — durable docs (`docs/`), guardrail scripts (`scripts/`, `scripts/hooks/`), CI workflows (`.github/workflows/`), and empty `apps/` and `packages/` directories (each holding only a `.gitkeep`). There is **no application source code, framework, database, or runtime yet**. This document describes the intended structure the first feature must fit into; the concrete stack is still an open decision.

## System Shape

TODO(recall: define the product in one paragraph with the product owner — what the system does and for whom. No source code exists yet to infer it from.)

## Tech Stack

The only committed technology is the harness tooling itself:

- **Repo automation:** Node.js ES modules (`"type": "module"` in `package.json`), run via `node scripts/*.mjs`. No dependencies are declared — the scripts use only the Node standard library.
- **CI:** GitHub Actions (`.claude/settings.json` wires local hooks; `.github/workflows/harness.yml` and `harness-refresh.yml` run harness checks).

Everything below is undecided:

- TODO(recall: choose the application language and framework with the engineering lead.)
- TODO(recall: choose the database/persistence layer, or confirm the system is stateless.)
- TODO(recall: choose the hosting/deployment target.)
- TODO(recall: choose the auth/identity approach — see docs/SECURITY.md.)

## Intended Layers

The harness recommends explicit layers so agent-generated work does not tangle concerns. Adopt these as the first code lands:

1. `types`: shared contracts, DTOs, and schemas.
2. `config`: environment loading and feature flags.
3. `repo`: storage and external IO adapters.
4. `service`: business logic and orchestration.
5. `runtime`: application entrypoints, jobs, CLI, routes, and handlers.
6. `ui`: presentation code and composition.

## Package Boundaries

- `apps/`: deployable applications. Currently empty (`.gitkeep`).
- `packages/`: shared code with clear ownership. Currently empty (`.gitkeep`).
- `docs/`: durable context and generated artifacts. The versioned system of record.
- `scripts/`: repo automation and guardrails (`harness-validate.mjs`, `new-plan.mjs`, `harness-refresh.mjs`, `secret-scan.mjs`, `compound-check.mjs`, and `scripts/hooks/*`).

## Non-Negotiable Invariants

- Domain logic does not depend on UI concerns.
- External APIs are wrapped behind adapters or repositories.
- Configuration is loaded in one place and passed inward.
- Generated files live under `docs/generated/` or another clearly named directory.

## Key Decisions Already In Place

- The Agentic Skills operating model governs the repo: durable context lives in `docs/`, substantial work requires an execution plan under `docs/exec-plans/active/`, and `npm run harness:validate` guards structural drift.
- `apps/`/`packages/` monorepo layout is committed to, even before any app exists.

## What This System Explicitly Does NOT Do (Yet)

- No application, API, UI, or CLI is implemented.
- No data is stored or processed.
- No external integrations exist.

Update this document the moment the first real code lands — replacing the TODOs above with the actual stack, layers, and boundaries.
