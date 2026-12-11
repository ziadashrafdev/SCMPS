import { Hono } from 'hono';

import { parseBody, parseUuid } from '../../lib/input.js';
import { requireSession, type ApiEnv } from '../../middleware/auth.js';
import { updateOccupancySchema } from './parking.validations.js';
import { listSpaces, listZones, updateOccupancy } from './parking.service.js';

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

parkingRoutes.patch('/spaces/:spaceId/occupancy', requireSession, async (c) => {
  const spaceId = parseUuid(c.req.param('spaceId'));
  const input = await parseBody(c, updateOccupancySchema);
  const space = await updateOccupancy(c.get('currentUser'), spaceId, input);
  return c.json({ space });
});
