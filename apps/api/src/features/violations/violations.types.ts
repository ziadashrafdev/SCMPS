import type { schema } from '@scmps/database';
import type { z } from 'zod';

import type {
  cancelViolationSchema,
  createViolationSchema,
} from './violations.validations.js';

export type CreateViolationInput = z.infer<typeof createViolationSchema>;
export type CancelViolationInput = z.infer<typeof cancelViolationSchema>;
export type Violation = typeof schema.violations.$inferSelect;
export type ViolationWithDetails = {
  violation: Violation;
  plateNumber: string;
  zoneName: string;
};
