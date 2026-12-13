# API

The Hono API serves Better Auth at `http://localhost:4000/api/auth/*`. Auth uses
the PostgreSQL connection and tables from `@scmps/database`.
Environment variables are parsed and validated in each package's `src/env.ts`;
the browser-only API URL is isolated in `@scmps/auth`'s client env module.

From the repository root, copy `.env.example` to `.env`, set a real
`BETTER_AUTH_SECRET`, and make sure the PostgreSQL server in `DATABASE_URL` is
running. Optionally set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to create a
`SYSTEM_ADMINISTRATOR` account when the API starts. Set both values together;
the password must contain at least 8 characters. `ADMIN_NAME` is optional.
The account is created only when the email is not already registered. If that
email belongs to a non-administrator account, API startup stops with an error
instead of changing its role or password.

Then generate and apply the database migration:

```sh
npm run db:generate -w @scmps/database
npm run db:migrate -w @scmps/database
npm run dev
```

The browser auth client is exported from `@scmps/auth/client` as `authClient`.

## API routes

All domain routes require a Better Auth session cookie. The API validates the
session and active account before handling a request; domain operations also
enforce their allowed roles. Requests with JSON bodies use
`Content-Type: application/json`.

| Method        | Path                                      | Access                                                                                               |
| ------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `GET`         | `/api/health`                             | Public                                                                                               |
| `GET`         | `/api/me`                                 | Authenticated user                                                                                   |
| `GET`, `POST` | `/api/vehicles`                           | Authenticated; members only see their own vehicles and may register up to two                        |
| `GET`         | `/api/vehicles/:vehicleId`                | Authenticated; members may view their own vehicles                                                   |
| `GET`         | `/api/zones`                              | Authenticated                                                                                        |
| `GET`         | `/api/zones/:zoneId/spaces`               | Authenticated                                                                                        |
| `PATCH`       | `/api/spaces/:spaceId/occupancy`          | Security officer, parking administrator, or system administrator                                     |
| `GET`         | `/api/permits`                            | Authenticated; member results are owner-scoped                                                       |
| `GET`, `POST` | `/api/permit-requests`                    | Members may view their own requests and submit new ones; university management may list all requests |
| `POST`        | `/api/permit-requests/:requestId/approve` | University management; requires an `expiryDate` ISO datetime                                         |
| `POST`        | `/api/permit-requests/:requestId/reject`  | University management                                                                                |
| `POST`        | `/api/visitor-permits`                    | Security officer                                                                                     |
| `GET`, `POST` | `/api/violations`                         | Authenticated to list; security officer to record                                                    |
| `POST`        | `/api/violations/:violationId/confirm`    | Parking administrator or system administrator                                                        |
| `POST`        | `/api/violations/:violationId/cancel`     | Parking administrator or system administrator                                                        |

`GET /api/permit-requests` returns each request with `requesterName` and
`plateNumber` alongside its request fields so university management can review
requests with useful context. Campus permit requests do not target a specific
zone. When approving one, university management supplies the permit's expiry
datetime; visitor permits remain zone-specific.

Vehicle registration accepts `plateNumber` and optional `make`, `model`, and
`color`. Permit requests accept `vehicleId`. Approving a permit request accepts
an `expiryDate` ISO datetime. Visitor permit creation accepts `name`,
`plateNumber`, and `zoneId`. Occupancy updates accept
`newStatus` (`AVAILABLE` or `OCCUPIED`) and `source` (`SENSOR` or `MANUAL`).
Violation recording accepts `vehicleId`, `zoneId`, `violationType`, and
`description`; rejection and cancellation endpoints accept
`rejectionReason` and `cancellationReason`, respectively.

Validation failures return `400`, unauthenticated requests return `401`, role
failures return `403`, missing records return `404`, and business conflicts
return `409`. Unexpected failures return a generic `500` response.
