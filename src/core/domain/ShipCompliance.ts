/**
 * ShipCompliance Entity - Domain Model
 * Represents computed compliance balance for a ship
 */

import { IShipCompliance } from './types';
import { ValidationError, BusinessRuleViolationError } from './types';

export class ShipCompliance {
  private constructor(
    public readonly id: number | undefined,
    public readonly shipId: string,
    public readonly year: number,
    public readonly ghgIntensityActual: number,
    public readonly ghgIntensityTarget: number,
    public readonly energyInScopeMJ: number,
    public readonly cbGCO2eq: number,
    public readonly isVerified: boolean,
    public readonly createdAt?: Date,
    public readonly updatedAt?: Date
  ) {
    this.validate();
  }

  /**
   * Create a new ShipCompliance instance
   */
  static create(data: IShipCompliance): ShipCompliance {
    return new ShipCompliance(
      data.id,
      data.shipId,
      data.year,
      data.ghgIntensityActual,
      data.ghgIntensityTarget,
      data.energyInScopeMJ,
      data.cbGCO2eq,
      data.isVerified,
      data.createdAt,
      data.updatedAt
    );
  }

  /**
   * Validate ship compliance data
   */
  private validate(): void {
    if (!this.shipId || this.shipId.trim().length === 0) {
      throw new ValidationError('Ship ID is required');
    }

    if (this.year < 2025 || this.year > 2050) {
      throw new ValidationError('Year must be between 2025 and 2050');
    }

    if (this.ghgIntensityActual <= 0) {
      throw new ValidationError('Actual GHG intensity must be positive');
    }

    if (this.ghgIntensityTarget <= 0) {
      throw new ValidationError('Target GHG intensity must be positive');
    }

    if (this.energyInScopeMJ <= 0) {
      throw new ValidationError('Energy in scope must be positive');
    }
  }

  /**
   * Check if this is a surplus (positive CB)
   */
  isSurplus(): boolean {
    return this.cbGCO2eq > 0;
  }

  /**
   * Check if this is a deficit (negative CB)
   */
  isDeficit(): boolean {
    return this.cbGCO2eq < 0;
  }

  /**
   * Check if ship is compliant (actual <= target)
   */
  isCompliant(): boolean {
    return this.ghgIntensityActual <= this.ghgIntensityTarget;
  }

  /**
   * Check if CB can be banked (must be positive and verified)
   */
  canBank(): boolean {
    return this.isVerified && this.isSurplus();
  }

  /**
   * Verify this compliance record
   */
  verify(): ShipCompliance {
    if (this.isVerified) {
      throw new BusinessRuleViolationError('Compliance record is already verified');
    }

    return new ShipCompliance(
      this.id,
      this.shipId,
      this.year,
      this.ghgIntensityActual,
      this.ghgIntensityTarget,
      this.energyInScopeMJ,
      this.cbGCO2eq,
      true,
      this.createdAt,
      new Date()
    );
  }

  /**
   * Get absolute value of CB (for penalty calculation)
   */
  getAbsoluteCB(): number {
    return Math.abs(this.cbGCO2eq);
  }

  /**
   * Convert to plain object
   */
  toObject(): IShipCompliance {
    return {
      id: this.id,
      shipId: this.shipId,
      year: this.year,
      ghgIntensityActual: this.ghgIntensityActual,
      ghgIntensityTarget: this.ghgIntensityTarget,
      energyInScopeMJ: this.energyInScopeMJ,
      cbGCO2eq: this.cbGCO2eq,
      isVerified: this.isVerified,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
