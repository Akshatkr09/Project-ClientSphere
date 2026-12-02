# Local Development

## 1. Environment

Use Node.js 22+, npm 10+, Docker Desktop. Create a local `.env` from `.env.example` and replace the placeholder secrets. Keep `.env` out of Git.

## 2. Database

`docker compose up -d postgres`

Confirm readiness with `docker compose ps`. Prisma reads `DATABASE_URL` from the repository root environment; run all npm commands from the repository root.

## 3. Dependencies and database

`npm install`

`npm run db:generate`

`npm run db:migrate`

`npm run db:seed`

## 4. Start

`npm run dev`

The Next.js app is at http://localhost:3000 and API health endpoint at http://localhost:4000/health.

## 5. Login API

POST `http://localhost:4000/api/v1/auth/login`

```json
{
  "email": "admin@clientsphere.local",
  "password": "ChangeMe123!"
}
```

Use the returned `accessToken` as `Authorization: Bearer <token>` when calling protected APIs. The API returns data in a `data` envelope and errors in an `error` envelope.

## 6. API examples

- `GET /api/v1/dashboard/summary`
- `GET /api/v1/leads?page=1&limit=20`
- `POST /api/v1/leads`
- `PATCH /api/v1/leads/:id`
- `DELETE /api/v1/leads/:id` (manager/admin roles)
- `GET /api/v1/contacts`
- `POST /api/v1/contacts`
- `GET /api/v1/companies`
- `POST /api/v1/companies`
- `POST /api/v1/contacts/:contactId/companies/:companyId`
- `GET /api/v1/pipelines`
- `GET /api/v1/opportunities`
- `POST /api/v1/opportunities`
- `PATCH /api/v1/opportunities/:id/stage`
- `GET /api/v1/activities`
- `POST /api/v1/activities`

All production-facing APIs must continue to use organization-scoped queries and server-side validation.
