import { z } from 'zod';

export const createVehicleSchema = z.object({
  plateNumber: z.string().trim().min(1).max(32),
  make: z.string().trim().max(80).optional(),
  model: z.string().trim().max(80).optional(),
  color: z.string().trim().max(40).optional(),
});
