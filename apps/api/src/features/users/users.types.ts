import type { z } from 'zod';

import type { userProfileSchema } from './users.validations.js';

export type UserProfile = z.infer<typeof userProfileSchema>;
