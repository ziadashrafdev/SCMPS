# API

The Hono API serves Better Auth at `http://localhost:4000/api/auth/*`. Auth uses
the PostgreSQL connection and tables from `@scmps/database`.
Environment variables are parsed and validated in each package's `src/env.ts`;
the browser-only API URL is isolated in `@scmps/auth`'s client env module.

From the repository root, copy `.env.example` to `.env`, set a real
`BETTER_AUTH_SECRET`, and make sure the PostgreSQL server in `DATABASE_URL` is
running. Then generate and apply the database migration:

```sh
npm run db:generate -w @scmps/database
npm run db:migrate -w @scmps/database
npm run dev
```

The browser auth client is exported from `@scmps/auth/client` as `authClient`.
