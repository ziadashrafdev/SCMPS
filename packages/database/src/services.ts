import { and, count, eq, gt, sql } from 'drizzle-orm';

import { db } from './index.js';
import {
  fines,
  finePolicies,
  parkingPermits,
  parkingSpaces,
  permitRequests,
  user,
  vehicles,
  visitors,
  violations,
  occupancyHistory,
} from './schema.js';
import {
  AuthorizationError,
  DomainError,
  requireRole,
  type AuthenticatedUser,
} from './authorization.js';

export function normalizePlateNumber(plateNumber: string): string {
  return plateNumber
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '');
}

export function isUniqueViolation(error: unknown): boolean {
  let current = error;
  const seen = new Set<object>();

  while (typeof current === 'object' && current !== null) {
    if (seen.has(current)) return false;
    seen.add(current);

    if ('code' in current && current.code === '23505') return true;
    if (!('cause' in current)) return false;
    current = current.cause;
  }

  return false;
}

export const VISITOR_PERMIT_DURATION_MS = 24 * 60 * 60 * 1000;

export function createVisitorPermitDates(startDate = new Date()) {
  return {
    startDate,
    expiryDate: new Date(startDate.getTime() + VISITOR_PERMIT_DURATION_MS),
  };
}

export function createCampusPermitExpiryDate(
  expiryDate: string,
  now = new Date(),
): Date {
  const parsedDate = new Date(expiryDate);
  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.getTime() <= now.getTime()
  ) {
    throw new DomainError('Permit expiry date must be in the future.', 400);
  }
  return parsedDate;
}

export async function registerVehicle(
  actor: AuthenticatedUser,
  input: { plateNumber: string; make?: string; model?: string; color?: string },
) {
  requireRole(actor, ['CAMPUS_MEMBER']);
  const plateNumber = normalizePlateNumber(input.plateNumber);
  if (!plateNumber)
    throw new DomainError('License plate number is required.', 400);

  try {
    return await db.transaction(async (tx) => {
      await tx
        .select({ id: user.id })
        .from(user)
        .where(eq(user.id, actor.id))
        .for('update')
        .limit(1);
      const [owned] = await tx
        .select({ value: count() })
        .from(vehicles)
        .where(eq(vehicles.ownerUserId, actor.id));
      if (Number(owned?.value ?? 0) >= 2) {
        throw new DomainError(
          'A campus member cannot own more than two vehicles.',
          409,
        );
      }
      const [vehicle] = await tx
        .insert(vehicles)
        .values({
          ownerUserId: actor.id,
          plateNumber,
          make: input.make?.trim() || null,
          model: input.model?.trim() || null,
          color: input.color?.trim() || null,
        })
        .returning();
      return vehicle;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new DomainError(
        'A vehicle with this license plate number already exists.',
        409,
      );
    }
    throw error;
  }
}

export async function submitPermitRequest(
  actor: AuthenticatedUser,
  input: { vehicleId: string },
) {
  requireRole(actor, ['CAMPUS_MEMBER']);
  return db.transaction(async (tx) => {
    const [vehicle] = await tx
      .select()
      .from(vehicles)
      .where(
        and(
          eq(vehicles.id, input.vehicleId),
          eq(vehicles.ownerUserId, actor.id),
        ),
      )
      .limit(1);
    if (!vehicle) throw new AuthorizationError('You do not own this vehicle.');
    const [request] = await tx
      .insert(permitRequests)
      .values({
        vehicleId: input.vehicleId,
        requestedByUserId: actor.id,
        status: 'PENDING',
      })
      .returning();
    return request;
  });
}

export async function approvePermitRequest(
  actor: AuthenticatedUser,
  requestId: string,
  expiryDate: string,
) {
  requireRole(actor, [
    'PARKING_ADMINISTRATOR',
    'UNIVERSITY_MANAGEMENT',
  ]);
  const now = new Date();
  const permitExpiryDate = createCampusPermitExpiryDate(expiryDate, now);

  return db.transaction(async (tx) => {
    const [request] = await tx
      .select()
      .from(permitRequests)
      .where(eq(permitRequests.id, requestId))
      .for('update')
      .limit(1);
    if (!request) throw new DomainError('Permit request not found.', 404);
    if (request.status !== 'PENDING')
      throw new DomainError('Permit request is not pending.', 409);

    await tx
      .update(permitRequests)
      .set({
        status: 'APPROVED',
        reviewedByUserId: actor.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(permitRequests.id, requestId));

    const [permit] = await tx
      .insert(parkingPermits)
      .values({
        vehicleId: request.vehicleId,
        zoneId: null,
        permitType: 'CAMPUS',
        status: 'ACTIVE',
        requestId,
        issuedByUserId: actor.id,
        startDate: now,
        expiryDate: permitExpiryDate,
      })
      .returning();
    return { request: { ...request, status: 'APPROVED' as const }, permit };
  });
}

export async function rejectPermitRequest(
  actor: AuthenticatedUser,
  requestId: string,
  rejectionReason: string,
) {
  requireRole(actor, [
    'PARKING_ADMINISTRATOR',
    'UNIVERSITY_MANAGEMENT',
  ]);
  if (!rejectionReason.trim())
    throw new DomainError('A rejection reason is required.', 400);
  return db.transaction(async (tx) => {
    const [request] = await tx
      .select()
      .from(permitRequests)
      .where(eq(permitRequests.id, requestId))
      .for('update')
      .limit(1);
    if (!request) throw new DomainError('Permit request not found.', 404);
    if (request.status !== 'PENDING')
      throw new DomainError('Permit request is not pending.', 409);
    const [updated] = await tx
      .update(permitRequests)
      .set({
        status: 'REJECTED',
        rejectionReason: rejectionReason.trim(),
        reviewedByUserId: actor.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(permitRequests.id, requestId))
      .returning();
    return updated;
  });
}

export async function registerVisitorAndIssuePermit(
  actor: AuthenticatedUser,
  input: { name: string; plateNumber: string; zoneId: string },
) {
  requireRole(actor, ['SECURITY_OFFICER']);
  const plateNumber = normalizePlateNumber(input.plateNumber);
  if (!input.name.trim())
    throw new DomainError('Visitor name is required.', 400);
  if (!plateNumber)
    throw new DomainError('License plate number is required.', 400);

  return db.transaction(async (tx) => {
    const [active] = await tx
      .select({ id: parkingPermits.id })
      .from(parkingPermits)
      .innerJoin(vehicles, eq(parkingPermits.vehicleId, vehicles.id))
      .where(
        and(
          eq(vehicles.plateNumber, plateNumber),
          eq(parkingPermits.permitType, 'VISITOR'),
          eq(parkingPermits.status, 'ACTIVE'),
          gt(parkingPermits.expiryDate, new Date()),
        ),
      )
      .limit(1)
      .for('update');
    if (active)
      throw new DomainError(
        'An active visitor permit already exists for this plate.',
        409,
      );

    const [visitor] = await tx
      .insert(visitors)
      .values({
        name: input.name.trim(),
        plateNumber,
      })
      .returning();
    let [vehicle] = await tx
      .select()
      .from(vehicles)
      .where(eq(vehicles.plateNumber, plateNumber))
      .limit(1);
    if (!vehicle) {
      [vehicle] = await tx
        .insert(vehicles)
        .values({
          ownerUserId: null,
          plateNumber,
        })
        .returning();
    }

    const dates = createVisitorPermitDates(visitor.createdAt);
    const [permit] = await tx
      .insert(parkingPermits)
      .values({
        vehicleId: vehicle.id,
        zoneId: input.zoneId,
        permitType: 'VISITOR',
        status: 'ACTIVE',
        visitorId: visitor.id,
        issuedByUserId: actor.id,
        startDate: dates.startDate,
        expiryDate: dates.expiryDate,
        createdAt: dates.startDate,
      })
      .returning();
    return { visitor, vehicle, permit };
  });
}

export async function confirmViolation(
  actor: AuthenticatedUser,
  violationId: string,
) {
  requireRole(actor, ['PARKING_ADMINISTRATOR', 'SYSTEM_ADMINISTRATOR']);
  return db.transaction(async (tx) => {
    const [violation] = await tx
      .select()
      .from(violations)
      .where(eq(violations.id, violationId))
      .for('update')
      .limit(1);
    if (!violation) throw new DomainError('Violation not found.', 404);
    if (violation.status !== 'PENDING')
      throw new DomainError('Violation is not pending.', 409);
    const [policy] = await tx
      .select()
      .from(finePolicies)
      .where(eq(finePolicies.violationType, violation.violationType))
      .limit(1);
    await tx
      .update(violations)
      .set({
        status: 'CONFIRMED',
        reviewedByUserId: actor.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(violations.id, violationId));
    const [fine] = policy
      ? await tx
          .insert(fines)
          .values({
            violationId,
            amount: policy.amount,
          })
          .returning()
      : [null];
    return { violation: { ...violation, status: 'CONFIRMED' as const }, fine };
  });
}

export async function cancelViolation(
  actor: AuthenticatedUser,
  violationId: string,
  cancellationReason: string,
) {
  requireRole(actor, ['PARKING_ADMINISTRATOR', 'SYSTEM_ADMINISTRATOR']);
  if (!cancellationReason.trim())
    throw new DomainError('A cancellation reason is required.', 400);
  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(violations)
      .set({
        status: 'CANCELLED',
        cancellationReason: cancellationReason.trim(),
        reviewedByUserId: actor.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(eq(violations.id, violationId), eq(violations.status, 'PENDING')),
      )
      .returning();
    if (!updated)
      throw new DomainError('Violation not found or not pending.', 409);
    return updated;
  });
}

export async function recordSecurityViolation(
  actor: AuthenticatedUser,
  input: {
    vehicleId: string;
    zoneId: string;
    violationType: string;
    description: string;
  },
) {
  requireRole(actor, ['SECURITY_OFFICER']);
  return db.transaction(async (tx) => {
    const [record] = await tx
      .insert(violations)
      .values({
        vehicleId: input.vehicleId,
        zoneId: input.zoneId,
        recordedByUserId: actor.id,
        violationType: input.violationType,
        description: input.description,
        status: 'PENDING',
      })
      .returning();
    return record;
  });
}

export async function updateParkingSpaceOccupancy(
  actor: AuthenticatedUser,
  input: {
    parkingSpaceId: string;
    newStatus: 'AVAILABLE' | 'OCCUPIED';
    source: 'SENSOR' | 'MANUAL';
  },
) {
  requireRole(actor, [
    'SECURITY_OFFICER',
    'PARKING_ADMINISTRATOR',
    'SYSTEM_ADMINISTRATOR',
  ]);
  return db.transaction(async (tx) => {
    const [space] = await tx
      .select()
      .from(parkingSpaces)
      .where(eq(parkingSpaces.id, input.parkingSpaceId))
      .for('update')
      .limit(1);
    if (!space) throw new DomainError('Parking space not found.', 404);
    if (space.status === input.newStatus) return space;

    await tx
      .update(parkingSpaces)
      .set({
        status: input.newStatus,
        updatedAt: new Date(),
      })
      .where(eq(parkingSpaces.id, input.parkingSpaceId));
    await tx.insert(occupancyHistory).values({
      parkingSpaceId: input.parkingSpaceId,
      previousStatus: space.status,
      newStatus: input.newStatus,
      source: input.source,
    });
    const [updated] = await tx
      .select()
      .from(parkingSpaces)
      .where(eq(parkingSpaces.id, input.parkingSpaceId))
      .limit(1);
    return updated;
  });
}
