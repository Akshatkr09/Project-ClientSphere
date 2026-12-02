# Assessment Traceability

This matrix maps the 15 mandatory handbook assessments to project increments. “Phase 1 foundation” is not a declaration that the entire assessment has passed.

| Assessment | Requirement | Planned increment | Evidence to retain |
|---|---|---|---|
| 01 | CRM frontend: profiles, relationships, Kanban, opportunity detail, timeline, import wizard, dashboards | Phase 1 + UI completion | Screenshots, demo recording, component tests |
| 02 | CRUD/workflow APIs for CRM entities | Phase 1 + Phase 2 | OpenAPI, Supertest results, Postman collection |
| 03 | Many-to-many links, opportunity teams, ownership, custom fields, dedupe keys, audit | Phase 1 foundation + Phase 2 schema extension | ERD, migrations, integrity tests |
| 04 | Organization/team roles, record ownership, sharing, field restrictions, sensitive-data audit | Phase 1 foundation + Phase 2 hardening | Role/resource authorization test matrix |
| 05 | CSV import, normalization, duplicate candidates, validation report, explainable scoring | Phase 2 | Sample CSV, report output, pytest and benchmark |
| 06 | Conversion, velocity, forecast, priority analytics | Phase 2 | Formula documentation, fixtures, API tests |
| 07 | Triggers, conditions, actions, delay, retry, execution history, loop protection | Phase 2 | Rule examples, execution logs, idempotency tests |
| 08 | Email/calendar sandbox, telephony mock/webhook, lead-capture endpoint, consent | Phase 2 | Sandbox configuration, webhook test evidence |
| 09 | Full container stack, health checks, persistence | Phase 3 | Compose config, health checks, restart/persistence test |
| 10 | Feature branches, pull requests, protected branches, ownership, reviewed migrations | Phase 3 / repository process | Branch protection screenshots, PRs, CODEOWNERS |
| 11 | Lint, types, tests, scans, image publishing, staging and rollback | Phase 3 | GitHub Actions runs and deployment log |
| 12 | Duplicate data, relationships, team access, transitions, retries, concurrency and imports | All phases | Test plan, CI output, failure-path records |
| 13 | OpenAPI endpoints, pagination, error handling, webhooks | Phase 1 + Phase 2 | OpenAPI spec and Postman collection |
| 14 | Multi-tenant production deployment, HTTPS, private DB, backup, logs, metrics | Phase 3 | Live URL, TLS proof, backup/restore record |
| 15 | Incident reproduction, diagnosis, RCA and regression tests | Phase 3 | Incident runbooks, RCA, regression test output |

## Scoring model from the handbook

Each assessment is marked out of 100: functional correctness 30, architecture and technical implementation 25, code quality and maintainability 15, testing and error handling 15, documentation and demonstration 15. Total across 15 is 1,500. A high aggregate does not waive critical security or data-integrity failures.
