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
  ApprovePermitRequestInput,
  CreatePermitRequestInput,
  CreateVisitorPermitInput,
  PermitRequest,
  PermitRequestWithDetails,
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
      visitorName: schema.visitors.name,
    })
    .from(schema.parkingPermits)
    .innerJoin(
      schema.vehicles,
      eq(schema.parkingPermits.vehicleId, schema.vehicles.id),
    )
    .leftJoin(
      schema.parkingZones,
      eq(schema.parkingPermits.zoneId, schema.parkingZones.id),
    )
    .leftJoin(
      schema.visitors,
      eq(schema.parkingPermits.visitorId, schema.visitors.id),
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
): Promise<PermitRequestWithDetails[]> {
  requireRole(actor, [
    'CAMPUS_MEMBER',
    'PARKING_ADMINISTRATOR',
    'UNIVERSITY_MANAGEMENT',
  ]);
  const requests = await db
    .select({
      request: schema.permitRequests,
      requesterName: schema.user.name,
      plateNumber: schema.vehicles.plateNumber,
    })
    .from(schema.permitRequests)
    .leftJoin(
      schema.user,
      eq(schema.permitRequests.requestedByUserId, schema.user.id),
    )
    .innerJoin(
      schema.vehicles,
      eq(schema.permitRequests.vehicleId, schema.vehicles.id),
    )
    .where(
      actor.role === 'CAMPUS_MEMBER'
        ? eq(schema.permitRequests.requestedByUserId, actor.id)
        : undefined,
    )
    .orderBy(desc(schema.permitRequests.createdAt));

  return requests.map(({ request, ...details }) => ({
    ...request,
    ...details,
  }));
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
  input: ApprovePermitRequestInput,
) {
  return approveRequest(actor, requestId, input.expiryDate);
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
