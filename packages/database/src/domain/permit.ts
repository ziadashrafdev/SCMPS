/**
 * Permit domain model.
 *
 * `Permit` is abstract: it defines WHAT every permit must be able to do
 * (abstraction), while `CampusPermit` and `VisitorPermit` decide HOW
 * (polymorphism). Callers can hold a `Permit[]` and call `isValid()` without
 * knowing the concrete type.
 */

/** Visitor permits always last 24 hours (mirrors VISITOR_PERMIT_DURATION_MS). */
const VISITOR_PERMIT_DURATION_MS = 24 * 60 * 60 * 1000;

export type PermitKind = 'CAMPUS' | 'VISITOR';

export abstract class Permit {
  constructor(
    protected readonly vehicleId: string,
    protected readonly startDate: Date,
    public readonly id?: string,
  ) {}

  abstract get type(): PermitKind;
  abstract get expiryDate(): Date;
  abstract isValid(now?: Date, zoneId?: string): boolean;

  getVehicleId(): string {
    return this.vehicleId;
  }

  getStartDate(): Date {
    return new Date(this.startDate);
  }

  /** Shared rule: the permit has started and has not expired yet. */
  protected isWithinPeriod(now: Date): boolean {
    return now >= this.startDate && now < this.expiryDate;
  }
}

/** Valid campus-wide until the date chosen by University Management. */
export class CampusPermit extends Permit {
  constructor(
    vehicleId: string,
    startDate: Date,
    private readonly approvedExpiry: Date,
    id?: string,
  ) {
    super(vehicleId, startDate, id);
  }

  get type(): PermitKind {
    return 'CAMPUS';
  }

  get expiryDate(): Date {
    return new Date(this.approvedExpiry);
  }

  isValid(now: Date = new Date()): boolean {
    return this.isWithinPeriod(now);
  }
}

/** Valid for exactly 24 hours and only inside the zone it was issued for. */
export class VisitorPermit extends Permit {
  constructor(
    vehicleId: string,
    startDate: Date,
    private readonly zoneId: string,
    id?: string,
  ) {
    super(vehicleId, startDate, id);
  }

  get type(): PermitKind {
    return 'VISITOR';
  }

  get expiryDate(): Date {
    return new Date(this.startDate.getTime() + VISITOR_PERMIT_DURATION_MS);
  }

  isValid(now: Date = new Date(), zoneId?: string): boolean {
    const zoneOk = zoneId === undefined || zoneId === this.zoneId;
    return zoneOk && this.isWithinPeriod(now);
  }
}
