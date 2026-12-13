import {
  AuthorizationError,
  db,
  DomainError,
  requireRole,
  schema,
  type AuthenticatedUser,
} from '@scmps/database';
import { and, asc, eq } from 'drizzle-orm';

import type { UpdateUserInput, UserProfile } from './users.types.js';
import { userProfileSchema } from './users.validations.js';

const adminRoles = ['SYSTEM_ADMINISTRATOR'] as const;

export async function getCurrentUser(userId: string): Promise<UserProfile> {
  const [currentUser] = await db
    .select({
      id: schema.user.id,
      name: schema.user.name,
      email: schema.user.email,
      role: schema.user.role,
      universityId: schema.user.universityId,
      image: schema.user.image,
    })
    .from(schema.user)
    .where(eq(schema.user.id, userId))
    .limit(1);

  if (!currentUser) throw new DomainError('User not found.', 404);
  return userProfileSchema.parse(currentUser);
}

export async function listUsers(actor: AuthenticatedUser) {
  requireRole(actor, adminRoles);
  return db
    .select({
      id: schema.user.id,
      name: schema.user.name,
      email: schema.user.email,
      role: schema.user.role,
      universityId: schema.user.universityId,
      isActive: schema.user.isActive,
      banned: schema.user.banned,
      createdAt: schema.user.createdAt,
    })
    .from(schema.user)
    .orderBy(asc(schema.user.name), asc(schema.user.email));
}

export async function updateUser(
  actor: AuthenticatedUser,
  userId: string,
  input: UpdateUserInput,
) {
  requireRole(actor, adminRoles);
  if (!userId) throw new DomainError('User not found.', 404);
  if (actor.id === userId) {
    throw new AuthorizationError('You cannot change your own account.');
  }

  return db.transaction(async (tx) => {
    const activeAdministrators = await tx
      .select({ id: schema.user.id })
      .from(schema.user)
      .where(
        and(
          eq(schema.user.role, 'SYSTEM_ADMINISTRATOR'),
          eq(schema.user.isActive, true),
          eq(schema.user.banned, false),
        ),
      )
      .orderBy(asc(schema.user.id))
      .for('update');
    const [target] = await tx
      .select({
        id: schema.user.id,
        role: schema.user.role,
        isActive: schema.user.isActive,
        banned: schema.user.banned,
      })
      .from(schema.user)
      .where(eq(schema.user.id, userId))
      .limit(1);

    if (!target) throw new DomainError('User not found.', 404);

    const willRemainActiveAdministrator =
      (input.role ?? target.role) === 'SYSTEM_ADMINISTRATOR' &&
      (input.isActive ?? target.isActive) &&
      (input.isActive === true || !target.banned);
    if (
      target.role === 'SYSTEM_ADMINISTRATOR' &&
      target.isActive &&
      !target.banned &&
      !willRemainActiveAdministrator &&
      activeAdministrators.filter(({ id }) => id !== target.id).length === 0
    ) {
      throw new DomainError(
        'The last active system administrator cannot be changed or disabled.',
        409,
      );
    }

    const [updatedUser] = await tx
      .update(schema.user)
      .set({
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.isActive !== undefined
          ? {
              isActive: input.isActive,
              ...(input.isActive
                ? { banned: false, banReason: null, banExpires: null }
                : {}),
            }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(schema.user.id, userId))
      .returning({
        id: schema.user.id,
        name: schema.user.name,
        email: schema.user.email,
        role: schema.user.role,
        universityId: schema.user.universityId,
        isActive: schema.user.isActive,
        banned: schema.user.banned,
        createdAt: schema.user.createdAt,
      });

    if (input.role !== undefined || input.isActive !== undefined) {
      await tx.delete(schema.session).where(eq(schema.session.userId, userId));
    }

    return updatedUser;
  });
}

export async function deleteUser(
  actor: AuthenticatedUser,
  userId: string,
): Promise<void> {
  requireRole(actor, adminRoles);
  if (actor.id === userId) {
    throw new AuthorizationError('You cannot delete your own account.');
  }

  await db.transaction(async (tx) => {
    const activeAdministrators = await tx
      .select({ id: schema.user.id })
      .from(schema.user)
      .where(
        and(
          eq(schema.user.role, 'SYSTEM_ADMINISTRATOR'),
          eq(schema.user.isActive, true),
          eq(schema.user.banned, false),
        ),
      )
      .orderBy(asc(schema.user.id))
      .for('update');

    const [target] = await tx
      .select({
        id: schema.user.id,
        role: schema.user.role,
        isActive: schema.user.isActive,
        banned: schema.user.banned,
      })
      .from(schema.user)
      .where(eq(schema.user.id, userId))
      .for('update')
      .limit(1);
    if (!target) throw new DomainError('User not found.', 404);

    if (
      target.role === 'SYSTEM_ADMINISTRATOR' &&
      target.isActive &&
      !target.banned &&
      activeAdministrators.length <= 1
    ) {
      throw new DomainError(
        'The last active system administrator cannot be deleted.',
        409,
      );
    }

    await tx.delete(schema.user).where(eq(schema.user.id, userId));
  });
}
