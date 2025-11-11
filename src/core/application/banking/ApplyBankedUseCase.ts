/**
 * ApplyBanked Use Case
 * Applies banked surplus to a deficit compliance balance
 */

import { ShipCompliance } from '../../domain/ShipCompliance';
import { BankEntry } from '../../domain/BankEntry';
import { IBankingResult, NotFoundError, BusinessRuleViolationError } from '../../domain/types';

export interface ApplyBankedInput {
  shipId: string;
  year: number;
  amountToApply: number;
  sourceBankEntryId: number; // Which bank entry to use
}

export interface IComplianceRepository {
  findByShipAndYear(shipId: string, year: number): Promise<ShipCompliance | null>;
}

export interface IBankingRepository {
  findById(id: number): Promise<BankEntry | null>;
  update(bankEntry: BankEntry): Promise<BankEntry>;
  findAvailableByShip(shipId: string): Promise<BankEntry[]>;
}

export class ApplyBankedUseCase {
  constructor(
    private readonly complianceRepository: IComplianceRepository,
    private readonly bankingRepository: IBankingRepository
  ) {}

  async execute(input: ApplyBankedInput): Promise<IBankingResult> {
    const { shipId, year, amountToApply, sourceBankEntryId } = input;

    // Validate amount
    if (amountToApply <= 0) {
      throw new BusinessRuleViolationError('Amount to apply must be positive');
    }

    // Get compliance record
    const compliance = await this.complianceRepository.findByShipAndYear(shipId, year);

    if (!compliance) {
      throw new NotFoundError(`No compliance record found for ship ${shipId} in year ${year}`);
    }

    // Get bank entry
    const bankEntry = await this.bankingRepository.findById(sourceBankEntryId);

    if (!bankEntry) {
      throw new NotFoundError(`Bank entry with ID ${sourceBankEntryId} not found`);
    }

    // Verify bank entry belongs to this ship
    if (bankEntry.shipId !== shipId) {
      throw new BusinessRuleViolationError(
        `Bank entry ${sourceBankEntryId} does not belong to ship ${shipId}`
      );
    }

    // Apply amount from bank entry
    const updatedBankEntry = bankEntry.applyAmount(amountToApply);

    // Save updated bank entry
    const savedBankEntry = await this.bankingRepository.update(updatedBankEntry);

    // Calculate new CB after application
    const cbBefore = compliance.cbGCO2eq;
    const cbAfter = cbBefore + amountToApply;

    return {
      success: true,
      message: `Successfully applied ${amountToApply} gCO2eq from banked surplus`,
      bankEntry: savedBankEntry,
      cbBefore,
      cbAfter,
    };
  }
}
