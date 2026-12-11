import {
  db,
  DomainError,
  registerVehicle,
  schema,
  type AuthenticatedUser,
} from '@scmps/database';
import { and, desc, eq } from 'drizzle-orm';

import type { CreateVehicleInput, Vehicle } from './vehicles.types.js';

export async function listVehicles(actor: AuthenticatedUser) {
  return db
    .select()
    .from(schema.vehicles)
    .where(
      actor.role === 'CAMPUS_MEMBER'
        ? eq(schema.vehicles.ownerUserId, actor.id)
        : undefined,
    )
    .orderBy(desc(schema.vehicles.createdAt));
}

export async function getVehicle(
  actor: AuthenticatedUser,
  vehicleId: string,
): Promise<Vehicle> {
  const [vehicle] = await db
    .select()
    .from(schema.vehicles)
    .where(
      and(
        eq(schema.vehicles.id, vehicleId),
        actor.role === 'CAMPUS_MEMBER'
          ? eq(schema.vehicles.ownerUserId, actor.id)
          : undefined,
      ),
    )
    .limit(1);

  if (!vehicle) throw new DomainError('Vehicle not found.', 404);
  return vehicle;
}

export function createVehicle(
  actor: AuthenticatedUser,
  input: CreateVehicleInput,
): Promise<Vehicle> {
  return registerVehicle(actor, input);
}
