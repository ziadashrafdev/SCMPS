import { Hono } from 'hono';

import { parseBody, parseUuid } from '../../lib/input.js';
import { requireSession, type ApiEnv } from '../../middleware/auth.js';
import {
  cancelViolationSchema,
  createViolationSchema,
} from './violations.validations.js';
import {
  cancelViolation,
  confirmViolation,
  createViolation,
  listViolations,
} from './violations.service.js';

export const violationsRoutes = new Hono<ApiEnv>();

violationsRoutes.get('/violations', requireSession, async (c) => {
  const violations = await listViolations(c.get('currentUser'));
  return c.json({ violations });
});

violationsRoutes.post('/violations', requireSession, async (c) => {
  const input = await parseBody(c, createViolationSchema);
  const violation = await createViolation(c.get('currentUser'), input);
  return c.json({ violation }, 201);
});

violationsRoutes.post(
  '/violations/:violationId/confirm',
  requireSession,
  async (c) => {
    const violationId = parseUuid(c.req.param('violationId'));
    const result = await confirmViolation(c.get('currentUser'), violationId);
    return c.json(result);
  },
);

violationsRoutes.post(
  '/violations/:violationId/cancel',
  requireSession,
  async (c) => {
    const violationId = parseUuid(c.req.param('violationId'));
    const input = await parseBody(c, cancelViolationSchema);
    const violation = await cancelViolation(
      c.get('currentUser'),
      violationId,
      input,
    );
    return c.json({ violation });
  },
);
