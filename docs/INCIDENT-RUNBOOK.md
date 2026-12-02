# ClientSphere incident runbook

## First response

1. Record UTC time, reporter, affected organization, request ID, endpoint, and observed impact.
2. Preserve relevant application logs and database state before changing data.
3. Check `/health`, `/ready`, API logs, PostgreSQL health, Redis health, and worker status.
4. Do not replay non-idempotent actions until the event key and execution record have been inspected.

## Scenario A — duplicate lead import

- Reproduce with two CSV rows sharing a normalized email, phone, or name/company key.
- Inspect preview duplicate output and compare the organization's existing leads.
- Verify import transaction and audit records.
- Regression tests: duplicate within one CSV, duplicate against existing record, invalid row adjacent to duplicate, and repeated import request.
- Known race: imports running concurrently can still duplicate when no DB-level normalized unique key exists. Mitigation for production is a dedicated normalized fingerprint table/unique index plus import batch idempotency.

## Scenario B — incorrect lead assignment

- Capture lead ID, current owner ID, request ID, and authenticated actor.
- Confirm owner belongs to the same organization and account is active.
- Correct using an authorized update; retain audit history.
- Add a regression test for cross-organization owner assignment.

## Scenario C — failed automation

- Inspect `AutomationExecution` status, attempts, error, rule enabled state, and Redis job state.
- Correct the underlying cause (worker down, invalid target, DB outage).
- Retry only a FAILED execution using the retry endpoint; deterministic event key prevents duplicate execution creation.
- Verify resulting CRM action and execution success in one committed transaction.

## Scenario D — inaccurate forecast

- Compare source opportunity amounts and stage probabilities with the report output.
- Verify OPEN records are weighted by stage probability; WON is separate and LOST is excluded.
- Check currency assumptions: values are not converted or consolidated across currencies in the current forecast.
- Add a fixture regression test for stage probability and status handling.

## Scenario E — slow reporting

- Capture request ID, endpoint latency, row counts, and query plan before changing indexes.
- Confirm pagination/limits; inspect indexes and N+1 query patterns.
- Prefer measured query/index changes and retain before/after evidence.

## Recovery and closure

Record root cause, timeline, impact, corrective action, regression test, owner, and prevention follow-up. Restore from a verified backup only after confirming the target database and recovery point. Do not delete Docker volumes as a troubleshooting shortcut.
