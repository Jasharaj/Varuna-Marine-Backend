/**
 * Pool Entity - Domain Model
 * Represents a compliance pool for CB sharing between ships
 */

import { IPool, IPoolMember } from './types';
import { ValidationError, BusinessRuleViolationError } from './types';

export class Pool {
  private constructor(
    public readonly id: number | undefined,
    public readonly poolName: string | undefined,
    public readonly year: number,
    public readonly sumInitialCB: number,
    public readonly sumFinalCB: number,
    public readonly isValid: boolean,
    public readonly starterCompany: string | undefined,
    public readonly verifier: string | undefined,
    public readonly createdAt?: Date,
    public readonly updatedAt?: Date
  ) {
    this.validate();
  }

  /**
   * Create a new Pool instance
   */
  static create(data: IPool): Pool {
    return new Pool(
      data.id,
      data.poolName,
      data.year,
      data.sumInitialCB,
      data.sumFinalCB,
      data.isValid,
      data.starterCompany,
      data.verifier,
      data.createdAt,
      data.updatedAt
    );
  }

  /**
   * Create a new pool from members
   */
  static fromMembers(
    year: number,
    memberCBs: number[],
    poolName?: string,
    starterCompany?: string,
    verifier?: string
  ): Pool {
    const sumInitialCB = memberCBs.reduce((sum, cb) => sum + cb, 0);

    // Validate pool sum is non-negative
    if (sumInitialCB < 0) {
      throw new BusinessRuleViolationError(
        `Pool sum must be non-negative. Current sum: ${sumInitialCB}`
      );
    }

    return new Pool(
      undefined,
      poolName,
      year,
      sumInitialCB,
      sumInitialCB, // Initially, final sum equals initial sum
      true,
      starterCompany,
      verifier,
      new Date(),
      new Date()
    );
  }

  /**
   * Validate pool data
   */
  private validate(): void {
    if (this.year < 2025 || this.year > 2050) {
      throw new ValidationError('Year must be between 2025 and 2050');
    }

    // Sum of final CB must equal sum of initial CB (conservation of CB)
    const tolerance = 0.00001; // Small tolerance for floating point arithmetic
    if (Math.abs(this.sumFinalCB - this.sumInitialCB) > tolerance) {
      throw new ValidationError(
        'Sum of final CB must equal sum of initial CB (conservation principle)'
      );
    }
  }

  /**
   * Invalidate this pool
   */
  invalidate(reason: string): Pool {
    if (!this.isValid) {
      throw new BusinessRuleViolationError('Pool is already invalid');
    }

    console.log(`Invalidating pool: ${reason}`);

    return new Pool(
      this.id,
      this.poolName,
      this.year,
      this.sumInitialCB,
      this.sumFinalCB,
      false,
      this.starterCompany,
      this.verifier,
      this.createdAt,
      new Date()
    );
  }

  /**
   * Convert to plain object
   */
  toObject(): IPool {
    return {
      id: this.id,
      poolName: this.poolName,
      year: this.year,
      sumInitialCB: this.sumInitialCB,
      sumFinalCB: this.sumFinalCB,
      isValid: this.isValid,
      starterCompany: this.starterCompany,
      verifier: this.verifier,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}

/**
 * PoolMember Entity - Domain Model
 * Represents a ship's participation in a pool
 */
export class PoolMember {
  private constructor(
    public readonly id: number | undefined,
    public readonly poolId: number,
    public readonly shipId: string,
    public readonly cbBefore: number,
    public readonly cbAfter: number,
    public readonly allocationDelta: number,
    public readonly createdAt?: Date
  ) {
    this.validate();
  }

  /**
   * Create a new PoolMember instance
   */
  static create(data: IPoolMember): PoolMember {
    return new PoolMember(
      data.id,
      data.poolId,
      data.shipId,
      data.cbBefore,
      data.cbAfter,
      data.allocationDelta,
      data.createdAt
    );
  }

  /**
   * Create a new pool member with allocation
   */
  static withAllocation(poolId: number, shipId: string, cbBefore: number, cbAfter: number): PoolMember {
    const allocationDelta = cbAfter - cbBefore;

    return new PoolMember(undefined, poolId, shipId, cbBefore, cbAfter, allocationDelta, new Date());
  }

  /**
   * Validate pool member data
   */
  private validate(): void {
    if (!this.shipId || this.shipId.trim().length === 0) {
      throw new ValidationError('Ship ID is required');
    }

    // Validate allocation delta
    const expectedDelta = this.cbAfter - this.cbBefore;
    const tolerance = 0.00001;
    if (Math.abs(this.allocationDelta - expectedDelta) > tolerance) {
      throw new ValidationError('Allocation delta must equal cbAfter - cbBefore');
    }

    // Validate pooling rules
    this.validatePoolingRules();
  }

  /**
   * Validate pooling allocation rules
   */
  private validatePoolingRules(): void {
    // Rule 1: Deficit ship cannot exit with increased deficit
    if (this.cbBefore < 0 && this.cbAfter < this.cbBefore) {
      throw new BusinessRuleViolationError(
        `Ship ${this.shipId} has deficit that got worse: ${this.cbBefore} → ${this.cbAfter}`
      );
    }

    // Rule 2: Ship with positive/zero CB cannot exit with deficit
    if (this.cbBefore >= 0 && this.cbAfter < 0) {
      throw new BusinessRuleViolationError(
        `Ship ${this.shipId} cannot exit with deficit when it started with surplus/zero: ${this.cbBefore} → ${this.cbAfter}`
      );
    }
  }

  /**
   * Check if this member received surplus (positive delta)
   */
  receivedSurplus(): boolean {
    return this.allocationDelta > 0;
  }

  /**
   * Check if this member contributed surplus (negative delta)
   */
  contributedSurplus(): boolean {
    return this.allocationDelta < 0;
  }

  /**
   * Convert to plain object
   */
  toObject(): IPoolMember {
    return {
      id: this.id,
      poolId: this.poolId,
      shipId: this.shipId,
      cbBefore: this.cbBefore,
      cbAfter: this.cbAfter,
      allocationDelta: this.allocationDelta,
      createdAt: this.createdAt,
    };
  }
}
