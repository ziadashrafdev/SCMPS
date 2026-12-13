import { Hono } from 'hono';

import { parseBody, parseUuid } from '../../lib/input.js';
import { requireSession, type ApiEnv } from '../../middleware/auth.js';
import {
  createGateSchema,
  createSpaceSchema,
  createZoneSchema,
  updateGateStatusSchema,
  updateGateSchema,
  updateOccupancySchema,
  updateZoneSchema,
} from './parking.validations.js';
import {
  createGate,
  createSpace,
  createZone,
  deleteGate,
  deleteZone,
  listGates,
  listSpaces,
  listZones,
  updateGate,
  updateGateStatus,
  updateOccupancy,
  updateZone,
} from './parking.service.js';

export const parkingRoutes = new Hono<ApiEnv>();

parkingRoutes.get('/zones', requireSession, async (c) => {
  const zones = await listZones();
  return c.json({ zones });
});

parkingRoutes.get('/zones/:zoneId/spaces', requireSession, async (c) => {
  const zoneId = parseUuid(c.req.param('zoneId'));
  const spaces = await listSpaces(zoneId);
  return c.json({ spaces });
});

parkingRoutes.post('/zones', requireSession, async (c) => {
  const input = await parseBody(c, createZoneSchema);
  const zone = await createZone(c.get('currentUser'), input);
  return c.json({ zone }, 201);
});

parkingRoutes.patch('/zones/:zoneId', requireSession, async (c) => {
  const zoneId = parseUuid(c.req.param('zoneId'));
  const input = await parseBody(c, updateZoneSchema);
  const zone = await updateZone(c.get('currentUser'), zoneId, input);
  return c.json({ zone });
});

parkingRoutes.delete('/zones/:zoneId', requireSession, async (c) => {
  const zoneId = parseUuid(c.req.param('zoneId'));
  await deleteZone(c.get('currentUser'), zoneId);
  return c.json({ success: true });
});

parkingRoutes.post('/zones/:zoneId/spaces', requireSession, async (c) => {
  const zoneId = parseUuid(c.req.param('zoneId'));
  const input = await parseBody(c, createSpaceSchema);
  const space = await createSpace(c.get('currentUser'), zoneId, input);
  return c.json({ space }, 201);
});

parkingRoutes.patch('/spaces/:spaceId/occupancy', requireSession, async (c) => {
  const spaceId = parseUuid(c.req.param('spaceId'));
  const input = await parseBody(c, updateOccupancySchema);
  const space = await updateOccupancy(c.get('currentUser'), spaceId, input);
  return c.json({ space });
});

parkingRoutes.get('/gates', requireSession, async (c) => {
  const gates = await listGates();
  return c.json({ gates });
});

parkingRoutes.post('/gates', requireSession, async (c) => {
  const input = await parseBody(c, createGateSchema);
  const gate = await createGate(c.get('currentUser'), input);
  return c.json({ gate }, 201);
});

parkingRoutes.patch('/gates/:gateId', requireSession, async (c) => {
  const gateId = parseUuid(c.req.param('gateId'));
  const input = await parseBody(c, updateGateSchema);
  const gate = await updateGate(c.get('currentUser'), gateId, input);
  return c.json({ gate });
});

parkingRoutes.patch('/gates/:gateId/status', requireSession, async (c) => {
  const gateId = parseUuid(c.req.param('gateId'));
  const input = await parseBody(c, updateGateStatusSchema);
  const gate = await updateGateStatus(
    c.get('currentUser'),
    gateId,
    input.status,
  );
  return c.json({ gate });
});

parkingRoutes.delete('/gates/:gateId', requireSession, async (c) => {
  const gateId = parseUuid(c.req.param('gateId'));
  await deleteGate(c.get('currentUser'), gateId);
  return c.json({ success: true });
});
