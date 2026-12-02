# ClientSphere

An enterprise CRM, sales pipeline, and workflow automation platform built for the Technical Skills Evaluation Cohort project brief.

## Monorepo

- `apps/web` - Next.js App Router interface (TypeScript + Tailwind)
- `apps/api` - Express REST API, Prisma data layer, authentication and CRM modules
- `services/intelligence` - FastAPI service (introduced in Phase 2)
- `infra` - Docker and deployment assets (expanded in Phase 3)
- `docs` - architecture, requirements traceability, API and operational notes

## Phase 1 scope

Phase 1 establishes the runnable application foundation and the core CRM domain: authentication, organization-scoped users, leads, contacts, companies, contact-company relationships, opportunities, opportunity collaborators, activities, tasks, pipeline stages, and audit events.

Phase 2 will add CSV processing, duplicate detection, lead scoring, sales analytics, Redis/BullMQ jobs, workflow automation, and sandbox integrations. Phase 3 will complete CI/CD, operational hardening, deployment evidence, incident exercises, and submission documentation. These later-phase items are not represented as completed in Phase 1.

## Prerequisites

- Node.js 22 LTS (or newer compatible Node 22 release)
- npm 10+
- Docker Desktop with Docker Compose
- Git

## Quick start

1. Copy `.env.example` to `.env` and change the development secrets/passwords.
2. Start PostgreSQL: `docker compose up -d postgres`.
3. Install dependencies: `npm install`.
4. Generate Prisma Client: `npm run db:generate`.
5. Apply migrations: `npm run db:migrate`.
6. Seed demo data: `npm run db:seed`.
7. Start the app: `npm run dev`.

Web: <http://localhost:3000>  
API: <http://localhost:4000/api/v1>  
API health: <http://localhost:4000/health>

Demo credentials after seeding:

- Admin: `admin@clientsphere.local` / `ChangeMe123!`
- Sales: `sales@clientsphere.local` / `ChangeMe123!`

These credentials and seed records are for local development only. Change them before any shared deployment.

## Useful commands

- `npm run dev` - start web and API in development
- `npm run dev:web` - start Next.js only
- `npm run dev:api` - start Express only
- `npm run build` - build all Node workspaces
- `npm run lint` - run lint checks
- `npm test` - run Node tests
- `npm run db:generate` - generate Prisma Client
- `npm run db:migrate` - run Prisma migrations
- `npm run db:seed` - seed synthetic demo records

## Project status

See `docs/ASSESSMENT-TRACEABILITY.md` for phase-by-phase coverage and `docs/IMPLEMENTATION-STATUS.md` for what this archive actually implements. Do not treat a planned or mocked integration as a production integration.
