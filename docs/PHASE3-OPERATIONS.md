# ClientSphere Phase 3 — Operations and assessment extensions

## Python intelligence service

The FastAPI service is deliberately stateless. PostgreSQL remains the source of truth; Express retrieves organization-scoped records and sends only the required aggregates/rows to Python.

Run locally from `services/intelligence`:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --reload --port 8002
python -m pytest -q
```

Endpoints:

- `GET /health`
- `POST /v1/leads/preview` — normalization, validation, duplicate candidates, explainable scoring
- `POST /v1/leads/import/preview` — CSV upload preview (UTF-8, 5 MB, 5,000 rows maximum)
- `POST /v1/analytics/forecast` — open pipeline and stage-probability weighted forecast
- `POST /v1/analytics/velocity` — descriptive stage elapsed-time statistics
- `POST /v1/analytics/priority` — deterministic heuristic ranking

Scoring is a transparent heuristic, not a trained ML model. Forecast probability is taken from the configured pipeline stage; no currency conversion or time-window adjustment is performed.

## Database migration

Phase 3 adds durable automation rules and execution records. It does not reset or recreate the database.

```powershell
npm run db:generate
npm run db:migrate
```

Review `apps/api/prisma/migrations/20261202000100_automation_engine/migration.sql` before applying it. Keep the existing initial migration and the existing database volume. Do not use `prisma migrate reset`.

## Redis and automation worker

For local development, run a Redis instance on `localhost:6386` (or set `REDIS_URL` to your own isolated Redis URL). Start the API and web app as usual, then in another terminal:

```powershell
npm run dev:worker
```

The worker consumes BullMQ jobs, retries failures up to three times with exponential backoff, stores execution attempts/errors, and uses a unique `(ruleId,eventKey)` constraint plus deterministic queue job IDs for idempotency. Actions run in one database transaction; a successful execution and its CRM actions commit together. Failed executions can be retried through `POST /api/v1/automation/executions/{id}/retry`.

Supported triggers: `LEAD_CREATED`, `LEAD_STATUS_CHANGED`.

Supported actions: `UPDATE_LEAD_STATUS`, `CREATE_TASK`, `CREATE_ACTIVITY`.

Rule delays are capped at 30 days. Event depth is capped to prevent automation loops. Actions do not recursively emit new events. Start the worker before expecting background actions to run; if Redis or the worker is down, lead creation still succeeds and the dispatch failure is logged, while the execution remains pending for controlled re-dispatch/recovery.

## CSV lead import

The Leads screen accepts CSV with `firstName` and `lastName` headers. Optional columns: `email`, `phone`, `company`, `companyName`, `source`. The UI previews normalized rows, duplicate candidates, invalid rows, and deterministic lead scores. Commit is limited to 500 rows per request. The API rechecks existing organization records immediately before a transaction, skips duplicates, creates accepted leads, and writes audit entries. This is not a distributed exactly-once import; concurrent imports can still race on records without a database uniqueness key. For large or high-concurrency production imports, add a persisted import-batch/idempotency model and enforce normalized dedupe keys at the database layer.

## Compose stack

The existing `docker-compose.yml` owns PostgreSQL. The overlay adds Redis, API, worker, web, and FastAPI without replacing the base file:

```powershell
docker compose -f docker-compose.yml -f docker-compose.services.yml up -d --build
```

The overlay maps web to `http://localhost:3001`, API to `http://localhost:4001`, FastAPI to `http://localhost:8002`, and Redis to `localhost:6386`. PostgreSQL remains the existing compose service and volume. These ports are intentionally distinct from common local development ports.

Apply migrations before first use of the new automation tables:

```powershell
docker compose -f docker-compose.yml -f docker-compose.services.yml run --rm api npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
```

Do not use `down -v`; it deletes persistent database/Redis data.

## Backup and restore

Use the supplied PowerShell scripts. A backup is a plain SQL dump; keep it outside Git and protect it as sensitive data.

```powershell
.\scripts\backup-clientsphere.ps1
.\scripts\restore-clientsphere.ps1 -BackupFile .\backups\clientsphere-YYYYMMDD-HHMMSS.dump -ConfirmOverwrite
```

Restore overwrites the target database. Verify the backup and confirm the target before running it.

## CI

GitHub Actions runs Node type/lint checks, API tests, Node builds, and Python pytest on pushes and pull requests to `main` and `develop`. Configure branch protection in GitHub (require the CI check and PR review); repository files cannot enable server-side branch protection by themselves.
