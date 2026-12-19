import { DomainError } from '../authorization.js';

export interface FineContext {
  /** How many confirmed violations the vehicle already has. */
  previousConfirmed: number;
}

/** Strategy interface: each policy knows which violations it covers and how to price them. */
export interface FinePolicy {
  appliesTo(violationType: string): boolean;
  calculate(context: FineContext): number;
}

export class FixedFinePolicy implements FinePolicy {
  constructor(
    private readonly violationType: string,
    private readonly amount: number,
  ) {}

  appliesTo(violationType: string): boolean {
    return violationType === this.violationType;
  }

  calculate(): number {
    return this.amount;
  }
}

/** Decorator-style policy: multiplies another policy's fine for repeat offenders. */
export class RepeatOffenderPolicy implements FinePolicy {
  constructor(
    private readonly base: FinePolicy,
    private readonly threshold = 2,
    private readonly multiplier = 1.5,
  ) {}

  appliesTo(violationType: string): boolean {
    return this.base.appliesTo(violationType);
  }

  calculate(context: FineContext): number {
    const amount = this.base.calculate(context);
    return context.previousConfirmed >= this.threshold
      ? amount * this.multiplier
      : amount;
  }
}

/** Depends only on the FinePolicy interface, so new policies need no changes here (OCP/DIP). */
export class FineCalculator {
  constructor(private readonly policies: readonly FinePolicy[]) {}

  calculate(violationType: string, context: FineContext): number {
    const policy = this.policies.find((p) => p.appliesTo(violationType));
    if (!policy) {
      throw new DomainError(
        `No fine policy exists for "${violationType}".`,
        409,
      );
    }
    return policy.calculate(context);
  }
}
