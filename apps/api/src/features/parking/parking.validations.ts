import { z } from 'zod';

export const updateOccupancySchema = z.object({
  newStatus: z.enum(['AVAILABLE', 'OCCUPIED']),
  source: z.enum(['SENSOR', 'MANUAL']),
});

export const createZoneSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).optional(),
  capacity: z.number().int().min(0).max(5000),
});

export const updateZoneSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  capacity: z.number().int().min(0).max(5000).optional(),
});

export const createSpaceSchema = z.object({
  spaceNumber: z.string().trim().min(1).max(50),
});

export const createGateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  location: z.string().trim().min(1).max(200),
  zoneId: z.string().uuid(),
});

export const updateGateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  location: z.string().trim().min(1).max(200).optional(),
  zoneId: z.string().uuid().optional(),
  isActive: z.boolean().optional(),
});

export const updateGateStatusSchema = z.object({
  status: z.enum(['OPEN', 'CLOSED']),
});
