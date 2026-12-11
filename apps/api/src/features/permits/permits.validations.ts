import { z } from 'zod';

export const createPermitRequestSchema = z.object({
  vehicleId: z.string().uuid(),
  zoneId: z.string().uuid(),
});

export const rejectPermitRequestSchema = z.object({
  rejectionReason: z.string().trim().min(1).max(1000),
});

export const createVisitorPermitSchema = z.object({
  name: z.string().trim().min(1).max(160),
  plateNumber: z.string().trim().min(1).max(32),
  zoneId: z.string().uuid(),
});
