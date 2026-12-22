# SCMPS – Refined Design (SOLID)

Phase 3 – Design, Code Prototype Implementation and Testing
Smart Campus Parking Management System – Faculty of Computers and Artificial Intelligence, Cairo University

This document describes the refined design of the implemented prototype, how it follows the MVC pattern, and how each SOLID principle is applied in the code.

---

## 1. Architecture (MVC)

| MVC part | Where it lives | Responsibility |
| --- | --- | --- |
| **Model** | `packages/database` | Database schema (`schema.ts`), authorization rules (`authorization.ts`), transactional services (`services.ts`) and the **domain layer** (`src/domain`). |
| **View** | `apps/web` (Next.js / React) | Login, registration, dashboard pages, forms. Contains no business rules. |
| **Controller** | `apps/api/src/features/*/*.routes.ts` (Hono) | Receives HTTP requests, checks the session, validates input (zod `*.validations.ts`), calls a service, returns JSON. |

```mermaid
flowchart LR
    V["View<br/>Next.js dashboard"] -->|HTTP + session cookie| C["Controller<br/>Hono routes + zod validation"]
    C --> S["Services<br/>transactions, persistence"]
    D["Domain layer<br/>Permit, PermitRequest, FinePolicy"]
    S --> DB[("PostgreSQL<br/>Drizzle schema")]
    C --> A["authorization.ts<br/>requireRole"]
```

Each API feature (`users`, `vehicles`, `permits`, `violations`, `parking`) is a separate folder with the same four files: `routes`, `service`, `types`, `validations`.

---

## 2. Refined class design

The domain layer (`packages/database/src/domain`) holds the business rules as classes. It has no dependency on the database, so it can be unit-tested in isolation.

```mermaid
classDiagram
    class Permit {
        <<abstract>>
        #vehicleId: string
        #startDate: Date
        +id?: string
        +type: PermitKind*
        +expiryDate: Date*
        +isValid(now, zoneId) boolean*
        +getVehicleId() string
        +getStartDate() Date
        #isWithinPeriod(now) boolean
    }
    class CampusPermit {
        -approvedExpiry: Date
        +type: CAMPUS
        +expiryDate: Date
        +isValid(now) boolean
    }
    class VisitorPermit {
        -zoneId: string
        +type: VISITOR
        +expiryDate: Date
        +isValid(now, zoneId) boolean
    }
    class PermitRequest {
        -status: PermitRequestStatus
        -rejectionReason: string
        +id: string
        +vehicleId: string
        +fromRow(row)$ PermitRequest
        +getStatus() PermitRequestStatus
        +getRejectionReason() string
        +approve(expiryDate, now) CampusPermit
        +reject(reason) void
        -assertPending() void
    }
    class FinePolicy {
        <<interface>>
        +appliesTo(violationType) boolean
        +calculate(context) number
    }
    class FixedFinePolicy {
        -violationType: string
        -amount: number
    }
    class RepeatOffenderPolicy {
        -base: FinePolicy
        -threshold: number
        -multiplier: number
    }
    class FineCalculator {
        -policies: FinePolicy[]
        +calculate(violationType, context) number
    }
    class AuthenticatedUser {
        <<interface>>
        +id: string
        +role: UserRole
        +isActive: boolean
    }
    class DomainError {
        +status: 400|404|409
    }
    class AuthorizationError

    Permit <|-- CampusPermit
    Permit <|-- VisitorPermit
    FinePolicy <|.. FixedFinePolicy
    FinePolicy <|.. RepeatOffenderPolicy
    RepeatOffenderPolicy o-- FinePolicy : decorates
    FineCalculator o-- FinePolicy : uses
    PermitRequest ..> CampusPermit : creates on approve
    PermitRequest ..> DomainError : throws
    FineCalculator ..> DomainError : throws
    Error <|-- DomainError
    Error <|-- AuthorizationError
```

### Object-oriented principles

| Principle | Where it is applied |
| --- | --- |
| **Abstraction** | `Permit` is abstract: it declares `type`, `expiryDate` and `isValid()` without saying how they work. `FinePolicy` is an interface that hides how a fine is priced. |
| **Inheritance** | `CampusPermit` and `VisitorPermit` extend `Permit` and reuse `isWithinPeriod()`. `DomainError` and `AuthorizationError` extend `Error`. |
| **Polymorphism** | `isValid()` and `expiryDate` behave differently per permit type: a campus permit is valid campus-wide until the approved date; a visitor permit lasts exactly 24 hours and only in its own zone. Code can hold a `Permit[]` and call `isValid()` without checking the type. |
| **Encapsulation** | `PermitRequest` keeps `status` and `rejectionReason` private. After a request is created or rebuilt with `fromRow()`, they change only through `approve()` and `reject()`, which enforce the rules (must be pending, reason required, expiry in the future). |

---

## 3. SOLID principles

### S – Single Responsibility

Each class and module has one reason to change.

- `PermitRequest` – the lifecycle rules of a permit request.
- `CampusPermit` / `VisitorPermit` – the validity rules of one kind of permit.
- `FineCalculator` – choosing a policy and computing a fine.
- `authorization.ts` – role and account-status checks (`requireRole`).
- In the API, each feature folder separates routing (`routes`), input validation (`validations`), data access (`service`) and types (`types`).

### O – Open/Closed

A new pricing rule can be a new class implementing `FinePolicy`. `RepeatOffenderPolicy` already extends the behaviour of another policy without changing `FineCalculator` or `FixedFinePolicy`.

### L – Liskov Substitution

`CampusPermit` and `VisitorPermit` can be used wherever a `Permit` is expected. Both keep the base contract: `isValid(now, zoneId?)` returns a boolean, `expiryDate` returns a date, and neither strengthens the preconditions. The optional `zoneId` is ignored by `CampusPermit` and enforced by `VisitorPermit`, so callers can pass it safely for any permit. This is covered by the test "a Permit[] can be checked without knowing the concrete type".

### I – Interface Segregation

Interfaces are small and focused.

- `FinePolicy` exposes only `appliesTo()` and `calculate()`.
- `requireRole(user, roles)` depends on the minimal `AuthenticatedUser` shape (`id`, `role`, `isActive`, `banned?`), not on the full user record from the database.
- The `Permit` abstraction exposes only what consumers need; internal state (`vehicleId`, `startDate`) is protected and read through getters.

### D – Dependency Inversion

`requireRole(user, roles)` depends on the `AuthenticatedUser` interface rather than on the database user record. The API middleware builds that shape from the Better Auth session.

---

## 4. Core feature mapping

| Requirement area | Classes / modules |
| --- | --- |
| User accounts and roles | Better Auth (`packages/auth`), `authorization.ts` |
| Vehicle registration (max two vehicles, unique plate) | `registerVehicle` in `services.ts` |
| Permit request and approval | `submitPermitRequest`, `approvePermitRequest`, `rejectPermitRequest` in `services.ts`; domain model: `PermitRequest`, `CampusPermit` |
| Visitor permit (24 hours) | `registerVisitorAndIssuePermit` in `services.ts`; domain model: `VisitorPermit` |
| Space status and occupancy history | `updateParkingSpaceOccupancy` in `services.ts` |
| Violations and fines | `recordSecurityViolation`, `confirmViolation`; domain model: `FineCalculator`, `FinePolicy` |

---

## 5. Data management

Data is persisted in PostgreSQL through the Drizzle ORM. The schema is in `packages/database/src/schema.ts` and versioned migrations are in `packages/database/drizzle/`. Multi-step operations (approving a request, issuing a visitor permit, confirming a violation) run inside database transactions with row locks to keep the data consistent.

---

## 6. Testing and traceability

Automated tests run with Jest (`npm test` in `packages/database`). The suite has 19 tests: 7 service-level tests and 12 domain tests.

| Acceptance test | Behaviour verified | Test |
| --- | --- | --- |
| AT-08 | Approving a pending request produces a campus permit | `AT-08 approving a pending request produces a campus permit` |
| AT-09 | Rejection requires a reason and stores it | `AT-09 rejection needs a reason and stores it`, `AT-09 requires a reason before rejecting a permit request` |
| AT-10 | Permit is active until its expiry; a past expiry is refused | `AT-10 campus permit is active until its expiry date`, `AT-10 approval rejects a past expiry date`, `AT-10 accepts a future permit expiry and rejects a past expiry` |
| AT-15 | Visitor permit lasts 24 hours | `AT-15 visitor permit is active for exactly 24 hours`, `AT-15 visitor permits expire 24 hours after issue` |
| AT-19 | Expired or wrong-zone permit is not valid | `AT-19 expired or wrong-zone visitor permit is not valid` |
| AT-21 | A "No permit" violation costs 200 EGP | `AT-21 a No permit violation costs 200 EGP` |
| AT-25 | Protected functions are denied to unauthorized or inactive users | `AT-25 denies protected functions to unauthorized or inactive users` |

Additional domain tests cover polymorphism (`Permit[]`), the rule that a reviewed request cannot be reviewed again, and the fine strategy (unknown type, repeat offender).

---

## 7. Summary

| Principle | Evidence in the code |
| --- | --- |
| Encapsulation | Private state in `PermitRequest`, changed by `approve()` / `reject()` |
| Inheritance | `DomainError` / `AuthorizationError` → `Error`; `Permit` → `CampusPermit`, `VisitorPermit` |
| Polymorphism | Per-type `isValid()` and `expiryDate` |
| Abstraction | `AuthenticatedUser` (interface); `Permit`, `FinePolicy` |
| S | Feature folders in the API (routes, validations, service, types) |
| O | New fine policy without changing existing classes |
| L | Permit subclasses are interchangeable |
| I | Small `AuthenticatedUser` interface; `FinePolicy` |
| D | `requireRole` depends on `AuthenticatedUser` |
