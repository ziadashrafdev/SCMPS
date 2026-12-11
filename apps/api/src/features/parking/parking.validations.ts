import { z } from 'zod';

export const updateOccupancySchema = z.object({
  newStatus: z.enum(['AVAILABLE', 'OCCUPIED']),
  source: z.enum(['SENSOR', 'MANUAL']),
});
