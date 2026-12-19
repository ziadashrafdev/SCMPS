import { DomainError } from '../authorization.js';
import { CampusPermit } from './permit.js';

export type PermitRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

/**
 * Encapsulation: `status` and `rejectionReason` are private. The only way to
 * change them is approve() / reject(), which enforce the business rules.
 */
export class PermitRequest {
  private status: PermitRequestStatus = 'PENDING';
  private rejectionReason: string | null = null;

  constructor(
    public readonly id: string,
    public readonly vehicleId: string,
  ) {}

  /** Rebuilds a request from a database row without bypassing the rules. */
  static fromRow(row: {
    id: string;
    vehicleId: string;
    status: PermitRequestStatus;
    rejectionReason?: string | null;
  }): PermitRequest {
    const request = new PermitRequest(row.id, row.vehicleId);
    request.status = row.status;
    request.rejectionReason = row.rejectionReason ?? null;
    return request;
  }

  getStatus(): PermitRequestStatus {
    return this.status;
  }

  getRejectionReason(): string | null {
    return this.rejectionReason;
  }

  /** Approves the request and returns the campus permit it produces. */
  approve(expiryDate: Date, now: Date = new Date()): CampusPermit {
    this.assertPending();
    if (Number.isNaN(expiryDate.getTime()) || expiryDate <= now) {
      throw new DomainError('Permit expiry date must be in the future.', 400);
    }
    this.status = 'APPROVED';
    return new CampusPermit(this.vehicleId, now, expiryDate);
  }

  reject(reason: string): void {
    this.assertPending();
    if (!reason.trim()) {
      throw new DomainError('A rejection reason is required.', 400);
    }
    this.status = 'REJECTED';
    this.rejectionReason = reason.trim();
  }

  private assertPending(): void {
    if (this.status !== 'PENDING') {
      throw new DomainError('Permit request is not pending.', 409);
    }
  }
}
