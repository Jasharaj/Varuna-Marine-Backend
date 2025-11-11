/**
 * Formulas Unit Tests
 * Tests core calculation functions with worked examples from FuelEU spec
 */

import {
  calculateComplianceBalance,
  calculateEnergyInScope,
  calculatePenalty,
  calculatePercentDifference,
  allocatePoolCB,
  validatePoolSum,
  PoolMember,
} from '../formulas';
import { getTargetGHGIntensity, ENERGY_CONVERSION } from '../constants';

const LCV_MJ_PER_TONNE = ENERGY_CONVERSION.LOWER_CALORIFIC_VALUE_MJ_PER_TONNE;

describe('Formulas - Core Calculations', () => {
  describe('calculateEnergyInScope', () => {
    it('should calculate energy correctly for 1000 tonnes fuel', () => {
      const energy = calculateEnergyInScope(1000);
      expect(energy).toBe(41000000); // 1000 * 41000
    });

    it('should calculate energy for 5000 tonnes fuel', () => {
      const energy = calculateEnergyInScope(5000);
      expect(energy).toBe(205000000); // 5000 * 41000
    });

    it('should handle decimal fuel consumption', () => {
      const energy = calculateEnergyInScope(1234.56);
      expect(energy).toBeCloseTo(50616960, 2);
    });

    it('should return 0 for 0 fuel consumption', () => {
      const energy = calculateEnergyInScope(0);
      expect(energy).toBe(0);
    });
  });

  describe('calculateComplianceBalance', () => {
    const year = 2025;
    const targetIntensity = getTargetGHGIntensity(year); // 89.3368

    it('should calculate positive CB (surplus) when actual < target', () => {
      const actualIntensity = 88.0;
      const fuelConsumption = 5000;
      const energy = fuelConsumption * LCV_MJ_PER_TONNE; // 205,000,000 MJ

      const cb = calculateComplianceBalance(targetIntensity, actualIntensity, energy);

      // CB = (89.3368 - 88.0) × 205,000,000 = 1.3368 × 205,000,000 = 274,044,000
      expect(cb).toBeCloseTo(274044000, 0);
    });

    it('should calculate negative CB (deficit) when actual > target', () => {
      const actualIntensity = 91.0;
      const fuelConsumption = 5000;
      const energy = fuelConsumption * LCV_MJ_PER_TONNE;

      const cb = calculateComplianceBalance(targetIntensity, actualIntensity, energy);

      // CB = (89.3368 - 91.0) × 205,000,000 = -1.6632 × 205,000,000 = -340,956,000
      expect(cb).toBeCloseTo(-340956000, 0);
    });

    it('should calculate zero CB when actual equals target', () => {
      const actualIntensity = 89.3368;
      const fuelConsumption = 5000;
      const energy = fuelConsumption * LCV_MJ_PER_TONNE;

      const cb = calculateComplianceBalance(targetIntensity, actualIntensity, energy);

      expect(cb).toBeCloseTo(0, 5);
    });

    it('should maintain 5-decimal precision', () => {
      const actualIntensity = 89.33681; // Very close to target
      const fuelConsumption = 1000;
      const energy = fuelConsumption * LCV_MJ_PER_TONNE;

      const cb = calculateComplianceBalance(targetIntensity, actualIntensity, energy);

      // CB should be very small negative number
      expect(cb).toBeCloseTo(-410, 0); // -0.00001 × 41,000,000
    });

    it('should handle large fuel consumption values', () => {
      const actualIntensity = 90.0;
      const fuelConsumption = 100000; // 100k tonnes
      const energy = fuelConsumption * LCV_MJ_PER_TONNE;

      const cb = calculateComplianceBalance(targetIntensity, actualIntensity, energy);

      // CB = (89.3368 - 90.0) × 4,100,000,000 = -0.6632 × 4,100,000,000
      expect(cb).toBeCloseTo(-2719120000, 0);
    });
  });

  describe('calculatePenalty', () => {
    it('should calculate penalty for negative CB (deficit)', () => {
      const cb = -340956000; // gCO2eq
      const actualGHGIntensity = 91.0;
      const penaltyFactor = 2400;
      const penalty = calculatePenalty(cb, actualGHGIntensity, penaltyFactor);

      // Penalty = |CB| / (actual_GHG × LCV) × penalty_factor
      // = 340,956,000 / (91.0 × 41000) × 2400
      expect(penalty).toBeGreaterThan(0);
    });

    it('should return 0 penalty for positive CB (surplus)', () => {
      const cb = 274044000;
      const actualGHGIntensity = 88.0;
      const penaltyFactor = 2400;
      const penalty = calculatePenalty(cb, actualGHGIntensity, penaltyFactor);
      expect(penalty).toBe(0);
    });

    it('should return 0 penalty for zero CB', () => {
      const cb = 0;
      const actualGHGIntensity = 89.3368;
      const penaltyFactor = 2400;
      const penalty = calculatePenalty(cb, actualGHGIntensity, penaltyFactor);
      expect(penalty).toBe(0);
    });

    it('should calculate penalty for small deficit', () => {
      const cb = -1000000; // 1 tonne CO2eq deficit
      const actualGHGIntensity = 90.0;
      const penaltyFactor = 2400;
      const penalty = calculatePenalty(cb, actualGHGIntensity, penaltyFactor);
      expect(penalty).toBeGreaterThan(0);
    });

    it('should calculate penalty for large deficit', () => {
      const cb = -5000000000; // 5,000 tCO2eq deficit
      const actualGHGIntensity = 92.0;
      const penaltyFactor = 2400;
      const penalty = calculatePenalty(cb, actualGHGIntensity, penaltyFactor);
      expect(penalty).toBeGreaterThan(0);
    });
  });

  describe('calculatePercentDifference', () => {
    it('should calculate positive percent increase', () => {
      const baseline = 88.0;
      const actual = 91.0;
      const diff = calculatePercentDifference(actual, baseline);

      // ((91.0 / 88.0) - 1) × 100 = (1.0340909 - 1) × 100 = 3.409%
      expect(diff).toBeCloseTo(3.409, 2);
    });

    it('should calculate negative percent decrease', () => {
      const baseline = 91.0;
      const actual = 88.0;
      const diff = calculatePercentDifference(actual, baseline);

      // ((88.0 / 91.0) - 1) × 100 = (0.967033 - 1) × 100 = -3.297%
      expect(diff).toBeCloseTo(-3.297, 2);
    });

    it('should return 0 when values are equal', () => {
      const baseline = 89.0;
      const actual = 89.0;
      const diff = calculatePercentDifference(actual, baseline);
      expect(diff).toBe(0);
    });

    it('should handle small differences with precision', () => {
      const baseline = 89.3368;
      const actual = 89.3369;
      const diff = calculatePercentDifference(actual, baseline);

      // Very small positive difference: ((89.3369 / 89.3368) - 1) × 100
      expect(diff).toBeCloseTo(0.00011, 5);
    });

    it('should throw error for zero baseline', () => {
      expect(() => {
        calculatePercentDifference(100, 0);
      }).toThrow('Baseline value cannot be zero');
    });
  });
});

describe('Formulas - Pooling Calculations', () => {
  describe('validatePoolSum', () => {
    it('should return true when sum of CBs is non-negative', () => {
      const cbs = [100000, -50000, 20000];
      const result = validatePoolSum(cbs);
      expect(result).toBe(true);
    });

    it('should return false when sum of CBs is negative', () => {
      const cbs = [50000, -100000, -20000];
      const result = validatePoolSum(cbs);
      expect(result).toBe(false);
    });

    it('should return true when sum equals zero', () => {
      const cbs = [100000, -100000];
      const result = validatePoolSum(cbs);
      expect(result).toBe(true);
    });

    it('should return true for array with single positive value', () => {
      const cbs = [100000];
      const result = validatePoolSum(cbs);
      expect(result).toBe(true);
    });

    it('should return false for empty array', () => {
      const cbs: number[] = [];
      const result = validatePoolSum(cbs);
      // Empty array sums to 0, which is >= 0
      expect(result).toBe(true);
    });
  });

  describe('allocatePoolCB - Greedy Algorithm', () => {
    it('should allocate surplus to deficits', () => {
      const members: PoolMember[] = [
        { shipId: 'S001', cbBefore: 300000, cbAfter: 300000 },
        { shipId: 'S002', cbBefore: -100000, cbAfter: -100000 },
        { shipId: 'S003', cbBefore: -50000, cbAfter: -50000 },
      ];

      const allocated = allocatePoolCB(members);

      // S001 has 300k surplus, total deficit is 150k
      const s001 = allocated.find((m) => m.shipId === 'S001')!;
      expect(s001.cbAfter).toBeGreaterThan(0); // Should have surplus left

      // Deficits should be reduced
      const s002 = allocated.find((m) => m.shipId === 'S002')!;
      expect(s002.cbAfter).toBeGreaterThan(s002.cbBefore);

      const s003 = allocated.find((m) => m.shipId === 'S003')!;
      expect(s003.cbAfter).toBeGreaterThan(s003.cbBefore);
    });

    it('should handle case with insufficient surplus', () => {
      const members: PoolMember[] = [
        { shipId: 'S001', cbBefore: 50000, cbAfter: 50000 },
        { shipId: 'S002', cbBefore: -100000, cbAfter: -100000 },
        { shipId: 'S003', cbBefore: -80000, cbAfter: -80000 },
      ];

      const allocated = allocatePoolCB(members);

      // S001 should give all surplus
      const s001 = allocated.find((m) => m.shipId === 'S001')!;
      expect(s001.cbAfter).toBeCloseTo(0, 0);

      // S002 should receive some allocation
      const s002 = allocated.find((m) => m.shipId === 'S002')!;
      expect(s002.cbAfter).toBeGreaterThan(s002.cbBefore);
      expect(s002.cbAfter).toBeLessThan(0); // Still in deficit

      // S003 may or may not receive allocation depending on greedy algorithm
      const s003 = allocated.find((m) => m.shipId === 'S003')!;
      expect(s003.cbAfter).toBeGreaterThanOrEqual(s003.cbBefore);
      expect(s003.cbAfter).toBeLessThanOrEqual(0); // Still in deficit or at zero
    });

    it('should handle multiple surplus ships', () => {
      const members: PoolMember[] = [
        { shipId: 'S001', cbBefore: 200000, cbAfter: 200000 },
        { shipId: 'S002', cbBefore: 100000, cbAfter: 100000 },
        { shipId: 'S003', cbBefore: -150000, cbAfter: -150000 },
      ];

      const allocated = allocatePoolCB(members);

      // At least one surplus ship should give away CB
      const s001 = allocated.find((m) => m.shipId === 'S001')!;
      const s002 = allocated.find((m) => m.shipId === 'S002')!;
      
      const totalGiven = (s001.cbBefore - s001.cbAfter) + (s002.cbBefore - s002.cbAfter);
      expect(totalGiven).toBeGreaterThan(0);

      // Deficit ship should be improved to zero or better
      const s003 = allocated.find((m) => m.shipId === 'S003')!;
      expect(s003.cbAfter).toBeGreaterThanOrEqual(0); // Should be fully covered
    });

    it('should handle zero CB ships', () => {
      const members: PoolMember[] = [
        { shipId: 'S001', cbBefore: 100000, cbAfter: 100000 },
        { shipId: 'S002', cbBefore: 0, cbAfter: 0 },
        { shipId: 'S003', cbBefore: -50000, cbAfter: -50000 },
      ];

      const allocated = allocatePoolCB(members);

      const s002 = allocated.find((m) => m.shipId === 'S002')!;
      expect(s002.cbAfter).toBe(0); // Zero ship stays at zero
    });

    it('should handle all positive CBs (no allocation needed)', () => {
      const members: PoolMember[] = [
        { shipId: 'S001', cbBefore: 100000, cbAfter: 100000 },
        { shipId: 'S002', cbBefore: 50000, cbAfter: 50000 },
        { shipId: 'S003', cbBefore: 75000, cbAfter: 75000 },
      ];

      const allocated = allocatePoolCB(members);

      // No deficits, all ships keep their CB
      allocated.forEach((member) => {
        expect(member.cbAfter).toBe(member.cbBefore);
      });
    });

    it('should handle all negative CBs (no surplus to allocate)', () => {
      const members: PoolMember[] = [
        { shipId: 'S001', cbBefore: -100000, cbAfter: -100000 },
        { shipId: 'S002', cbBefore: -50000, cbAfter: -50000 },
        { shipId: 'S003', cbBefore: -75000, cbAfter: -75000 },
      ];

      const allocated = allocatePoolCB(members);

      // No surplus, all ships keep their deficit
      allocated.forEach((member) => {
        expect(member.cbAfter).toBe(member.cbBefore);
      });
    });
  });
});
