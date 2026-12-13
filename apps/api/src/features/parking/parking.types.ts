import type { schema } from '@scmps/database';
import type { z } from 'zod';

import type { updateOccupancySchema } from './parking.validations.js';

export type UpdateOccupancyInput = z.infer<typeof updateOccupancySchema>;
export type ParkingZone = typeof schema.parkingZones.$inferSelect;
export type ParkingSpace = typeof schema.parkingSpaces.$inferSelect;
export type Gate = typeof schema.gates.$inferSelect;
