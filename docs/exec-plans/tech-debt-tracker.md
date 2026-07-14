# Tech Debt Tracker

Record debt with enough detail that another engineer or agent can act on it later.

| Item | Impact | Owner | Next Step |
| --- | --- | --- | --- |
| Choose application language/framework | High | Engineering lead | Decide the stack; update ARCHITECTURE.md Tech Stack. Resolves `TODO(recall)` in ARCHITECTURE.md. |
| Choose persistence layer (or confirm stateless) | High | Engineering lead | Pick DB or declare no persistence; regenerate docs/generated/db-schema.md. |
| Define auth/identity model | High | Engineering lead | Document auth strategy, secrets, env vars in docs/SECURITY.md once a framework is chosen. |
| Define product personas & core outcomes | High | Product owner | Fill docs/PRODUCT_SENSE.md; drives ARCHITECTURE System Shape. |
| Define SLOs, failure posture & alerting | Medium | Team | Fill docs/RELIABILITY.md before first production deploy. |
| Choose hosting/deployment target | Medium | Engineering lead | Record in ARCHITECTURE.md; add deployment runbook when it exists. |
