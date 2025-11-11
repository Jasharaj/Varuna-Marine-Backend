/**
 * BankSurplus Use Case
 * Banks positive compliance balance for future use
 * Only verified surplus can be banked
 */

import { ShipCompliance } from '../../domain/ShipCompliance';
import { BankEntry } from '../../domain/BankEntry';
import { IBankingResult, NotFoundError, BusinessRuleViolationError } from '../../domain/types';

export interface BankSurplusInput {
  shipId: string;
  year: number;
}

export interface IComplianceRepository {
  findByShipAndYear(shipId: string, year: number): Promise<ShipCompliance | null>;
  update(compliance: ShipCompliance): Promise<ShipCompliance>;
}

export interface IBankingRepository {
  save(bankEntry: BankEntry): Promise<BankEntry>;
}

export class BankSurplusUseCase {
  constructor(
    private readonly complianceRepository: IComplianceRepository,
    private readonly bankingRepository: IBankingRepository
  ) {}

  async execute(input: BankSurplusInput): Promise<IBankingResult> {
    const { shipId, year } = input;

    // Get compliance record
    const compliance = await this.complianceRepository.findByShipAndYear(shipId, year);

    if (!compliance) {
      throw new NotFoundError(`No compliance record found for ship ${shipId} in year ${year}`);
    }

    // Verify can bank (must be verified and have surplus)
    if (!compliance.canBank()) {
      throw new BusinessRuleViolationError(
        `Cannot bank compliance balance. Must be verified and have positive CB. Current CB: ${compliance.cbGCO2eq}`
      );
    }

    // Create bank entry
    const bankEntry = BankEntry.fromSurplus(shipId, year, compliance.cbGCO2eq);

    // Save bank entry
    const savedBankEntry = await this.bankingRepository.save(bankEntry);

    return {
      success: true,
      message: `Successfully banked ${compliance.cbGCO2eq} gCO2eq for ship ${shipId}`,
      bankEntry: savedBankEntry,
      cbBefore: compliance.cbGCO2eq,
      cbAfter: 0, // After banking, CB is effectively zero for this period
    };
  }
}
