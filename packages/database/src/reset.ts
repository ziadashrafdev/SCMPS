import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import { env } from './env.js';

const client = postgres(env.databaseUrl);
const db = drizzle(client);

try {
  await db.execute(sql.raw(`
    TRUNCATE TABLE
      "session",
      "verification",
      "occupancy_history",
      "access_logs",
      "fines",
      "violations",
      "gates",
      "parking_spaces",
      "parking_permits",
      "permit_requests",
      "visitors",
      "vehicles",
      "parking_zones",
      "fine_policies"
    RESTART IDENTITY CASCADE
  `));

  console.log('Database data reset. Existing user and account records were kept.');
} finally {
  await client.end();
}
