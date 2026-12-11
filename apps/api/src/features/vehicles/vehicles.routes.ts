import { Hono } from 'hono';

import { parseBody, parseUuid } from '../../lib/input.js';
import { requireSession, type ApiEnv } from '../../middleware/auth.js';
import { createVehicleSchema } from './vehicles.validations.js';
import { createVehicle, getVehicle, listVehicles } from './vehicles.service.js';

export const vehiclesRoutes = new Hono<ApiEnv>();

vehiclesRoutes.get('/vehicles', requireSession, async (c) => {
  const vehicles = await listVehicles(c.get('currentUser'));
  return c.json({ vehicles });
});

vehiclesRoutes.get('/vehicles/:vehicleId', requireSession, async (c) => {
  const vehicleId = parseUuid(c.req.param('vehicleId'));
  const vehicle = await getVehicle(c.get('currentUser'), vehicleId);
  return c.json({ vehicle });
});

vehiclesRoutes.post('/vehicles', requireSession, async (c) => {
  const input = await parseBody(c, createVehicleSchema);
  const vehicle = await createVehicle(c.get('currentUser'), input);
  return c.json({ vehicle }, 201);
});
