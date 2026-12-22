# SCMPS

**SCMPS (Smart Campus Management and Parking System)** is a university parking
management platform. It provides a web dashboard for managing parking zones,
spaces, gates, permits, violations, and users, backed by a Hono REST API and a
PostgreSQL database.

## Contents

- [System components](#system-components)
- [Requirements](#requirements)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Accounts and roles](#accounts-and-roles)
- [Using the dashboard](#using-the-dashboard)
- [REST API](#rest-api)
- [Database and migrations](#database-and-migrations)
- [Build and tests](#build-and-tests)
- [Operational notes](#operational-notes)

## System components

This repository is an npm workspaces monorepo managed by Turborepo:

| Path | Responsibility |
| --- | --- |
| `apps/web` | Next.js frontend, authentication screens, and dashboard |
| `apps/api` | Hono REST API, authentication checks, and authorization |
| `packages/auth` | Shared Better Auth configuration for the web app and API |
| `packages/database` | PostgreSQL, Drizzle ORM schema, services, and migrations |

The frontend uses Next.js and React. It supports Light, Dark, and System
appearance modes and uses Sonner toast notifications for operation results.

## Requirements

- A Node.js version compatible with the dependencies in this repository.
- npm. The package manager declared by the root `package.json` is
  `npm@12.2.2`.
- A running PostgreSQL server reachable by the application.

## Getting started

From the repository root, create a local environment file:

```powershell
Copy-Item .env.example .env
```

Edit `.env` to set the PostgreSQL connection URL and a strong random
`BETTER_AUTH_SECRET` of at least 32 characters. Then install dependencies,
apply the database migrations, and start the development apps:

```sh
npm install
npm run db:migrate -w @scmps/database
npm run dev
```

Local URLs:

- Web app: <http://localhost:3000>
- API: <http://localhost:4000>
- API health check: <http://localhost:4000/api/health>

`npm run dev` starts the development tasks registered with Turborepo. To run a
workspace by itself:

```sh
npm run dev -w @scmps/api
npm run dev -w @scmps/web
```

When changing the Drizzle schema, generate and apply a migration:

```sh
npm run db:generate -w @scmps/database
npm run db:migrate -w @scmps/database
```

## Environment variables

Server-side settings are read from `.env` in the repository root.

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection URL, for example `postgres://user:password@localhost:5432/scmps` |
| `BETTER_AUTH_SECRET` | Yes | Better Auth session secret; at least 32 characters |
| `BETTER_AUTH_URL` | Recommended | Base URL for the auth API; locally `http://localhost:4000` |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Recommended | Comma-separated trusted web origins; locally `http://localhost:3000` |
| `NEXT_PUBLIC_API_URL` | Required by web | API base URL accessible to the browser; locally `http://localhost:4000` |
| `PORT` | No | API port; defaults to `4000` |
| `ADMIN_EMAIL` | No | Email for the bootstrap System Administrator account |
| `ADMIN_PASSWORD` | No | Password for the bootstrap account; at least 8 characters. Must be set with `ADMIN_EMAIL` |
| `ADMIN_NAME` | No | Bootstrap account name; defaults to `System Administrator` |

Use `.env.example` as a starting point. Never commit real secrets. If both
`ADMIN_EMAIL` and `ADMIN_PASSWORD` are set, the API creates the account only
when the email is not already registered. If the email belongs to an account
with a role other than `SYSTEM_ADMINISTRATOR`, startup fails rather than
silently changing the account's role or password.

## Accounts and roles

Public registration creates a `CAMPUS_MEMBER` account and optionally accepts a
unique university ID. Other roles are assigned
by a `SYSTEM_ADMINISTRATOR` through User Management. Hiding an action in the
frontend is not an authorization boundary: the API also checks the session,
account status, and role on the server.

| Role | Main capabilities |
| --- | --- |
| `CAMPUS_MEMBER` | Manage their own vehicles (up to two), request permits, and view their own requests, permits, and vehicle violations |
| `SECURITY_OFFICER` | Issue visitor permits, record violations, update space occupancy, and open or close gates |
| `PARKING_ADMINISTRATOR` | Manage zones, spaces, and gates; update occupancy and gate status; review violations |
| `UNIVERSITY_MANAGEMENT` | View permit requests and approve or reject them |
| `SYSTEM_ADMINISTRATOR` | Manage users and roles, delete user accounts, manage parking facilities, and review violations |

Inactive or banned accounts cannot use protected API routes. Requests without
a valid session receive `401 Unauthorized`; authorization failures receive
`403 Forbidden`.

## Using the dashboard

Sign in at `/login`, or create a Campus Member account at `/register`. The
dashboard at `/dashboard` shows an overview of parking zones and occupancy,
gate status, vehicles, permits, and pending work.

| Route | Purpose |
| --- | --- |
| `/dashboard` | Overview of zones, occupancy, gates, vehicles, and permits |
| `/dashboard/parking-spaces` | Grid view of spaces. Security Officers and administrators can update occupancy; administrators can create or delete zones and add spaces |
| `/dashboard/gates` | View gate status. Security Officers and administrators can open or close gates; administrators can create or delete gates |
| `/dashboard/vehicles` | Browse vehicles; Campus Members see only their own vehicles |
| `/dashboard/permits` | View permits and their status |
| `/dashboard/permit-requests` | Campus Members track their own requests; University Management reviews all requests |
| `/dashboard/violations` | Browse violations; Campus Members see violations related to their vehicles |
| `/dashboard/actions` | Role-specific actions such as vehicle registration, permit requests, visitor permits, or violation recording |
| `/dashboard/users` | Assign roles, enable or disable accounts, and delete accounts; System Administrator only |

### Managing zones and spaces

Parking Administrators and System Administrators can use the Parking Spaces
page to:

1. Create a zone with a name, description, and capacity.
2. Automatically create the initial numbered spaces (`01` through the selected
   capacity), all initially `AVAILABLE`.
3. Add an individual extra space to a zone.
4. Delete a zone. Database relations may prevent deletion when the zone is
   referenced by records that must be retained.

Changing a zone's `capacity` later only updates the capacity value; it does
not automatically add or remove spaces. Security Officers can update whether a
space is `AVAILABLE` or `OCCUPIED`, but cannot create or delete zones or
spaces.

### Managing gates

Parking Administrators and System Administrators can create gates with a name,
location, and zone, and delete gates. Security Officers can also open and close
gates, but cannot create or delete them.

Gate state (`OPEN` or `CLOSED`) is stored in the database. The application does
not currently integrate with physical gate hardware. The database includes
access-log tables for entry, exit, and verification events, but no API routes
currently record those events or control a physical barrier.

### Managing users

System Administrators can change a user's role, enable or disable an account,
and permanently delete an account from the Users page. The current signed-in
administrator cannot change or delete their own account, and the last active
System Administrator cannot be disabled, demoted, or deleted.

Deleting an account removes its authentication credentials and sessions.
Parking records are retained for audit/history; references to the deleted
account are cleared, and any vehicles registered to that account are retained
without an owner. Historical permit requests remain visible to University
Management with the requester shown as `Deleted user`.

## REST API

The local API base URL is `http://localhost:4000`. All domain routes listed
below are prefixed with `/api` and require a valid Better Auth session cookie,
except for the health check and authentication endpoints. Browser requests
include credentials. Requests with JSON bodies should include:

```http
Content-Type: application/json
```

### Authentication

Better Auth serves authentication endpoints under `/api/auth/*`. The web app
uses these endpoints for registration, sign-in, sign-out, and session
management. These are Better Auth routes, not custom Hono domain routes.
Registration includes an optional `universityId`; when provided, it must be
unique. New accounts default to `CAMPUS_MEMBER`.

### Routes

**Authenticated** means the caller must have a valid session and an active
account. Where noted, results are scoped to the signed-in user's data.

| Method | Path | Access and behavior |
| --- | --- | --- |
| `GET` | `/api/health` | Public; returns `{ "status": "ok" }` |
| `GET` | `/api/me` | Authenticated; current account profile |
| `GET` | `/api/users` | System Administrator; list users |
| `PATCH` | `/api/users/:userId` | System Administrator; update role or `isActive` |
| `DELETE` | `/api/users/:userId` | System Administrator; permanently delete a user, except self or the last active administrator |
| `GET` | `/api/vehicles` | Authenticated; Campus Members see their own vehicles, other roles see the list |
| `GET` | `/api/vehicles/:vehicleId` | Authenticated; Campus Members cannot read a vehicle they do not own |
| `POST` | `/api/vehicles` | Campus Member; register a vehicle, up to two per account |
| `GET` | `/api/zones` | Authenticated; list zones |
| `POST` | `/api/zones` | Parking Administrator or System Administrator; create a zone and its initial spaces |
| `PATCH` | `/api/zones/:zoneId` | Parking Administrator or System Administrator; update a zone's name, description, or capacity |
| `DELETE` | `/api/zones/:zoneId` | Parking Administrator or System Administrator; delete a zone |
| `GET` | `/api/zones/:zoneId/spaces` | Authenticated; list spaces in a zone |
| `POST` | `/api/zones/:zoneId/spaces` | Parking Administrator or System Administrator; add a space |
| `PATCH` | `/api/spaces/:spaceId/occupancy` | Security Officer, Parking Administrator, or System Administrator; update occupancy |
| `GET` | `/api/gates` | Authenticated; list gates |
| `POST` | `/api/gates` | Parking Administrator or System Administrator; create a gate |
| `PATCH` | `/api/gates/:gateId` | Parking Administrator or System Administrator; update gate details |
| `PATCH` | `/api/gates/:gateId/status` | Security Officer, Parking Administrator, or System Administrator; open or close a gate |
| `DELETE` | `/api/gates/:gateId` | Parking Administrator or System Administrator; delete a gate |
| `GET` | `/api/permits` | Authenticated; Campus Members see permits for their vehicles |
| `GET` | `/api/permit-requests` | Campus Member for their requests; University Management for all requests |
| `POST` | `/api/permit-requests` | Campus Member; submit a permit request for their vehicle |
| `POST` | `/api/permit-requests/:requestId/approve` | University Management; approve with an expiry date |
| `POST` | `/api/permit-requests/:requestId/reject` | University Management; reject with a reason |
| `POST` | `/api/visitor-permits` | Security Officer; issue a visitor permit |
| `GET` | `/api/violations` | Authenticated; Campus Members see violations for their vehicles |
| `POST` | `/api/violations` | Security Officer; record a violation |
| `POST` | `/api/violations/:violationId/confirm` | Parking Administrator or System Administrator; confirm and create a fine |
| `POST` | `/api/violations/:violationId/cancel` | Parking Administrator or System Administrator; cancel with a reason |

### Request examples

Create a zone. The selected capacity also creates the same number of initial
parking spaces:

```json
{
  "name": "North Garage",
  "description": "North parking facility",
  "capacity": 40
}
```

Update a zone by sending one or more of `name`, `description`, or `capacity`.
Send `"description": null` to clear the description.

Add a parking space:

```json
{
  "spaceNumber": "A-41"
}
```

Update space occupancy:

```json
{
  "newStatus": "OCCUPIED",
  "source": "MANUAL"
}
```

`newStatus` must be `AVAILABLE` or `OCCUPIED`; `source` must be `MANUAL` or
`SENSOR`.

Create a gate:

```json
{
  "name": "North Entry",
  "location": "North campus entrance",
  "zoneId": "00000000-0000-4000-8000-000000000000"
}
```

`PATCH /api/gates/:gateId` accepts any of `name`, `location`, `zoneId`, or
`isActive`. To change the gate state, use
`PATCH /api/gates/:gateId/status`:

```json
{
  "status": "OPEN"
}
```

`status` must be `OPEN` or `CLOSED`.

Register a vehicle:

```json
{
  "plateNumber": "ABC-123",
  "make": "Toyota",
  "model": "Corolla",
  "color": "White"
}
```

`make`, `model`, and `color` are optional. Submit a permit request:

```json
{
  "vehicleId": "00000000-0000-4000-8000-000000000000"
}
```

Approve a permit request:

```json
{
  "expiryDate": "2027-12-31T23:59:59.000Z"
}
```

Reject a permit request:

```json
{
  "rejectionReason": "Reason for rejection"
}
```

Issue a visitor permit:

```json
{
  "name": "Visitor Name",
  "plateNumber": "XYZ-789",
  "zoneId": "00000000-0000-4000-8000-000000000000"
}
```

Visitor permits are valid for 24 hours. Campus permits apply campus-wide and
receive their expiry date when University Management approves the request.

Record a violation:

```json
{
  "vehicleId": "00000000-0000-4000-8000-000000000000",
  "zoneId": "00000000-0000-4000-8000-000000000000",
  "violationType": "Unauthorized parking",
  "description": "Violation details"
}
```

Cancel a violation:

```json
{
  "cancellationReason": "Reason for cancellation"
}
```

Delete a user:

```http
DELETE /api/users/user-id
```

The endpoint returns `{ "success": true }` on success. It returns `403` if the
administrator attempts to delete their own account and `409` if the target is
the last active System Administrator.

### Responses and errors

Successful create operations generally return `201 Created`; successful reads
and updates return `200 OK`. Responses use resource wrappers such as
`{ "zone": ... }` and `{ "spaces": [...] }`. Some operations return multiple
resources, such as permit approval returning both the request and permit.

| HTTP status | Meaning |
| --- | --- |
| `400` | Invalid JSON or input, or a data constraint violation |
| `401` | No valid authentication session |
| `403` | The caller is not authorized, or the account is inactive/banned |
| `404` | The requested record was not found |
| `409` | A conflict, such as a duplicate record or business rule violation |
| `500` | Unexpected server error; the API returns a generic message |

Error responses generally use `{ "error": "..." }`.

## Database and migrations

The Drizzle schema is defined in `packages/database/src/schema.ts`, with
migrations in `packages/database/drizzle/`. Main data groups include:

- User accounts, sessions, and authentication credentials.
- Vehicles, zones, parking spaces, and gates.
- Occupancy change history and access logs.
- Permit requests, parking permits, and visitors.
- Violations, fine policies, and fines.

Database commands:

```sh
npm run db:generate -w @scmps/database
npm run db:migrate -w @scmps/database
npm run db:studio -w @scmps/database
npm run db:reset
```

`db:generate` creates migration files from schema changes, `db:migrate` applies
pending migrations, and `db:studio` opens Drizzle Studio. `db:reset` deletes
all application data except existing user and account records.

## Build and tests

```sh
npm run build
npm run build -w @scmps/api
npm run build -w @scmps/web
npm run build -w @scmps/database
npm test -w @scmps/database
```

The root `npm test` command is not configured as a test suite. Run the
database workspace tests directly as shown above.

## Operational notes

- API CORS uses `BETTER_AUTH_TRUSTED_ORIGINS`, enables credentials, and allows
  `GET`, `POST`, `PATCH`, `DELETE`, and `OPTIONS`. Add the deployed frontend
  origin before production use.
- Set `NEXT_PUBLIC_API_URL` to an API address reachable by the browser, not an
  internal-only address unavailable to clients.
- Domain API routes require a session. Do not expose them as public sensor
  endpoints. Occupancy updates accept `source: "SENSOR"`, but device
  authentication and sensor integration are not currently implemented.
- Gate open/close state is saved in PostgreSQL; no command is sent to physical
  gate hardware.
