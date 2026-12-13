import { AuthorizationError, DomainError } from '@scmps/database';
import { Hono } from 'hono';
import { cors } from 'hono/cors';

import { auth } from '@scmps/auth';
import { env } from './env.js';
import { parkingRoutes } from './features/parking/parking.routes.js';
import { permitsRoutes } from './features/permits/permits.routes.js';
import { usersRoutes } from './features/users/users.routes.js';
import { vehiclesRoutes } from './features/vehicles/vehicles.routes.js';
import { violationsRoutes } from './features/violations/violations.routes.js';

export const app = new Hono();

app.use(
  '*',
  cors({
    origin: (origin) => (env.trustedOrigins.includes(origin) ? origin : ''),
    credentials: true,
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  }),
);

app.on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw));

app.get('/api/health', (c) => c.json({ status: 'ok' }));

app.route('/api', usersRoutes);
app.route('/api', vehiclesRoutes);
app.route('/api', parkingRoutes);
app.route('/api', permitsRoutes);
app.route('/api', violationsRoutes);

app.onError((error, c) => {
  if (error instanceof AuthorizationError) {
    return c.json({ error: error.message }, 403);
  }
  if (error instanceof DomainError) {
    return c.json({ error: error.message }, error.status);
  }
  if (error.name === 'ZodError' || error instanceof SyntaxError) {
    return c.json({ error: 'Invalid request.' }, 400);
  }
  if ('code' in error && typeof error.code === 'string') {
    if (error.code === '23505') {
      return c.json(
        { error: 'A record with these values already exists.' },
        409,
      );
    }
    if (error.code === '23503' || error.code === '23514') {
      return c.json({ error: 'The request violates a data constraint.' }, 400);
    }
  }

  console.error(error);
  return c.json({ error: 'Internal server error.' }, 500);
});

app.notFound((c) => c.json({ error: 'Not found.' }, 404));
