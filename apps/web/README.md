# Web

The Next.js app uses Better Auth and PostgreSQL through the shared `@scmps/auth`
and `@scmps/database` packages.

## Getting Started

From the repository root, create the local environment file and configure
`DATABASE_URL` with your PostgreSQL connection string and
`BETTER_AUTH_SECRET` with a random secret of at least 32 characters. Keep the
PostgreSQL server running. In PowerShell:

```powershell
Copy-Item .env.example .env
```

Then generate and apply the database migration, and start the development
servers:

```bash
npm run db:generate -w @scmps/database
npm run db:migrate -w @scmps/database
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the web app.

## Dashboard

After signing in, `/dashboard` loads the signed-in user's profile and parking
data from the API configured by `NEXT_PUBLIC_API_URL`. Keep
`BETTER_AUTH_TRUSTED_ORIGINS` set to the web app's origin so authenticated
browser requests can reach the API.

Dashboard sections have separate routes: `/dashboard/parking-spaces`,
`/dashboard/vehicles`, `/dashboard/permits`,
`/dashboard/permit-requests`, `/dashboard/violations`, and
`/dashboard/actions`. The sidebar navigates between these pages; each route
shows only its matching section.

Dashboard actions are shown according to the user's role: campus members can
register vehicles and request permits; security officers can issue visitor
permits and record violations; university management can review permit
requests; parking and system administrators can review violations. Security
officers and parking/system administrators can also update space occupancy.
The API enforces the same permissions for every operation.

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
