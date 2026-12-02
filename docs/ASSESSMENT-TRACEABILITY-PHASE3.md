# Assessment traceability — Phase 3

This document distinguishes working implementation from remaining work; a feature must not be described as production-complete merely because its folder or route exists.

| Assessment | Phase 3 evidence | Status / limitation |
|---|---|---|
| 01 CRM frontend | Authenticated shell, live dashboard, API-backed lead/contact/company/activity views, opportunity Kanban with stage transitions and collaborator detail, lead CSV preview/import, task UI, forecast/ranking, automation UI | Partial: no full contact/company detail route or complete edit/delete UX for every entity yet |
| 02 CRM backend APIs | Lead/contact/company/opportunity/activity APIs, task CRUD/completion, import commit, automation rule/event/execution APIs | Partial: entity update/delete coverage is uneven; custom fields and full pipeline administration remain outstanding |
| 03 Relational model | ContactCompany M:N, OpportunityMember M:N, ownership, activities, audit logs, automation rules/executions, indexes and constraints | Core relationship cases modeled; custom fields and persistent normalized dedupe keys are not yet modeled |
| 04 Access control | JWT validation, refresh rotation/revocation, roles on destructive/rule actions, organization-scoped queries and cross-org owner/relationship checks | Partial: team-level record sharing and field-level restrictions need a complete policy matrix and tests |
| 05 Python lead processing | FastAPI CSV preview, normalization, validation, duplicate candidates, score factors, limits, pytest | Implemented as deterministic heuristic; commit path is Express transaction, not Python |
| 06 FastAPI sales intelligence | Forecast, velocity statistics, lead-priority ranking with assumptions and validation | Forecast and priority are wired to Express; velocity endpoint is available but not yet connected to a CRM stage-history source |
| 07 Workflow automation | PostgreSQL rules/execution history, BullMQ delay/retries, loop depth guard, transactional task/activity/lead-status actions, manual retry | Implemented for the listed triggers/actions; no visual condition builder, email delivery, or arbitrary workflow scripting |
| 08 External integrations | No live provider integration is claimed | Remaining: sandbox email/calendar adapter, telephony webhook verification/idempotency, external lead-capture integration and consent management |
| 09 Docker stack | Dockerfiles and compose overlay for web/API/FastAPI/worker/Redis plus existing PostgreSQL | Local container topology provided; run and capture evidence in the target environment |
| 10 Git collaboration | CODEOWNERS and PR template | GitHub branch protection and actual PR review evidence must be configured/performed in repository settings |
| 11 CI/CD | GitHub Actions CI for Node and Python checks/builds | No automatic image publishing, cloud staging deploy, approvals, or rollback pipeline yet |
| 12 Test strategy | API health/authorization tests and Python unit tests | Remaining: database-backed integration tests, concurrency/dedupe tests, browser E2E, full role matrix and coverage report |
| 13 API documentation | OpenAPI YAML and Postman collection | Keep specification synchronized as routes evolve; generated Swagger UI is not mounted yet |
| 14 Production deployment | Compose overlay, environment examples, backup/restore scripts and operational notes | No cloud URL, DNS, HTTPS certificate, managed DB, external monitoring, or verified offsite backup is claimed |
| 15 Incident simulation | Operational notes and known failure boundaries | RCA/regression simulations for duplicate imports, wrong assignment, failed automation, forecast discrepancy and slow reports still need to be executed and recorded |

The handbook's mandatory scope remains the authority: all 15 assessments require demonstrable evidence. The items explicitly marked remaining above must be completed and verified before claiming the full 1,500-point brief is finished.
