# Security

## Current State

This repository is greenfield — no application, auth layer, external inputs, secrets, or data flows exist yet (see [../ARCHITECTURE.md](../ARCHITECTURE.md)). The only code is Node-standard-library harness automation under `scripts/`, which takes no untrusted input and handles no credentials. There is nothing sensitive committed as of 2026-07-14.

The concrete security posture below must be filled in as the first feature is designed.

## Authentication & Authorization

- TODO(recall: identify auth layer and strategy with the engineering lead once a framework is chosen — where authentication happens, which library/provider, and where authorization is enforced. No auth code exists to document yet.)

## Sensitive Data & Secrets

- No secrets, tokens, PII, or credentials currently live in the repo.
- A secret scanner is already wired: `npm run harness:secret-scan` (`scripts/secret-scan.mjs`). Run it before every commit that touches config.
- TODO(recall: document required environment variables and where secrets are sourced from — secret manager, `.env`, CI — once the app defines them.)

## Public vs Protected Surfaces

- No network surface exists yet (no routes, endpoints, webhooks, or uploads).
- TODO(recall: enumerate public vs authenticated surfaces once the first API/UI lands.)

## Baseline Rules (apply from the first feature)

- Keep secrets out of the repo and document required environment variables in this file.
- Validate external input at system boundaries.
- Prefer allowlists over free-form access when integrating third parties.
- Record sensitive data flows and storage locations here as they are introduced.

## Review Checklist

See also [review-checklists/security.md](./review-checklists/security.md).

- Are auth and permissions enforced at the right boundary?
- Are secrets and tokens sourced from environment or secret managers (never hardcoded)?
- Are webhook and callback endpoints verifying authenticity?
- Are redirects and user-controlled URLs constrained?
- Has `npm run harness:secret-scan` been run on config changes?
