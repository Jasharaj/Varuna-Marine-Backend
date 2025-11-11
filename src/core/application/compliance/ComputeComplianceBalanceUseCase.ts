/**
 * ComputeComplianceBalance Use Case
 * Computes the compliance balance for a ship for a given year
 * Stores the result in the repository
 */

import { ShipCompliance } from '../../domain/ShipCompliance';
import { IComplianceBalanceResult } from '../../domain/types';
import {
  calculateEnergyInScope,
  calculateComplianceBalance,
  calculatePenalty,
} from '../../../shared/formulas';
import { getTargetGHGIntensity, getPenaltyFactor } from '../../../shared/constants';

export interface ComputeCBInput {
  shipId: string;
  year: number;
  ghgIntensityActual: number;
  fuelConsumptionTonnes: number;
}

export interface IComplianceRepository {
  save(compliance: ShipCompliance): Promise<ShipCompliance>;
  findByShipAndYear(shipId: string, year: number): Promise<ShipCompliance | null>;
}

export class ComputeComplianceBalanceUseCase {
  constructor(private readonly complianceRepository: IComplianceRepository) {}

  async execute(input: ComputeCBInput): Promise<IComplianceBalanceResult> {
    const { shipId, year, ghgIntensityActual, fuelConsumptionTonnes } = input;

    // Get target GHG intensity for the year
    const ghgIntensityTarget = getTargetGHGIntensity(year);

    // Calculate energy in scope
    const energyInScopeMJ = calculateEnergyInScope(fuelConsumptionTonnes);

    // Calculate compliance balance
    const cbGCO2eq = calculateComplianceBalance(
      ghgIntensityTarget,
      ghgIntensityActual,
      energyInScopeMJ
    );

    // Create compliance record
    const compliance = ShipCompliance.create({
      shipId,
      year,
      ghgIntensityActual,
      ghgIntensityTarget,
      energyInScopeMJ,
      cbGCO2eq,
      isVerified: false,
    });

    // Save to repository
    const savedCompliance = await this.complianceRepository.save(compliance);

    // Calculate penalty if deficit
    let penalty: number | undefined = undefined;
    if (savedCompliance.isDeficit()) {
      const penaltyFactor = getPenaltyFactor(year);
      penalty = calculatePenalty(cbGCO2eq, ghgIntensityActual, penaltyFactor);
    }

    // Return result
    return {
      shipId,
      year,
      ghgIntensityActual,
      ghgIntensityTarget,
      energyInScopeMJ,
      cbGCO2eq,
      isSurplus: savedCompliance.isSurplus(),
      isDeficit: savedCompliance.isDeficit(),
      penalty,
    };
  }
}
