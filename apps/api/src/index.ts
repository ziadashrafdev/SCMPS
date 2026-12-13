import { env } from './env.js';
import { serve } from '@hono/node-server';
import { app } from './app.js';
import { bootstrapAdmin } from './bootstrap-admin.js';

await bootstrapAdmin();

serve(
  {
    fetch: app.fetch,
    port: env.port,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  },
);
