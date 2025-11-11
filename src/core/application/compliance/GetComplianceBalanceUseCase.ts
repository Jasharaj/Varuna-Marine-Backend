/**
 * GetComplianceBalance Use Case
 * Retrieves compliance balance for a ship and year
 */

import { ShipCompliance } from '../../domain/ShipCompliance';
import { NotFoundError } from '../../domain/types';

export interface GetCBInput {
  shipId: string;
  year: number;
}

export interface IComplianceRepository {
  findByShipAndYear(shipId: string, year: number): Promise<ShipCompliance | null>;
}

export class GetComplianceBalanceUseCase {
  constructor(private readonly complianceRepository: IComplianceRepository) {}

  async execute(input: GetCBInput): Promise<ShipCompliance> {
    const { shipId, year } = input;

    const compliance = await this.complianceRepository.findByShipAndYear(shipId, year);

    if (!compliance) {
      throw new NotFoundError(`No compliance record found for ship ${shipId} in year ${year}`);
    }

    return compliance;
  }
}
