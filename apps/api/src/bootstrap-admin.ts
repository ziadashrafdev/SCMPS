import { auth } from '@scmps/auth';
import { db, schema } from '@scmps/database';
import { eq } from 'drizzle-orm';

import { env } from './env.js';

export async function bootstrapAdmin(): Promise<void> {
  if (!env.admin) return;

  const [existingUser] = await db
    .select({
      role: schema.user.role,
    })
    .from(schema.user)
    .where(eq(schema.user.email, env.admin.email))
    .limit(1);

  if (existingUser) {
    if (existingUser.role !== 'SYSTEM_ADMINISTRATOR') {
      throw new Error(
        'ADMIN_EMAIL is already assigned to a non-administrator account. Use a dedicated email or update the account role before starting the API.',
      );
    }

    console.info('Configured system administrator account is ready.');
    return;
  }

  await auth.api.createUser({
    body: {
      email: env.admin.email,
      password: env.admin.password,
      name: env.admin.name,
      role: 'SYSTEM_ADMINISTRATOR',
    },
  });

  console.info('System administrator account created from environment settings.');
}
