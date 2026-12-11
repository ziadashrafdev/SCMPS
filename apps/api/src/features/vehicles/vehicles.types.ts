import type { schema } from '@scmps/database';
import type { z } from 'zod';

import type { createVehicleSchema } from './vehicles.validations.js';

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;
export type Vehicle = typeof schema.vehicles.$inferSelect;
