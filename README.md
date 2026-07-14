# recall-CarloGuerra-CarloGuerra-1784058240306

This repository was bootstrapped with `create-harness-repo`.

## Operating Model

- `AGENTS.md` is the top-level table of contents for humans and coding agents.
- `ARCHITECTURE.md` captures the intended system boundaries.
- `docs/` is the versioned system of record for product, quality, security, reliability, and active execution plans.
- `scripts/harness-validate.mjs` checks that the repo still matches this operating model.

## First Hour Checklist

1. Update `ARCHITECTURE.md` to reflect the real product shape.
2. Replace placeholder scores in `docs/QUALITY_SCORE.md`.
3. Write the first execution plan with `node scripts/new-plan.mjs "Ship the first feature"`.
4. Add real content under `apps/` and `packages/`.
5. Run `npm run harness:validate`.

## Working with AI Agents

This repo uses the Agentic Skills operating model.
See [AGENTS.md](./AGENTS.md) for the agent operating model and coding conventions, and [docs/AGENTIC_SKILLS_GUIDE.md](./docs/AGENTIC_SKILLS_GUIDE.md) for what to do when a gate fires.
