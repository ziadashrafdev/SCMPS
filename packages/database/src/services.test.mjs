import { describe, expect, test } from '@jest/globals';

import {
  createCampusPermitExpiryDate,
  createVisitorPermitDates,
  isUniqueViolation,
  normalizePlateNumber,
  rejectPermitRequest,
} from '../dist/services.js';
import { AuthorizationError, requireRole } from '../dist/authorization.js';

describe('acceptance test unit coverage', () => {
  test('AT-17 normalizes a plate before it is checked', () => {
    expect(normalizePlateNumber(' abc- 123 ')).toBe('ABC123');
  });

  test('detects unique violations wrapped by Drizzle', () => {
    expect(
      isUniqueViolation({
        cause: {
          code: '23505',
        },
      }),
    ).toBe(true);
  });

  test('AT-15 visitor permits expire 24 hours after issue', () => {
    const start = new Date('2026-01-01T12:00:00.000Z');
    const { startDate, expiryDate } = createVisitorPermitDates(start);

    expect(expiryDate.getTime() - startDate.getTime()).toBe(
      24 * 60 * 60 * 1000,
    );
  });

  test('AT-10 accepts a future permit expiry and rejects a past expiry', () => {
    const now = new Date('2026-01-01T12:00:00.000Z');
    const expiry = '2026-03-01T21:59:59.999Z';

    expect(createCampusPermitExpiryDate(expiry, now).toISOString()).toBe(
      expiry,
    );
    expect(() =>
      createCampusPermitExpiryDate('2026-01-01T11:59:59.999Z', now),
    ).toThrow('Permit expiry date must be in the future.');
  });

  test('AT-09 requires a reason before rejecting a permit request', async () => {
    const administrator = {
      id: 'management-1',
      role: 'UNIVERSITY_MANAGEMENT',
      isActive: true,
    };

    await expect(
      rejectPermitRequest(administrator, 'request-1', '   '),
    ).rejects.toMatchObject({
      name: 'DomainError',
      message: 'A rejection reason is required.',
      status: 400,
    });
  });

  test('parking administrators can review permit requests', async () => {
    const administrator = {
      id: 'parking-admin-1',
      role: 'PARKING_ADMINISTRATOR',
      isActive: true,
    };

    await expect(
      rejectPermitRequest(administrator, 'request-1', '   '),
    ).rejects.toMatchObject({
      name: 'DomainError',
      message: 'A rejection reason is required.',
      status: 400,
    });
  });

  test('AT-25 denies protected functions to unauthorized or inactive users', () => {
    const student = {
      id: 'student-1',
      role: 'CAMPUS_MEMBER',
      isActive: true,
    };

    expect(() => requireRole(student, ['CAMPUS_MEMBER'])).not.toThrow();
    expect(() => requireRole(student, ['SECURITY_OFFICER'])).toThrow(
      AuthorizationError,
    );
    expect(() =>
      requireRole({ ...student, isActive: false }, ['CAMPUS_MEMBER']),
    ).toThrow(AuthorizationError);
  });
});
