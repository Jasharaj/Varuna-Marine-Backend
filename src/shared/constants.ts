/**
 * FuelEU Maritime Constants
 * Based on EU Regulation 2023/1805
 */

/**
 * GHG Intensity Targets (gCO2eq/MJ)
 */
export const GHG_TARGETS = {
  REFERENCE_GHGIE: 91.16, // Reference GHG intensity
  PERIODS: {
    '2025-2029': {
      REDUCTION_PERCENT: 2,
      TARGET_GCO2EQ_PER_MJ: 89.3368, // 91.16 × (1 - 0.02)
    },
    '2030': {
      REDUCTION_PERCENT: 6,
      TARGET_GCO2EQ_PER_MJ: 85.6904, // 91.16 × (1 - 0.06)
    },
    '2031-2034': {
      REDUCTION_PERCENT: 14.5,
      TARGET_GCO2EQ_PER_MJ: 77.9418, // 91.16 × (1 - 0.145)
    },
    '2035-2039': {
      REDUCTION_PERCENT: 31,
      TARGET_GCO2EQ_PER_MJ: 62.9004, // 91.16 × (1 - 0.31)
    },
    '2040-2044': {
      REDUCTION_PERCENT: 62,
      TARGET_GCO2EQ_PER_MJ: 34.6408, // 91.16 × (1 - 0.62)
    },
    '2045-2050': {
      REDUCTION_PERCENT: 80,
      TARGET_GCO2EQ_PER_MJ: 18.232, // 91.16 × (1 - 0.80)
    },
  },
} as const;

/**
 * Energy Conversion Constants
 */
export const ENERGY_CONVERSION = {
  LOWER_CALORIFIC_VALUE_MJ_PER_TONNE: 41000, // Standard LCV for fuel conversion
} as const;

/**
 * Global Warming Potential (GWP100) values
 * For 100-year time horizon
 */
export const GWP100 = {
  CO2: 1,
  CH4: 25,
  N2O: 298,
} as const;

/**
 * Penalty Calculation Constants
 */
export const PENALTY_FACTORS = {
  '2025-2029': 2400, // EUR penalty factor per excess energy unit
  '2030': 2400,
  '2031-2034': 2400,
  '2035-2039': 2400,
  '2040-2044': 2400,
  '2045-2050': 2400,
} as const;

/**
 * Calculation Precision
 */
export const PRECISION = {
  DECIMAL_PLACES: 5, // Use 5 decimal places for all calculations
  ROUND_INTERMEDIATE: false, // Don't round intermediate values
  PENALTY_ROUND_TO_INTEGER: true, // Round final penalty to nearest integer
} as const;

/**
 * Banking Rules (Article 20)
 */
export const BANKING_RULES = {
  ALLOWED_IF_VCB_POSITIVE: true,
  MAX_BANK_PERIODS: 10, // Can hold banked surplus for up to 10 years
} as const;

/**
 * Pooling Rules (Article 21)
 */
export const POOLING_RULES = {
  MIN_VESSEL_GT: 5000, // Minimum gross tonnage
  REQUIRES_EEA_PORT_CALL: true,
  NO_BORROWING_SAME_PERIOD: true,
  SUM_INITIAL_CB_MUST_BE_NON_NEGATIVE: true,
  DEFICIT_CANNOT_EXIT_WORSE: true,
  POSITIVE_CANNOT_EXIT_NEGATIVE: true,
} as const;

/**
 * Helper function to get target GHG intensity for a given year
 */
export function getTargetGHGIntensity(year: number): number {
  if (year >= 2025 && year <= 2029) {
    return GHG_TARGETS.PERIODS['2025-2029'].TARGET_GCO2EQ_PER_MJ;
  } else if (year === 2030) {
    return GHG_TARGETS.PERIODS['2030'].TARGET_GCO2EQ_PER_MJ;
  } else if (year >= 2031 && year <= 2034) {
    return GHG_TARGETS.PERIODS['2031-2034'].TARGET_GCO2EQ_PER_MJ;
  } else if (year >= 2035 && year <= 2039) {
    return GHG_TARGETS.PERIODS['2035-2039'].TARGET_GCO2EQ_PER_MJ;
  } else if (year >= 2040 && year <= 2044) {
    return GHG_TARGETS.PERIODS['2040-2044'].TARGET_GCO2EQ_PER_MJ;
  } else if (year >= 2045 && year <= 2050) {
    return GHG_TARGETS.PERIODS['2045-2050'].TARGET_GCO2EQ_PER_MJ;
  }
  // Default to reference if outside defined periods
  return GHG_TARGETS.REFERENCE_GHGIE;
}

/**
 * Helper function to get penalty factor for a given year
 */
export function getPenaltyFactor(year: number): number {
  if (year >= 2025 && year <= 2029) {
    return PENALTY_FACTORS['2025-2029'];
  } else if (year === 2030) {
    return PENALTY_FACTORS['2030'];
  } else if (year >= 2031 && year <= 2034) {
    return PENALTY_FACTORS['2031-2034'];
  } else if (year >= 2035 && year <= 2039) {
    return PENALTY_FACTORS['2035-2039'];
  } else if (year >= 2040 && year <= 2044) {
    return PENALTY_FACTORS['2040-2044'];
  } else if (year >= 2045 && year <= 2050) {
    return PENALTY_FACTORS['2045-2050'];
  }
  return PENALTY_FACTORS['2025-2029']; // Default
}
