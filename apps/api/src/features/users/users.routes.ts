import { Hono } from 'hono';

import { parseBody } from '../../lib/input.js';
import { requireSession, type ApiEnv } from '../../middleware/auth.js';
import {
  deleteUser,
  getCurrentUser,
  listUsers,
  updateUser,
} from './users.service.js';
import { updateUserSchema } from './users.validations.js';

export const usersRoutes = new Hono<ApiEnv>();

usersRoutes.get('/me', requireSession, async (c) => {
  const user = await getCurrentUser(c.get('currentUser').id);
  return c.json({ user });
});

usersRoutes.get('/users', requireSession, async (c) => {
  const users = await listUsers(c.get('currentUser'));
  return c.json({ users });
});

usersRoutes.patch('/users/:userId', requireSession, async (c) => {
  const input = await parseBody(c, updateUserSchema);
  const user = await updateUser(
    c.get('currentUser'),
    c.req.param('userId'),
    input,
  );
  return c.json({ user });
});

usersRoutes.delete('/users/:userId', requireSession, async (c) => {
  await deleteUser(c.get('currentUser'), c.req.param('userId'));
  return c.json({ success: true });
});
