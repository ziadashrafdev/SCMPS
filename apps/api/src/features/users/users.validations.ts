import { z } from 'zod';

export const userProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  role: z.enum([
    'CAMPUS_MEMBER',
    'PARKING_ADMINISTRATOR',
    'SECURITY_OFFICER',
    'SYSTEM_ADMINISTRATOR',
    'UNIVERSITY_MANAGEMENT',
  ]),
  universityId: z.string().nullable(),
  image: z.string().nullable(),
});

export const updateUserSchema = z
  .object({
    role: userProfileSchema.shape.role.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((input) => input.role !== undefined || input.isActive !== undefined);
