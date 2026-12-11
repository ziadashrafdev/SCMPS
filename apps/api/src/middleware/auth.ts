import {
  AuthorizationError,
  requireActiveUser,
  type AuthenticatedUser,
  type UserRole,
} from '@scmps/database';
import { createMiddleware } from 'hono/factory';

import { auth } from '@scmps/auth';

declare module 'hono' {
  interface ContextVariableMap {
    currentUser: AuthenticatedUser;
  }
}

export type ApiEnv = {
  Variables: {
    currentUser: AuthenticatedUser;
  };
};

const userRoles: readonly UserRole[] = [
  'CAMPUS_MEMBER',
  'PARKING_ADMINISTRATOR',
  'SECURITY_OFFICER',
  'SYSTEM_ADMINISTRATOR',
  'UNIVERSITY_MANAGEMENT',
];

export const requireSession = createMiddleware<ApiEnv>(async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) {
    return c.json({ error: 'Authentication required.' }, 401);
  }

  const role = session.user.role;
  if (!userRoles.includes(role as UserRole)) {
    throw new AuthorizationError('Account role is not recognized.');
  }

  const currentUser: AuthenticatedUser = {
    id: session.user.id,
    role: role as UserRole,
    isActive: session.user.isActive === true,
    banned: session.user.banned ?? false,
  };
  requireActiveUser(currentUser);
  c.set('currentUser', currentUser);

  await next();
});
