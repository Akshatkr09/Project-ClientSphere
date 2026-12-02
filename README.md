# ClientSphere — Enterprise CRM & Sales Automation Platform

<p align="center">
  **A full-stack CRM platform for managing customer relationships, sales pipelines, lead intelligence, and automated business workflows.**
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-5.x-blue?logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Next.js-15-black?logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/Node.js-22-green?logo=node.js" alt="Node.js" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker" alt="Docker" />
  <img src="https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi" alt="FastAPI" />
</p>

---

## Overview

**ClientSphere** is an enterprise-oriented Customer Relationship Management (CRM) and sales automation application designed to help teams manage their customer lifecycle from lead acquisition to opportunity tracking and business intelligence.

The platform combines a modern web interface, a structured REST API, a relational database, asynchronous background processing, and a Python-based intelligence service.

Instead of treating CRM records as isolated entities, ClientSphere supports real-world business relationships such as contacts associated with multiple companies and multiple sales representatives collaborating on the same opportunity.

The project focuses on modular architecture, organization-level data isolation, authentication, role-based access, data integrity, automation, and maintainable application design.

## Key Features

### 1. Authentication & Access Control

- JWT-based authentication and session management.
- Login, logout, token refresh, and authenticated session handling.
- Organization-scoped application data.
- Role-based access foundations for administrative and sales users.
- Protected API endpoints and authenticated frontend requests.

### 2. CRM & Customer Management

Manage core CRM entities through a centralized workspace.

- **Leads:** Create, view, update, and delete leads.
- **Contacts:** Maintain customer contact information.
- **Companies:** Manage organizations and company details.
- **Activities:** Track customer interactions and follow-ups.
- **Contact–Company Relationships:** Support many-to-many relationships, allowing contacts to be associated with multiple companies.

### 3. Sales Pipeline & Opportunity Management

- Visual Kanban-style sales pipeline.
- Track opportunities across pipeline stages.
- Update opportunity stages.
- Maintain opportunity values, status, and expected closing information.
- Support multiple collaborating sales representatives through opportunity membership.

### 4. Task Management

- Create and manage business tasks.
- Assign tasks to team members.
- Track task status and due dates.
- Support task updates and deletion through the API.

### 5. Lead Import & Processing

- CSV-based lead import.
- Structured data validation.
- Duplicate detection and lead-processing workflows.
- Lead scoring and prioritization capabilities.

### 6. Business Intelligence & Reporting

The Python intelligence service provides analytical functionality for CRM data.

- Sales pipeline forecasting.
- Weighted pipeline calculations.
- Opportunity and revenue insights.
- Lead prioritization.
- Analytical endpoints consumed by the Express API.

### 7. Workflow Automation

- Redis-backed background job processing.
- BullMQ-based asynchronous task execution.
- Workflow automation infrastructure.
- Automation execution history and status tracking.
- Separation of request handling from background processing.

### 8. API & Operational Infrastructure

- RESTful API architecture.
- Prisma ORM for database access.
- PostgreSQL for persistent storage.
- Redis for caching and job processing infrastructure.
- Docker Compose-based local services.
- API documentation and Postman collection.
- Automated build and validation workflows.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 15, React, TypeScript, Tailwind CSS |
| Backend API | Node.js, Express.js, TypeScript |
| Database | PostgreSQL 16 |
| ORM | Prisma |
| Authentication | JWT, secure session handling |
| Intelligence Service | Python, FastAPI |
| Background Processing | Redis, BullMQ |
| Validation | Zod |
| Testing | Vitest |
| Containerization | Docker, Docker Compose |
| API Documentation | OpenAPI, Postman |
| Version Control | Git, GitHub |

---

## System Architecture

ClientSphere follows a modular architecture in which the frontend, API, intelligence service, database, and background-processing infrastructure operate as separate components.

```text
                 ┌──────────────────────┐
                 │      User / Team     │
                 └──────────┬───────────┘
                            │
                            ▼
                 ┌──────────────────────┐
                 │    Next.js Web App   │
                 │    React + TypeScript│
                 └──────────┬───────────┘
                            │
                            ▼
                 ┌──────────────────────┐
                 │     Express API      │
                 │   REST + JWT + RBAC  │
                 └──────┬───────┬───────┘
                        │       │
              ┌─────────┘       └────────────┐
              ▼                              ▼
    ┌──────────────────┐          ┌──────────────────┐
    │   PostgreSQL     │          │ FastAPI Service  │
    │   Prisma ORM     │          │  Intelligence    │
    └──────────────────┘          └──────────────────┘
              │
              ▼
    ┌──────────────────┐
    │      Redis       │
    │   BullMQ Jobs    │
    └─────────┬────────┘
              │
              ▼
    ┌──────────────────┐
    │ Background       │
    │ Workers          │
    └──────────────────┘
```

### Component Responsibilities

| Component | Responsibility |
|---|---|
| Next.js | User interface, navigation, CRM workspaces, and dashboard |
| Express API | Authentication, business logic, validation, and REST endpoints |
| PostgreSQL | Persistent CRM and application data |
| Prisma | Database models, migrations, and typed database access |
| FastAPI | Analytical and intelligence operations |
| Redis | Background-processing infrastructure |
| BullMQ Workers | Asynchronous workflow execution |

---

## Project Structure

```text
ClientSphere/
│
├── apps/
│   ├── web/
│   │   └── src/
│   │       ├── app/
│   │       ├── components/
│   │       └── ...
│   │
│   └── api/
│       ├── prisma/
│       │   ├── schema.prisma
│       │   ├── migrations/
│       │   └── seed.ts
│       │
│       └── src/
│           ├── config/
│           ├── middleware/
│           ├── modules/
│           │   ├── auth/
│           │   ├── crm/
│           │   ├── tasks/
│           │   └── users/
│           ├── automation/
│           ├── workers/
│           └── ...
│
├── services/
│   └── intelligence/
│       ├── app/
│       └── ...
│
├── docs/
│   ├── architecture/
│   ├── api/
│   └── operational documentation
│
├── infra/
│
├── docker-compose.yml
├── docker-compose.services.yml
├── package.json
├── package-lock.json
├── .env.example
└── README.md
```

---

## Database Design

PostgreSQL is used as the primary relational database, with Prisma providing schema management and type-safe database access.

The core data model includes:

| Entity | Purpose |
|---|---|
| Organization | Tenant and organization-level data separation |
| User | Application users and team members |
| Lead | Potential customers and prospects |
| Contact | Individual customer records |
| Company | Business and organization records |
| ContactCompany | Many-to-many contact and company relationship |
| Pipeline | Sales pipeline configuration |
| PipelineStage | Individual sales stages |
| Opportunity | Sales deals and revenue opportunities |
| OpportunityMember | Multiple representatives collaborating on opportunities |
| Activity | Calls, meetings, emails, notes, and other interactions |
| Task | Assigned work and follow-up items |
| AuditLog | Record of important application events |

### Important Data Relationships

Two important domain requirements are reflected in the database design:

1. **Multiple companies per contact:** A contact can be associated with more than one company through the `ContactCompany` junction model.
2. **Multiple representatives per opportunity:** An opportunity can have multiple collaborating users through `OpportunityMember`.

These relationships avoid restrictive one-to-one assumptions and better represent real-world CRM workflows.

---

## Getting Started

Follow the steps below to run ClientSphere locally.

### Prerequisites

Make sure the following tools are installed:

- Node.js 22 or compatible Node.js release.
- npm 10 or later.
- Docker Desktop.
- Docker Compose.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/Akshatkr09/Project-ClientSphere.git

cd Project-ClientSphere
```

### 2. Configure Environment Variables

Create your local environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Update the environment variables with your local configuration.

Important variables include:

```env
NODE_ENV=development

PORT=4000
WEB_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3000/api/crm

DATABASE_URL=postgresql://USER:PASSWORD@localhost:5436/clientsphere?schema=public

JWT_ACCESS_SECRET=replace_with_a_secure_secret
JWT_REFRESH_SECRET=replace_with_another_secure_secret

ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_TTL_DAYS=7

BCRYPT_ROUNDS=12

API_URL=http://localhost:4000/api/v1
INTELLIGENCE_URL=http://127.0.0.1:8002
```

**Important:** These are configuration examples. Use the actual credentials, database name, and settings expected by your local Docker configuration. Never commit your `.env` file or production secrets.

### 3. Install Dependencies

```bash
npm install
```

### 4. Start Infrastructure Services

Start the PostgreSQL, Redis, and intelligence services:

```bash
docker compose -f docker-compose.yml -f docker-compose.services.yml up -d postgres redis intelligence
```

Check running containers:

```bash
docker compose -f docker-compose.yml -f docker-compose.services.yml ps
```

### 5. Generate Prisma Client

```bash
npm run db:generate
```

### 6. Apply Database Migrations

```bash
npm run db:migrate
```

### 7. Seed Development Data

```bash
npm run db:seed
```

The seed process creates development records and demo accounts where configured.

### 8. Start the Application

```bash
npm run dev
```

The application should now be accessible at:

| Service | URL |
|---|---|
| Web Application | http://localhost:3000 |
| Express API | http://localhost:4000 |
| API Health Check | http://localhost:4000/health |
| FastAPI Intelligence | http://localhost:8002 |
| Intelligence Health Check | http://localhost:8002/health |

---

## Demo Accounts

The development seed includes the following demo accounts:

| Role | Email | Password |
|---|---|---|
| Organization Admin | `admin@clientsphere.local` | `ChangeMe123!` |
| Sales Representative | `sales@clientsphere.local` | `ChangeMe123!` |

These credentials are intended exclusively for local development and demonstration.

Change or remove default credentials before deploying the application to a shared or production environment.

---

## Available Scripts

Run the following commands from the project root.

| Command | Description |
|---|---|
| `npm run dev` | Start the frontend and backend development servers |
| `npm run dev:web` | Start the Next.js frontend |
| `npm run dev:api` | Start the Express API |
| `npm run build` | Build the API and frontend workspaces |
| `npm run lint` | Run TypeScript validation checks |
| `npm test` | Run the API test suite |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:migrate` | Apply database migrations |
| `npm run db:seed` | Populate development seed data |

---

## API Overview

The backend exposes versioned REST endpoints under:

```text
/api/v1
```

Major API modules include:

| Module | Responsibility |
|---|---|
| `/auth` | Login, logout, refresh, and session management |
| `/leads` | Lead management |
| `/contacts` | Contact management |
| `/companies` | Company management |
| `/opportunities` | Sales opportunity management |
| `/activities` | Customer activity management |
| `/tasks` | Task management |
| `/intelligence` | Forecasting and lead intelligence |
| `/imports` | CSV import and processing |
| `/automation` | Workflow automation |
| `/users` | User and team management |

The API uses JSON request and response payloads, validation, authentication middleware, and organization-scoped data access.

For detailed endpoint specifications, refer to the API documentation and Postman collection included in the repository.

---

## Testing & Validation

ClientSphere includes automated checks to validate the application.

### Run TypeScript Checks

```bash
npm run lint
```

### Run Automated Tests

```bash
npm test
```

### Build for Production

```bash
npm run build
```

The current API test suite includes health-check and protected-route tests.

The project has also been validated through a successful production build of both the Express API and Next.js application.

**Note:** The existing automated test suite is not a complete end-to-end coverage of every CRM workflow. Additional integration and browser-level tests can extend coverage further.

---

## Docker & Infrastructure

Docker Compose is used to manage local infrastructure services.

| Service | Technology | Purpose |
|---|---|---|
| Database | PostgreSQL 16 | Persistent application storage |
| Cache / Queue Infrastructure | Redis 7 | Background job processing |
| Intelligence | FastAPI | Analytical processing |

The Node.js API and frontend can be started through the npm development scripts, while infrastructure services are managed independently through Docker Compose.

This separation makes local development and service-level troubleshooting easier.

---

## Security Considerations

Security is an important part of the application design.

Implemented security-related foundations include:

- JWT-based authentication and session handling.
- Password hashing using bcrypt.
- Organization-scoped data access.
- Role-based authorization foundations.
- Request validation using Zod.
- Protected API routes.
- Security headers through Helmet.
- Rate limiting on authentication routes.
- Controlled frontend-to-backend API communication.

Production deployment should additionally use secure environment secrets, HTTPS, restricted database access, appropriate CORS configuration, and production-grade monitoring.

---

## Future Improvements

Potential areas for further development include:

- Expanded integration and end-to-end test coverage.
- More advanced CRM analytics and forecasting.
- Additional third-party CRM and communication integrations.
- Enhanced notification and reminder workflows.
- More detailed audit and monitoring dashboards.
- Production deployment hardening and automated backup verification.

---

## Project Information

**Project:** ClientSphere  
**Category:** Full-Stack Enterprise CRM & Workflow Automation  
**Architecture:** Monorepo with modular services  
**Repository:** [Project-ClientSphere](https://github.com/Akshatkr09/Project-ClientSphere)

Built as a technical implementation project focused on full-stack engineering, backend architecture, relational data modeling, asynchronous processing, and practical business workflows.

---

<p align="center">
  **ClientSphere — Connecting Customer Relationships with Intelligent Workflows.**
</p>
