import { config } from 'dotenv';
import { resolve } from 'node:path';
import { z } from 'zod';

config({ path: resolve(process.cwd(), '../../.env') });

const port = Number(process.env.PORT ?? 4000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

const adminEmail = process.env.ADMIN_EMAIL?.trim();
const adminPassword = process.env.ADMIN_PASSWORD;

if (Boolean(adminEmail) !== Boolean(adminPassword)) {
  throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set together.');
}

if (adminEmail && !z.email().safeParse(adminEmail).success) {
  throw new Error('ADMIN_EMAIL must be a valid email address.');
}

if (adminPassword && adminPassword.length < 8) {
  throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
}

export const env = {
  port,
  admin: adminEmail && adminPassword
    ? {
        email: adminEmail.toLowerCase(),
        password: adminPassword,
        name: process.env.ADMIN_NAME?.trim() || 'System Administrator',
      }
    : undefined,
  trustedOrigins:
    process.env.BETTER_AUTH_TRUSTED_ORIGINS?.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean) ?? [],
};
