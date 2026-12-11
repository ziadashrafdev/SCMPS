import { Hono } from 'hono';

import { requireSession, type ApiEnv } from '../../middleware/auth.js';
import { getCurrentUser } from './users.service.js';

export const usersRoutes = new Hono<ApiEnv>();

usersRoutes.get('/me', requireSession, async (c) => {
  const user = await getCurrentUser(c.get('currentUser').id);
  return c.json({ user });
});
