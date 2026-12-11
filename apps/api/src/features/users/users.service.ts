import { db, DomainError, schema } from '@scmps/database';
import { eq } from 'drizzle-orm';

import type { UserProfile } from './users.types.js';
import { userProfileSchema } from './users.validations.js';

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
