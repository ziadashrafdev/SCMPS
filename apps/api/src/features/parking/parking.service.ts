import {
  db,
  DomainError,
  schema,
  updateParkingSpaceOccupancy,
  type AuthenticatedUser,
} from '@scmps/database';
import { asc, eq } from 'drizzle-orm';

import type {
  ParkingSpace,
  ParkingZone,
  UpdateOccupancyInput,
} from './parking.types.js';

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
