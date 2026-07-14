# Reliability

## Current State

This repository is greenfield (see [../ARCHITECTURE.md](../ARCHITECTURE.md)). As of 2026-07-14 there is no running service, no user-facing path, no background job, and no external dependency. Nothing can fail in production because nothing is deployed. This document records that baseline and flags the reliability decisions the first feature must make.

## Critical User-Facing Paths

- None exist yet.
- TODO(recall: list the critical user paths and their dependencies once the first feature ships.)

## Background Jobs / Scheduled Tasks / Workers

- **Application:** none.
- **Repo tooling only:** a monthly GitHub Actions workflow `.github/workflows/harness-refresh.yml` runs `npm run harness:refresh-check` to detect doc drift and open a reminder issue. This is a maintenance backstop, not a production job.
- TODO(recall: document application jobs/workers and their owners once they exist.)

## External Dependencies

- **Application:** none (no APIs, databases, queues, or CDNs).
- **Repo tooling:** GitHub Actions for CI. If it is unavailable, harness validation and the monthly drift check do not run, but nothing user-facing breaks.
- TODO(recall: list external dependencies and the blast radius if each goes down, once integrations exist.)

## Failure Handling Patterns

- No application failure paths exist yet.
- TODO(recall: document retry/timeout/circuit-breaker/graceful-degradation patterns as they are introduced.)

## Acceptable vs Unacceptable Failure Modes

- TODO(recall: define SLOs, acceptable degradation, and alerting ownership with the team before the first production deploy.)

## Failure Review Checklist

See also [review-checklists/reliability.md](./review-checklists/reliability.md).

- What is the user-visible blast radius?
- Can the action be retried safely?
- What logs, metrics, or traces confirm the diagnosis?
- What should alert, and who responds?
