# SCMPS Manual Acceptance Tests

Three end-to-end tests run by hand through the web interface. Rules that can be checked without a browser (plate normalization, expiry-date validation, 24-hour visitor permit, rejection reason, role checks) are covered by the Jest Tests in `packages/database/src/*.test.mjs`.

## How to run the tests

1. **Prepare the environment.** Start the system with `npm run dev` (web `http://localhost:3000`, API `http://localhost:4000`) on a migrated PostgreSQL database. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` to get the System Administrator account.
2. **Create the test accounts.** Register them at `/register`, then the System Administrator assigns roles in **Users**:

   | Account | Role |
   |---|---|
   | ziadashraf, student2 | Campus Member (default) |
   | ahmedmohsen | Security Officer |
   | alitamer | Parking Administrator |

3. **Create one zone** before AT-20: log in as `parkadmin`, open **Parking spaces**, create "Zone A" with capacity 20.
4. **Run the tests in order** (AT-01, AT-04, AT-20). Follow the inputs of each case exactly; a case with inputs A, B, C is executed as separate steps.
5. **Capture one screenshot per input** at the moment the expected result is visible. Toasts disappear after a few seconds, so also capture the page that shows the final state (list, status badge, error message). Save each file in `docs/screenshots/` using the name given in the Evidence column (for example `AT-01-A.png`).
6. **Record the result.** Write Pass or Fail in the Result column. If a step fails, write the actual behaviour next to it. Fill in the tester name and date below.




## Test cases

| ID | FR | Objective | Preconditions and inputs | Expected result | Evidence (screenshots) | Result |
|---|---|---|---|---|---|---|
| AT-01 | FR1 | Register an account and log in | Logged out.<br>**A:** open `/register`, enter a name, an unused email, a password of 8+ characters and the same password in the confirmation field (leave the optional University ID empty).<br>**B:** register again with the same email.<br>**C:** log out, open `/login`, enter the correct email and password.<br>**D:** log in with the correct email and a wrong password. | **A:** the account is created as Campus Member and the user lands on `/dashboard`.<br>**B:** the email field shows "An account with this email already exists."; no new account.<br>**C:** redirected to `/dashboard`; the sidebar shows the user's name and role badge.<br>**D:** the form shows "The email or password you entered is incorrect."; no session. | AT-01-A.png<br>AT-01-B.png<br>AT-01-C.png<br>AT-01-D.png | Pass |
| AT-04 | FR2 | Register vehicles, enforce the two-vehicle limit and unique plate | Logged in as `student1` with 0 vehicles, **Quick actions**.<br>**A:** register plate `ABC-123` with make, model and color.<br>**B:** register a second vehicle with plate `XYZ 789`, then reopen **Quick actions**.<br>**C:** log in as `student2` and register plate `abc123`. | **A:** toast "Vehicle registered."; the vehicle appears in **Vehicles** with plate `ABC123`.<br>**B:** both vehicles are listed and the form is replaced by "Your account already has the maximum of two vehicles."<br>**C:** rejected with an error toast; `student2` has no vehicle. | AT-04-A.png<br>AT-04-B.png<br>AT-04-C.png | Pass |
| AT-20 | FR11, FR12 | Record a violation; confirm it (fine) or cancel it | **A:** as `officer1`, **Quick actions**, "Record a violation": vehicle `ABC123`, zone "Zone A", type `No Permit`, a description. Repeat with type `Wrong Zone`.<br>**B:** as `parkadmin1`, **Violations**, Confirm the `No Permit` violation.<br>**C:** on the `Wrong Zone` violation, check that Cancel is disabled while the reason is empty, enter "Valid permit shown" and Cancel. | **A:** toast "Violation recorded for review."; both violations appear in **Violations** with status Pending and the Violations sidebar badge shows 2.<br>**B:** status Confirmed and a fine of 200 EGP is created.<br>**C:** status Cancelled with the reason shown; no fine is created. | AT-20-A.png<br>AT-20-B.png<br>AT-20-C.png | Pass |

## Evidence

### AT-01 Register an account and log in

A. Account created and dashboard shown.

![AT-01-A](screenshots/AT-01-A.png)

B. Duplicate email rejected.

![AT-01-B](screenshots/AT-01-B.png)

C. Login with valid credentials.

![AT-01-C](screenshots/AT-01-C.png)

D. Login with a wrong password rejected.

![AT-01-D](screenshots/AT-01-D.png)

### AT-04 Vehicles, limit and unique plate

A. Vehicle registered and listed.

![AT-04-A](screenshots/AT-04-A.png)

B. Two-vehicle limit message.

![AT-04-B](screenshots/AT-04-B.png)

C. Duplicate plate rejected.

![AT-04-C](screenshots/AT-04-C.png)

### AT-20 Record, confirm and cancel violations

A. Two violations recorded with status Pending.

![AT-20-A](screenshots/AT-20-A.png)

B. Violation confirmed and fine created.

![AT-20-B](screenshots/AT-20-B.png)

C. Violation cancelled with a reason.

![AT-20-C](screenshots/AT-20-C.png)

## Requirement coverage

| FR | Covered by |
|---|---|
| FR1 account and login | AT-01 |
| FR2 vehicles | AT-04 (plate rule also in Jest) |
| FR11 record violation | AT-20 |
| FR12 confirm or cancel violation and fine | AT-20 |
