import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { admin } from 'better-auth/plugins';
import { defaultRoles } from 'better-auth/plugins/admin/access';
import { nextCookies } from 'better-auth/next-js';
import { eq } from 'drizzle-orm';

import { db, schema } from '@scmps/database';
import { env } from './env.js';

export const auth = betterAuth({
  secret: env.authSecret,
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'CAMPUS_MEMBER',
        input: false,
      },
      universityId: {
        type: 'string',
        required: false,
        input: true,
      },
      isActive: {
        type: 'boolean',
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },
  database: drizzleAdapter(db, {
    provider: 'pg',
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
  plugins: [
    admin({
      defaultRole: 'CAMPUS_MEMBER',
      adminRoles: ['SYSTEM_ADMINISTRATOR'],
      roles: {
        CAMPUS_MEMBER: defaultRoles.user,
        PARKING_ADMINISTRATOR: defaultRoles.user,
        SECURITY_OFFICER: defaultRoles.user,
        SYSTEM_ADMINISTRATOR: defaultRoles.admin,
        UNIVERSITY_MANAGEMENT: defaultRoles.user,
      },
    }),
    nextCookies(),
  ],
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const [accountUser] = await db
            .select({
              isActive: schema.user.isActive,
              banned: schema.user.banned,
            })
            .from(schema.user)
            .where(eq(schema.user.id, session.userId))
            .limit(1);
          if (!accountUser?.isActive || accountUser.banned) {
            throw new Error('This account is inactive.');
          }
        },
      },
    },
  },
});

export type Auth = typeof auth;
