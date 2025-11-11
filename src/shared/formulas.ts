/**
 * FuelEU Maritime Core Calculation Formulas
 * Based on Annex I & Annex IV of EU Regulation 2023/1805
 */

import { ENERGY_CONVERSION, PRECISION } from './constants';

/**
 * Fixed precision rounding for calculations
 * Uses 5 decimal places as per specification
 */
export function roundToPrecision(value: number, decimals: number = PRECISION.DECIMAL_PLACES): number {
  const multiplier = Math.pow(10, decimals);
  return Math.round(value * multiplier) / multiplier;
}

/**
 * Calculate Energy in Scope (MJ)
 * Formula: Energy_in_scope = Fuel_consumption (tonnes) × LCV (MJ/tonne)
 * 
 * @param fuelConsumptionTonnes - Fuel consumption in tonnes
 * @param lcvMJPerTonne - Lower Calorific Value (default: 41,000 MJ/t)
 * @returns Energy in scope in MJ
 */
export function calculateEnergyInScope(
  fuelConsumptionTonnes: number,
  lcvMJPerTonne: number = ENERGY_CONVERSION.LOWER_CALORIFIC_VALUE_MJ_PER_TONNE
): number {
  return fuelConsumptionTonnes * lcvMJPerTonne;
}

/**
 * Calculate Compliance Balance (CB)
 * Formula: CB = (GHGIE_target - GHGIE_actual) × Energy_in_scope
 * 
 * Positive CB = Surplus (ship performed better than target)
 * Negative CB = Deficit (ship performed worse than target)
 * 
 * @param targetGHGIntensity - Target GHG intensity in gCO2eq/MJ
 * @param actualGHGIntensity - Actual GHG intensity in gCO2eq/MJ
 * @param energyInScopeMJ - Energy in scope in MJ
 * @returns Compliance Balance in gCO2eq
 */
export function calculateComplianceBalance(
  targetGHGIntensity: number,
  actualGHGIntensity: number,
  energyInScopeMJ: number
): number {
  const cb = (targetGHGIntensity - actualGHGIntensity) * energyInScopeMJ;
  return roundToPrecision(cb);
}

/**
 * Calculate percentage difference between comparison and baseline
 * Formula: percentDiff = ((comparison / baseline) - 1) × 100
 * 
 * @param comparisonValue - Comparison GHG intensity
 * @param baselineValue - Baseline GHG intensity
 * @returns Percentage difference
 */
export function calculatePercentDifference(
  comparisonValue: number,
  baselineValue: number
): number {
  if (baselineValue === 0) {
    throw new Error('Baseline value cannot be zero');
  }
  const percentDiff = ((comparisonValue / baselineValue) - 1) * 100;
  return roundToPrecision(percentDiff);
}

/**
 * Calculate penalty for deficit compliance balance
 * Formula: Penalty = abs(CB) / (GHGIE_actual × LCV) × Penalty_Factor
 * 
 * Note: Penalty is only applied if CB < 0 (deficit)
 * 
 * @param complianceBalanceGCO2eq - Compliance balance in gCO2eq (should be negative)
 * @param actualGHGIntensity - Actual GHG intensity in gCO2eq/MJ
 * @param penaltyFactor - Penalty factor for the year (e.g., 2400 for 2025-2029)
 * @returns Penalty amount in EUR (rounded to nearest integer)
 */
export function calculatePenalty(
  complianceBalanceGCO2eq: number,
  actualGHGIntensity: number,
  penaltyFactor: number
): number {
  // Only calculate penalty for deficits
  if (complianceBalanceGCO2eq >= 0) {
    return 0;
  }

  const penalty =
    Math.abs(complianceBalanceGCO2eq) /
    (actualGHGIntensity * ENERGY_CONVERSION.LOWER_CALORIFIC_VALUE_MJ_PER_TONNE) *
    penaltyFactor;

  // Round to nearest integer as per specification
  return Math.round(penalty);
}

/**
 * Check if a route/ship is compliant with the target
 * 
 * @param actualGHGIntensity - Actual GHG intensity in gCO2eq/MJ
 * @param targetGHGIntensity - Target GHG intensity in gCO2eq/MJ
 * @returns true if compliant (actual <= target)
 */
export function isCompliant(actualGHGIntensity: number, targetGHGIntensity: number): boolean {
  return actualGHGIntensity <= targetGHGIntensity;
}

/**
 * Calculate adjusted compliance balance after banking
 * Formula: ACB = CB_current + Sum(banked_amounts_applied)
 * 
 * @param currentCB - Current year compliance balance
 * @param bankedAmountsApplied - Array of banked amounts applied
 * @returns Adjusted compliance balance
 */
export function calculateAdjustedCB(
  currentCB: number,
  bankedAmountsApplied: number[]
): number {
  const totalBanked = bankedAmountsApplied.reduce((sum, amount) => sum + amount, 0);
  return roundToPrecision(currentCB + totalBanked);
}

/**
 * Validate pooling requirements
 * Checks if sum of initial CBs is non-negative
 * 
 * @param initialCBs - Array of initial compliance balances
 * @returns true if sum >= 0
 */
export function validatePoolSum(initialCBs: number[]): boolean {
  const sum = initialCBs.reduce((total, cb) => total + cb, 0);
  return sum >= 0;
}

/**
 * Validate pool allocation rules
 * 1. Deficit ship cannot exit with increased deficit
 * 2. Ship with positive/zero CB cannot exit with deficit
 * 
 * @param cbBefore - Compliance balance before pooling
 * @param cbAfter - Compliance balance after pooling
 * @returns true if allocation is valid
 */
export function validatePoolAllocation(cbBefore: number, cbAfter: number): boolean {
  // Rule 1: Deficit ship cannot exit worse
  if (cbBefore < 0 && cbAfter < cbBefore) {
    return false;
  }

  // Rule 2: Positive/zero CB cannot exit with deficit
  if (cbBefore >= 0 && cbAfter < 0) {
    return false;
  }

  return true;
}

/**
 * Greedy allocation algorithm for pooling
 * Transfers surplus from ships with positive CB to ships with deficit
 * 
 * @param members - Array of pool members with their initial CBs
 * @returns Array of members with allocated CBs
 */
export interface PoolMember {
  shipId: string;
  cbBefore: number;
  cbAfter: number;
}

export function allocatePoolCB(members: PoolMember[]): PoolMember[] {
  // Sort members by CB descending (surplus ships first)
  const sorted = [...members].sort((a, b) => b.cbBefore - a.cbBefore);

  // Initialize cbAfter with cbBefore
  const result = sorted.map((m) => ({ ...m, cbAfter: m.cbBefore }));

  // Separate surplus and deficit ships
  let surplusIdx = 0;
  let deficitIdx = result.length - 1;

  // Transfer surplus to deficits
  while (surplusIdx < deficitIdx) {
    const surplus = result[surplusIdx];
    const deficit = result[deficitIdx];

    if (surplus && deficit && surplus.cbAfter > 0 && deficit.cbAfter < 0) {
      // Calculate transfer amount
      const transferAmount = Math.min(surplus.cbAfter, Math.abs(deficit.cbAfter));

      // Apply transfer
      surplus.cbAfter -= transferAmount;
      deficit.cbAfter += transferAmount;

      // Move to next ship if current one is exhausted
      if (surplus.cbAfter === 0) surplusIdx++;
      if (deficit.cbAfter === 0) deficitIdx--;
    } else {
      // Move indices if no transfer possible
      if (surplus && surplus.cbAfter <= 0) surplusIdx++;
      if (deficit && deficit.cbAfter >= 0) deficitIdx--;
    }
  }

  return result;
}
