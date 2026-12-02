# ClientSphere Phase 3 — Final implementation pack

Phase 3 adds the FastAPI intelligence service, lead import processing, task CRUD, BullMQ workflow execution, database-backed automation history, CI, API documentation, Docker service overlay, and operational runbooks.

## Apply

Extract this ZIP and run from the extracted `phase3` directory:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\apply-phase3.ps1 -ProjectRoot C:\ClientSphere
```

The script overlays only files included in Phase 3. It does not replace the root `.env`, delete data, reset the database, or stop containers belonging to other projects.

## One-time dependency and migration steps

```powershell
npm install
npm run db:generate
npm run db:migrate
```

The migration creates the automation rules and execution-history tables. Review the SQL migration before applying. Never use `prisma migrate reset` for this project.

## Start services locally

Terminal 1:

```powershell
npm run dev:api
```

Terminal 2:

```powershell
npm run dev:web
```

Terminal 3 (requires a ClientSphere-isolated Redis at `localhost:6386`):

```powershell
npm run dev:worker
```

Terminal 4 (Python intelligence):

```powershell
cd services\intelligence
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8002
```

## Verification

```powershell
npm run lint
npm test
npm run build
cd services\intelligence
python -m pytest -q
```

Python tests were run while assembling this pack: **8 passed**. Node/Prisma build, database migration, worker execution, and browser end-to-end tests still need to be run against your local environment after applying the pack; this ZIP does not claim those tests have passed.

## Docker Compose overlay

For a containerized application stack, use the existing database compose file plus the overlay:

```powershell
docker compose -f docker-compose.yml -f docker-compose.services.yml up -d --build
```

The overlay uses ports 3001 (web), 4001 (API), 8002 (intelligence), and 6386 (Redis). It reuses the existing PostgreSQL service and volume. Apply the Prisma migration with the command in `docs/PHASE3-OPERATIONS.md` before using automation.

## Honest completion status

This pack completes several major assessment slices, but it does not silently claim all 15 handbook assessments are finished. Read `docs/ASSESSMENT-TRACEABILITY-PHASE3.md` for implemented scope and remaining evidence/features, particularly provider integrations, full team/field-level RBAC, complete entity edit/detail UX, E2E/concurrency testing, cloud deployment, and incident simulation evidence.
