import { z } from 'zod';

export const createViolationSchema = z.object({
  vehicleId: z.string().uuid(),
  zoneId: z.string().uuid(),
  violationType: z.enum(['No Permit', 'Wrong Zone', 'Blocking a Road']),
  description: z.string().trim().min(1).max(2000),
});

export const cancelViolationSchema = z.object({
  cancellationReason: z.string().trim().min(1).max(1000),
});
