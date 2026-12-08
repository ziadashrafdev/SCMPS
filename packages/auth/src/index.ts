import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import { db, schema } from "@scmps/database";
import { env } from "./env.js";

export const auth = betterAuth({
  secret: env.authSecret,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
  },
  ...(env.authUrl ? { baseURL: env.authUrl } : {}),
  ...(env.trustedOrigins?.length ? { trustedOrigins: env.trustedOrigins } : {}),
});

export type Auth = typeof auth;
