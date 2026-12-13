import { Hono } from 'hono';

import { parseBody, parseUuid } from '../../lib/input.js';
import { requireSession, type ApiEnv } from '../../middleware/auth.js';
import {
  approvePermitRequestSchema,
  createPermitRequestSchema,
  createVisitorPermitSchema,
  rejectPermitRequestSchema,
} from './permits.validations.js';
import {
  approvePermitRequest,
  createPermitRequest,
  createVisitorPermit,
  listPermitRequests,
  listPermits,
  rejectPermitRequest,
} from './permits.service.js';

export const permitsRoutes = new Hono<ApiEnv>();

permitsRoutes.get('/permits', requireSession, async (c) => {
  const permits = await listPermits(c.get('currentUser'));
  return c.json({ permits });
});

permitsRoutes.get('/permit-requests', requireSession, async (c) => {
  const requests = await listPermitRequests(c.get('currentUser'));
  return c.json({ requests });
});

permitsRoutes.post('/permit-requests', requireSession, async (c) => {
  const input = await parseBody(c, createPermitRequestSchema);
  const request = await createPermitRequest(c.get('currentUser'), input);
  return c.json({ request }, 201);
});

permitsRoutes.post(
  '/permit-requests/:requestId/approve',
  requireSession,
  async (c) => {
    const requestId = parseUuid(c.req.param('requestId'));
    const input = await parseBody(c, approvePermitRequestSchema);
    const result = await approvePermitRequest(
      c.get('currentUser'),
      requestId,
      input,
    );
    return c.json(result);
  },
);

permitsRoutes.post(
  '/permit-requests/:requestId/reject',
  requireSession,
  async (c) => {
    const requestId = parseUuid(c.req.param('requestId'));
    const input = await parseBody(c, rejectPermitRequestSchema);
    const request = await rejectPermitRequest(
      c.get('currentUser'),
      requestId,
      input,
    );
    return c.json({ request });
  },
);

permitsRoutes.post('/visitor-permits', requireSession, async (c) => {
  const input = await parseBody(c, createVisitorPermitSchema);
  const result = await createVisitorPermit(c.get('currentUser'), input);
  return c.json(result, 201);
});
