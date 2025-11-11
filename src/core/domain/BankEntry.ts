/**
 * BankEntry Entity - Domain Model
 * Represents banked surplus that can be applied to future deficits
 */

import { IBankEntry, BankEntryStatus } from './types';
import { ValidationError, BusinessRuleViolationError } from './types';

export class BankEntry {
  private constructor(
    public readonly id: number | undefined,
    public readonly shipId: string,
    public readonly year: number,
    public readonly amountGCO2eq: number,
    public readonly amountUsed: number,
    public readonly amountAvailable: number,
    public readonly status: BankEntryStatus,
    public readonly createdAt?: Date,
    public readonly updatedAt?: Date
  ) {
    this.validate();
  }

  /**
   * Create a new BankEntry instance
   */
  static create(data: IBankEntry): BankEntry {
    return new BankEntry(
      data.id,
      data.shipId,
      data.year,
      data.amountGCO2eq,
      data.amountUsed,
      data.amountAvailable,
      data.status,
      data.createdAt,
      data.updatedAt
    );
  }

  /**
   * Create a new bank entry from surplus CB
   */
  static fromSurplus(shipId: string, year: number, surplusAmount: number): BankEntry {
    if (surplusAmount <= 0) {
      throw new BusinessRuleViolationError('Can only bank positive surplus amounts');
    }

    return new BankEntry(
      undefined,
      shipId,
      year,
      surplusAmount,
      0,
      surplusAmount,
      BankEntryStatus.ACTIVE,
      new Date(),
      new Date()
    );
  }

  /**
   * Validate bank entry data
   */
  private validate(): void {
    if (!this.shipId || this.shipId.trim().length === 0) {
      throw new ValidationError('Ship ID is required');
    }

    if (this.year < 2025 || this.year > 2050) {
      throw new ValidationError('Year must be between 2025 and 2050');
    }

    if (this.amountGCO2eq <= 0) {
      throw new ValidationError('Banked amount must be positive');
    }

    if (this.amountUsed < 0) {
      throw new ValidationError('Amount used cannot be negative');
    }

    if (this.amountAvailable < 0) {
      throw new ValidationError('Amount available cannot be negative');
    }

    if (this.amountUsed + this.amountAvailable !== this.amountGCO2eq) {
      throw new ValidationError('Amount used + available must equal total banked amount');
    }
  }

  /**
   * Check if this entry has available surplus to apply
   */
  hasAvailableAmount(): boolean {
    return this.status === BankEntryStatus.ACTIVE && this.amountAvailable > 0;
  }

  /**
   * Apply a portion of banked surplus to a deficit
   */
  applyAmount(amountToApply: number): BankEntry {
    if (!this.hasAvailableAmount()) {
      throw new BusinessRuleViolationError('No available amount to apply');
    }

    if (amountToApply <= 0) {
      throw new ValidationError('Amount to apply must be positive');
    }

    if (amountToApply > this.amountAvailable) {
      throw new BusinessRuleViolationError(
        `Cannot apply ${amountToApply}, only ${this.amountAvailable} available`
      );
    }

    const newAmountUsed = this.amountUsed + amountToApply;
    const newAmountAvailable = this.amountAvailable - amountToApply;
    const newStatus =
      newAmountAvailable === 0 ? BankEntryStatus.FULLY_USED : BankEntryStatus.ACTIVE;

    return new BankEntry(
      this.id,
      this.shipId,
      this.year,
      this.amountGCO2eq,
      newAmountUsed,
      newAmountAvailable,
      newStatus,
      this.createdAt,
      new Date()
    );
  }

  /**
   * Cancel this bank entry
   */
  cancel(): BankEntry {
    if (this.status === BankEntryStatus.CANCELLED) {
      throw new BusinessRuleViolationError('Bank entry is already cancelled');
    }

    if (this.amountUsed > 0) {
      throw new BusinessRuleViolationError('Cannot cancel bank entry that has been partially used');
    }

    return new BankEntry(
      this.id,
      this.shipId,
      this.year,
      this.amountGCO2eq,
      this.amountUsed,
      0,
      BankEntryStatus.CANCELLED,
      this.createdAt,
      new Date()
    );
  }

  /**
   * Convert to plain object
   */
  toObject(): IBankEntry {
    return {
      id: this.id,
      shipId: this.shipId,
      year: this.year,
      amountGCO2eq: this.amountGCO2eq,
      amountUsed: this.amountUsed,
      amountAvailable: this.amountAvailable,
      status: this.status,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
