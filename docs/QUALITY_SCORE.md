# Quality Score

Update this document whenever the team materially improves or accepts quality tradeoffs. Assessment as of 2026-07-14, greenfield repository (no application code — see [../ARCHITECTURE.md](../ARCHITECTURE.md)).

| Area | Score | Notes | Next Action |
| --- | --- | --- | --- |
| Architecture | D | No application architecture exists yet; only the monorepo scaffold (`apps/`, `packages/`) and intended layers are defined. | Choose the stack and land the first `apps/` module inside the documented layer boundaries. |
| Testing | D | No test framework, tests, or coverage — there is no application code to test. | Pick a test runner with the framework and require tests for the first feature slice. |
| Security | C | No attack surface exists yet, so no active risk; a secret scanner (`npm run harness:secret-scan`) is already wired, but auth/secret posture is undefined. | Define the auth model and required env vars in docs/SECURITY.md when the first feature is scoped. |
| Reliability | D | No runtime, jobs, SLOs, or alerting exist; nothing is deployable. | Define SLOs and failure posture in docs/RELIABILITY.md before the first production deploy. |
| Docs | B | Harness docs are installed and now customized to the real greenfield state with targeted TODOs instead of generic template text. | Resolve the outstanding TODO(recall) items as the team makes stack/product decisions. |
