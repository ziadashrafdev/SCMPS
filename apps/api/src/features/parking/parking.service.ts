import {
  db,
  DomainError,
  schema,
  updateParkingSpaceOccupancy,
  type AuthenticatedUser,
} from '@scmps/database';
import { requireRole } from '@scmps/database';
import { asc, eq, inArray } from 'drizzle-orm';

import type {
  ParkingSpace,
  ParkingZone,
  UpdateOccupancyInput,
  Gate,
} from './parking.types.js';

const administratorRoles = [
  'PARKING_ADMINISTRATOR',
  'SYSTEM_ADMINISTRATOR',
] as const;
const gateOperatorRoles = [
  'SECURITY_OFFICER',
  'PARKING_ADMINISTRATOR',
  'SYSTEM_ADMINISTRATOR',
] as const;

function requireParkingAdministrator(actor: AuthenticatedUser) {
  requireRole(actor, administratorRoles);
}

export async function listZones(): Promise<ParkingZone[]> {
  return db
    .select()
    .from(schema.parkingZones)
    .orderBy(asc(schema.parkingZones.name));
}

export async function listSpaces(zoneId: string): Promise<ParkingSpace[]> {
  const [zone] = await db
    .select({ id: schema.parkingZones.id })
    .from(schema.parkingZones)
    .where(eq(schema.parkingZones.id, zoneId))
    .limit(1);
  if (!zone) throw new DomainError('Parking zone not found.', 404);

  return db
    .select()
    .from(schema.parkingSpaces)
    .where(eq(schema.parkingSpaces.zoneId, zoneId))
    .orderBy(asc(schema.parkingSpaces.spaceNumber));
}

export async function createZone(
  actor: AuthenticatedUser,
  input: { name: string; description?: string; capacity: number },
): Promise<ParkingZone> {
  requireParkingAdministrator(actor);
  return db.transaction(async (tx) => {
    const [zone] = await tx
      .insert(schema.parkingZones)
      .values({
        name: input.name,
        description: input.description || null,
        capacity: input.capacity,
      })
      .returning();

    if (input.capacity > 0) {
      await tx.insert(schema.parkingSpaces).values(
        Array.from({ length: input.capacity }, (_, index) => ({
          zoneId: zone.id,
          spaceNumber: String(index + 1).padStart(2, '0'),
          status: 'AVAILABLE' as const,
        })),
      );
    }
    return zone;
  });
}

export async function updateZone(
  actor: AuthenticatedUser,
  zoneId: string,
  input: { name?: string; description?: string | null; capacity?: number },
): Promise<ParkingZone> {
  requireParkingAdministrator(actor);
  const values: Partial<typeof schema.parkingZones.$inferInsert> = {
    updatedAt: new Date(),
  };
  if (input.name !== undefined) values.name = input.name;
  if (input.description !== undefined) values.description = input.description;
  if (input.capacity !== undefined) values.capacity = input.capacity;
  const [zone] = await db
    .update(schema.parkingZones)
    .set(values)
    .where(eq(schema.parkingZones.id, zoneId))
    .returning();
  if (!zone) throw new DomainError('Parking zone not found.', 404);
  return zone;
}

export async function createSpace(
  actor: AuthenticatedUser,
  zoneId: string,
  input: { spaceNumber: string },
): Promise<ParkingSpace> {
  requireParkingAdministrator(actor);
  const count = Number(input.spaceNumber);
  if (
    !/^\d+$/.test(input.spaceNumber) ||
    !Number.isSafeInteger(count) ||
    count < 1 ||
    count > 5000
  ) {
    throw new DomainError(
      'Space count must be an integer between 1 and 5000.',
      400,
    );
  }

  return db.transaction(async (tx) => {
    const [zone] = await tx
      .select({ id: schema.parkingZones.id })
      .from(schema.parkingZones)
      .where(eq(schema.parkingZones.id, zoneId))
      .for('update')
      .limit(1);
    if (!zone) throw new DomainError('Parking zone not found.', 404);

    const existingSpaces = await tx
      .select({ spaceNumber: schema.parkingSpaces.spaceNumber })
      .from(schema.parkingSpaces)
      .where(eq(schema.parkingSpaces.zoneId, zoneId));
    const highestNumber = existingSpaces.reduce((highest, space) => {
      if (!/^\d+$/.test(space.spaceNumber)) return highest;
      const number = BigInt(space.spaceNumber);
      return number > highest ? number : highest;
    }, 0n);

    const spaces = await tx
      .insert(schema.parkingSpaces)
      .values(
        Array.from({ length: count }, (_, index) => ({
          zoneId,
          spaceNumber: String(highestNumber + BigInt(index + 1)).padStart(
            2,
            '0',
          ),
        })),
      )
      .returning();
    return spaces[spaces.length - 1];
  });
}

export async function deleteZone(
  actor: AuthenticatedUser,
  zoneId: string,
): Promise<void> {
  requireParkingAdministrator(actor);
  await db.transaction(async (tx) => {
    const zones = await tx
      .select({ id: schema.parkingZones.id })
      .from(schema.parkingZones)
      .where(eq(schema.parkingZones.id, zoneId))
      .for('update')
      .limit(1);
    if (zones.length === 0)
      throw new DomainError('Parking zone not found.', 404);

    const permitRequests = await tx
      .select({ id: schema.permitRequests.id })
      .from(schema.permitRequests)
      .where(eq(schema.permitRequests.zoneId, zoneId));
    const permitRequestIds = permitRequests.map(({ id }) => id);
    if (permitRequestIds.length > 0) {
      await tx
        .delete(schema.parkingPermits)
        .where(inArray(schema.parkingPermits.requestId, permitRequestIds));
    }
    await tx
      .delete(schema.parkingPermits)
      .where(eq(schema.parkingPermits.zoneId, zoneId));
    await tx
      .delete(schema.permitRequests)
      .where(eq(schema.permitRequests.zoneId, zoneId));
    await tx
      .delete(schema.gates)
      .where(eq(schema.gates.zoneId, zoneId));

    const violations = await tx
      .select({ id: schema.violations.id })
      .from(schema.violations)
      .where(eq(schema.violations.zoneId, zoneId));
    const violationIds = violations.map(({ id }) => id);
    if (violationIds.length > 0) {
      await tx
        .delete(schema.fines)
        .where(inArray(schema.fines.violationId, violationIds));
    }
    await tx
      .delete(schema.violations)
      .where(eq(schema.violations.zoneId, zoneId));

    await tx
      .delete(schema.parkingZones)
      .where(eq(schema.parkingZones.id, zoneId));
  });
}

export async function listGates(): Promise<Gate[]> {
  return db.select().from(schema.gates).orderBy(asc(schema.gates.name));
}

export async function createGate(
  actor: AuthenticatedUser,
  input: { name: string; location: string; zoneId: string },
): Promise<Gate> {
  requireParkingAdministrator(actor);
  const [zone] = await db
    .select({ id: schema.parkingZones.id })
    .from(schema.parkingZones)
    .where(eq(schema.parkingZones.id, input.zoneId))
    .limit(1);
  if (!zone) throw new DomainError('Parking zone not found.', 404);
  const [gate] = await db
    .insert(schema.gates)
    .values({
      name: input.name,
      location: input.location,
      zoneId: input.zoneId,
      status: 'CLOSED',
    })
    .returning();
  return gate;
}

export async function updateGate(
  actor: AuthenticatedUser,
  gateId: string,
  input: { name?: string; location?: string; zoneId?: string; isActive?: boolean },
): Promise<Gate> {
  requireParkingAdministrator(actor);
  const [gate] = await db
    .update(schema.gates)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(schema.gates.id, gateId))
    .returning();
  if (!gate) throw new DomainError('Gate not found.', 404);
  return gate;
}

export async function updateGateStatus(
  actor: AuthenticatedUser,
  gateId: string,
  status: 'OPEN' | 'CLOSED',
): Promise<Gate> {
  requireRole(actor, gateOperatorRoles);
  const [gate] = await db
    .update(schema.gates)
    .set({ status, updatedAt: new Date() })
    .where(eq(schema.gates.id, gateId))
    .returning();
  if (!gate) throw new DomainError('Gate not found.', 404);
  return gate;
}

export async function deleteGate(
  actor: AuthenticatedUser,
  gateId: string,
): Promise<void> {
  requireParkingAdministrator(actor);
  const [result] = await db
    .delete(schema.gates)
    .where(eq(schema.gates.id, gateId))
    .returning({ id: schema.gates.id });
  if (!result) throw new DomainError('Gate not found.', 404);
}

export function updateOccupancy(
  actor: AuthenticatedUser,
  spaceId: string,
  input: UpdateOccupancyInput,
): Promise<ParkingSpace> {
  return updateParkingSpaceOccupancy(actor, {
    parkingSpaceId: spaceId,
    ...input,
  });
}
