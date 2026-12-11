import type { schema } from '@scmps/database';
import type { z } from 'zod';

import type {
  createPermitRequestSchema,
  createVisitorPermitSchema,
  rejectPermitRequestSchema,
} from './permits.validations.js';

export type CreatePermitRequestInput = z.infer<
  typeof createPermitRequestSchema
>;
export type RejectPermitRequestInput = z.infer<
  typeof rejectPermitRequestSchema
>;
export type CreateVisitorPermitInput = z.infer<
  typeof createVisitorPermitSchema
>;
export type PermitRequest = typeof schema.permitRequests.$inferSelect;
export type PermitWithDetails = {
  permit: typeof schema.parkingPermits.$inferSelect;
  plateNumber: string;
  zoneName: string;
};
