/**
 * GetAdjustedComplianceBalance Use Case
 * Computes adjusted CB by including applied banking amounts
 */

import { ShipCompliance } from '../../domain/ShipCompliance';
import { BankEntry } from '../../domain/BankEntry';
import { IAdjustedComplianceBalance, NotFoundError } from '../../domain/types';
import { calculateAdjustedCB } from '../../../shared/formulas';

export interface GetAdjustedCBInput {
  shipId: string;
  year: number;
}

export interface IComplianceRepository {
  findByShipAndYear(shipId: string, year: number): Promise<ShipCompliance | null>;
}

export interface IBankingRepository {
  findByShipAndYear(shipId: string, year: number): Promise<BankEntry[]>;
}

export class GetAdjustedComplianceBalanceUseCase {
  constructor(
    private readonly complianceRepository: IComplianceRepository,
    private readonly bankingRepository: IBankingRepository
  ) {}

  async execute(input: GetAdjustedCBInput): Promise<IAdjustedComplianceBalance> {
    const { shipId, year } = input;

    // Get current compliance record
    const compliance = await this.complianceRepository.findByShipAndYear(shipId, year);

    if (!compliance) {
      throw new NotFoundError(`No compliance record found for ship ${shipId} in year ${year}`);
    }

    // Get all bank entries that were used/applied
    const bankEntries = await this.bankingRepository.findByShipAndYear(shipId, year);

    // Calculate total banked amount applied
    const bankedAmountsApplied = bankEntries
      .filter((entry) => entry.amountUsed > 0)
      .map((entry) => entry.amountUsed);

    const totalBankedApplied = bankedAmountsApplied.reduce((sum, amount) => sum + amount, 0);

    // Calculate adjusted CB
    const cbAdjusted = calculateAdjustedCB(compliance.cbGCO2eq, bankedAmountsApplied);

    // Check if compliant after adjustment
    const isCompliant = cbAdjusted >= 0;

    return {
      shipId,
      year,
      cbOriginal: compliance.cbGCO2eq,
      bankedAmountsApplied,
      totalBankedApplied,
      cbAdjusted,
      isCompliant,
    };
  }
}
