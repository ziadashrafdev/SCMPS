import {
  cancelViolation as cancel,
  confirmViolation as confirm,
  db,
  recordSecurityViolation,
  schema,
  type AuthenticatedUser,
} from '@scmps/database';
import { desc, eq } from 'drizzle-orm';

import type {
  CancelViolationInput,
  CreateViolationInput,
  Violation,
  ViolationWithDetails,
} from './violations.types.js';

export async function listViolations(
  actor: AuthenticatedUser,
): Promise<ViolationWithDetails[]> {
  return db
    .select({
      violation: schema.violations,
      plateNumber: schema.vehicles.plateNumber,
      zoneName: schema.parkingZones.name,
    })
    .from(schema.violations)
    .innerJoin(
      schema.vehicles,
      eq(schema.violations.vehicleId, schema.vehicles.id),
    )
    .innerJoin(
      schema.parkingZones,
      eq(schema.violations.zoneId, schema.parkingZones.id),
    )
    .where(
      actor.role === 'CAMPUS_MEMBER'
        ? eq(schema.vehicles.ownerUserId, actor.id)
        : undefined,
    )
    .orderBy(desc(schema.violations.createdAt));
}

export function createViolation(
  actor: AuthenticatedUser,
  input: CreateViolationInput,
): Promise<Violation> {
  return recordSecurityViolation(actor, input);
}

export function confirmViolation(
  actor: AuthenticatedUser,
  violationId: string,
) {
  return confirm(actor, violationId);
}

export function cancelViolation(
  actor: AuthenticatedUser,
  violationId: string,
  input: CancelViolationInput,
) {
  return cancel(actor, violationId, input.cancellationReason);
}
