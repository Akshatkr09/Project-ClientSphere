# ClientSphere Architecture

## Service responsibilities

- **Next.js (`apps/web`)**: user interface, navigation, forms, accessible presentation and client-side data fetching. It is not an authority for security or business rules.
- **Express (`apps/api`)**: system-facing business API, authentication, organization scoping, CRM validation, state transitions, and authoritative writes to PostgreSQL.
- **FastAPI (`services/intelligence`, Phase 2)**: bounded CSV normalization, lead-quality analysis and read-oriented sales analytics. It will not own CRM entities.
- **PostgreSQL**: sole system of record for organizations, users, CRM records, relationships, pipeline records and audit history.
- **Redis/BullMQ (Phase 2)**: asynchronous and delayed work; jobs must be idempotent and have controlled failure/recovery paths.

## Request flow

1. Browser calls the versioned Express API.
2. Middleware attaches request ID and validates access JWT.
3. Route validates body/query parameters with Zod.
4. Service query includes authenticated `organizationId` in all organization-owned lookups.
5. Prisma persists changes; related operations use a transaction when they must succeed or fail together.
6. Audit event records important changes.
7. API returns a consistent JSON envelope and request ID.

## Security boundaries

- Organization ID is taken from verified token claims, never trusted from arbitrary request body fields.
- Resource queries scope to the active organization.
- User references (owner, collaborator, contact/company links) are checked to belong to the same organization before being connected.
- Access JWTs are short-lived; refresh tokens are opaque, stored as SHA-256 hashes and revocable.
- The development seed credentials must not be used in a shared environment.

## Important Phase 1 boundary

This phase establishes role gates and organization boundaries, but it does not yet implement the full per-record ownership/team-sharing policy described by Assessment 04. That is a required hardening increment, not an implied completed feature.
