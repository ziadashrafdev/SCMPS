import { config } from 'dotenv';
import { resolve } from 'node:path';

config({ path: resolve(process.cwd(), '../../.env') });

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    'DATABASE_URL must be set before using the database package. Copy .env.example to .env in the repository root and set DATABASE_URL.',
  );
}

export const env = { databaseUrl };
