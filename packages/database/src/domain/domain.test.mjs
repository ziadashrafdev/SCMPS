import { describe, expect, test } from '@jest/globals';

import {
  CampusPermit,
  FineCalculator,
  FixedFinePolicy,
  PermitRequest,
  RepeatOffenderPolicy,
  VisitorPermit,
} from '../../dist/domain/index.js';

const HOUR = 60 * 60 * 1000;
const start = new Date('2026-01-01T12:00:00.000Z');

describe('Permit polymorphism', () => {
  test('AT-15 visitor permit is active for exactly 24 hours', () => {
    const permit = new VisitorPermit('v-1', start, 'zone-a');
    expect(permit.expiryDate.getTime() - start.getTime()).toBe(24 * HOUR);
  });

  test('AT-19 expired or wrong-zone visitor permit is not valid', () => {
    const permit = new VisitorPermit('v-1', start, 'zone-a');
    const inside = new Date(start.getTime() + HOUR);
    const after = new Date(start.getTime() + 25 * HOUR);

    expect(permit.isValid(inside, 'zone-a')).toBe(true);
    expect(permit.isValid(inside, 'zone-b')).toBe(false);
    expect(permit.isValid(after, 'zone-a')).toBe(false);
  });

  test('AT-10 campus permit is active until its expiry date', () => {
    const expiry = new Date('2026-06-01T00:00:00.000Z');
    const permit = new CampusPermit('v-1', start, expiry);

    expect(permit.isValid(new Date('2026-03-01T00:00:00.000Z'))).toBe(true);
    expect(permit.isValid(new Date('2026-06-01T00:00:00.000Z'))).toBe(false);
  });

  test('a Permit[] can be checked without knowing the concrete type', () => {
    const now = new Date(start.getTime() + HOUR);
    const permits = [
      new CampusPermit('v-1', start, new Date(start.getTime() + 48 * HOUR)),
      new VisitorPermit('v-2', start, 'zone-a'),
    ];
    expect(permits.map((p) => p.isValid(now)).join()).toBe('true,true');
    expect(permits.map((p) => p.type).join()).toBe('CAMPUS,VISITOR');
  });
});

describe('PermitRequest encapsulation', () => {
  test('AT-08 approving a pending request produces a campus permit', () => {
    const request = new PermitRequest('r-1', 'v-1');
    const permit = request.approve(new Date(start.getTime() + 48 * HOUR), start);

    expect(request.getStatus()).toBe('APPROVED');
    expect(permit).toBeInstanceOf(CampusPermit);
  });

  test('AT-10 approval rejects a past expiry date', () => {
    const request = new PermitRequest('r-1', 'v-1');
    expect(() => request.approve(new Date(start.getTime() - HOUR), start)).toThrow(
      'Permit expiry date must be in the future.',
    );
    expect(request.getStatus()).toBe('PENDING');
  });

  test('AT-09 rejection needs a reason and stores it', () => {
    const request = new PermitRequest('r-1', 'v-1');
    expect(() => request.reject('   ')).toThrow('A rejection reason is required.');
    request.reject(' Incomplete documents ');
    expect(request.getStatus()).toBe('REJECTED');
    expect(request.getRejectionReason()).toBe('Incomplete documents');
  });

  test('a reviewed request cannot be reviewed again', () => {
    const request = new PermitRequest('r-1', 'v-1');
    request.reject('No');
    expect(() => request.approve(new Date(start.getTime() + HOUR), start)).toThrow(
      'Permit request is not pending.',
    );
  });
});

describe('FinePolicy strategy', () => {
  const noPermit = new FixedFinePolicy('No Permit', 200);
  const wrongZone = new FixedFinePolicy('Wrong Zone', 100);

  test('picks the policy that matches the violation type', () => {
    const calculator = new FineCalculator([noPermit, wrongZone]);
    expect(calculator.calculate('Wrong Zone', { previousConfirmed: 0 })).toBe(100);
  });

  test('AT-21 a No permit violation costs 200 EGP', () => {
    const calculator = new FineCalculator([noPermit, wrongZone]);
    expect(calculator.calculate('No Permit', { previousConfirmed: 0 })).toBe(200);
  });

  test('throws when no policy covers the violation type', () => {
    const calculator = new FineCalculator([noPermit]);
    expect(() => calculator.calculate('Littering', { previousConfirmed: 0 })).toThrow(
      'No fine policy exists for "Littering".',
    );
  });

  test('repeat offenders pay more without changing the calculator', () => {
    const calculator = new FineCalculator([new RepeatOffenderPolicy(noPermit)]);
    expect(calculator.calculate('No Permit', { previousConfirmed: 0 })).toBe(200);
    expect(calculator.calculate('No Permit', { previousConfirmed: 2 })).toBe(300);
  });
});
