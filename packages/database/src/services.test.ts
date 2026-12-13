import assert from 'node:assert/strict';
import test from 'node:test';

import {
  AuthorizationError,
  requireRole,
  type AuthenticatedUser,
} from './authorization.js';

test('license plates are normalized consistently', async () => {
  process.env.DATABASE_URL ??=
    'postgres://postgres:postgres@localhost:5432/scmps';
  const { normalizePlateNumber } = await import('./services.js');
  assert.equal(normalizePlateNumber(' abc- 123 '), 'ABC123');
});

test('visitor permits expire exactly 24 hours after issue', async () => {
  process.env.DATABASE_URL ??=
    'postgres://postgres:postgres@localhost:5432/scmps';
  const { createVisitorPermitDates, VISITOR_PERMIT_DURATION_MS } =
    await import('./services.js');
  const start = new Date('2026-01-01T12:00:00.000Z');
  const dates = createVisitorPermitDates(start);
  assert.equal(
    dates.expiryDate.getTime() - dates.startDate.getTime(),
    VISITOR_PERMIT_DURATION_MS,
  );
});

test('campus permit expiry dates must be in the future', async () => {
  process.env.DATABASE_URL ??=
    '******localhost:5432/scmps';
  const { createCampusPermitExpiryDate } = await import('./services.js');
  const now = new Date('2026-01-01T12:00:00.000Z');
  const expiryDate = new Date('2026-03-01T21:59:59.999Z');

  assert.equal(
    createCampusPermitExpiryDate(expiryDate.toISOString(), now).getTime(),
    expiryDate.getTime(),
  );
  assert.throws(
    () =>
      createCampusPermitExpiryDate(
        '2026-01-01T11:59:59.999Z',
        now,
      ),
    /Permit expiry date must be in the future/,
  );
});

test('role checks reject unauthorized and inactive users', () => {
  const campus: AuthenticatedUser = {
    id: 'campus-1',
    role: 'CAMPUS_MEMBER',
    isActive: true,
  };
  assert.doesNotThrow(() => requireRole(campus, ['CAMPUS_MEMBER']));
  assert.throws(
    () => requireRole(campus, ['SECURITY_OFFICER']),
    AuthorizationError,
  );

  assert.throws(
    () => requireRole({ ...campus, isActive: false }, ['CAMPUS_MEMBER']),
    AuthorizationError,
  );
});

test('only university management can approve campus permit requests', () => {
  const management: AuthenticatedUser = {
    id: 'management-1',
    role: 'UNIVERSITY_MANAGEMENT',
    isActive: true,
  };
  assert.doesNotThrow(() => requireRole(management, ['UNIVERSITY_MANAGEMENT']));

  for (const role of [
    'SECURITY_OFFICER',
    'PARKING_ADMINISTRATOR',
    'SYSTEM_ADMINISTRATOR',
  ] as const) {
    assert.throws(
      () =>
        requireRole({ ...management, id: role, role }, [
          'UNIVERSITY_MANAGEMENT',
        ]),
      AuthorizationError,
    );
  }
});
