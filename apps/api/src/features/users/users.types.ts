import type { z } from 'zod';

import type {
  updateUserSchema,
  userProfileSchema,
} from './users.validations.js';

export type UserProfile = z.infer<typeof userProfileSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
