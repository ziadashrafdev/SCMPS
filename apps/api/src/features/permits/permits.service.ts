import {
  approvePermitRequest as approveRequest,
  db,
  rejectPermitRequest as rejectRequest,
  registerVisitorAndIssuePermit,
  requireRole,
  schema,
  submitPermitRequest,
  type AuthenticatedUser,
} from '@scmps/database';
import { desc, eq } from 'drizzle-orm';

import type {
  CreatePermitRequestInput,
  CreateVisitorPermitInput,
  PermitRequest,
  PermitWithDetails,
  RejectPermitRequestInput,
} from './permits.types.js';

export async function listPermits(
  actor: AuthenticatedUser,
): Promise<PermitWithDetails[]> {
  return db
    .select({
      permit: schema.parkingPermits,
      plateNumber: schema.vehicles.plateNumber,
      zoneName: schema.parkingZones.name,
    })
    .from(schema.parkingPermits)
    .innerJoin(
      schema.vehicles,
      eq(schema.parkingPermits.vehicleId, schema.vehicles.id),
    )
    .innerJoin(
      schema.parkingZones,
      eq(schema.parkingPermits.zoneId, schema.parkingZones.id),
    )
    .where(
      actor.role === 'CAMPUS_MEMBER'
        ? eq(schema.vehicles.ownerUserId, actor.id)
        : undefined,
    )
    .orderBy(desc(schema.parkingPermits.createdAt));
}

export async function listPermitRequests(
  actor: AuthenticatedUser,
): Promise<PermitRequest[]> {
  requireRole(actor, ['CAMPUS_MEMBER', 'UNIVERSITY_MANAGEMENT']);
  return db
    .select()
    .from(schema.permitRequests)
    .where(
      actor.role === 'CAMPUS_MEMBER'
        ? eq(schema.permitRequests.requestedByUserId, actor.id)
        : undefined,
    )
    .orderBy(desc(schema.permitRequests.createdAt));
}

export function createPermitRequest(
  actor: AuthenticatedUser,
  input: CreatePermitRequestInput,
) {
  return submitPermitRequest(actor, input);
}

export function approvePermitRequest(
  actor: AuthenticatedUser,
  requestId: string,
) {
  return approveRequest(actor, requestId);
}

export function rejectPermitRequest(
  actor: AuthenticatedUser,
  requestId: string,
  input: RejectPermitRequestInput,
) {
  return rejectRequest(actor, requestId, input.rejectionReason);
}

export function createVisitorPermit(
  actor: AuthenticatedUser,
  input: CreateVisitorPermitInput,
) {
  return registerVisitorAndIssuePermit(actor, input);
}
