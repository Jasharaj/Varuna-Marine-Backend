/**
 * Domain Types and Interfaces
 * Core business entities for FuelEU Maritime Compliance
 */

/**
 * Route entity - represents a ship route with fuel consumption and emissions data
 */
export interface IRoute {
  id?: number;
  routeId: string;
  vesselType: string;
  fuelType: string;
  year: number;
  ghgIntensity: number; // gCO2e/MJ
  fuelConsumption: number; // tonnes
  distance: number; // km
  totalEmissions: number; // tonnes CO2e
  isBaseline: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Ship Compliance entity - stores computed compliance balance for a ship
 */
export interface IShipCompliance {
  id?: number;
  shipId: string;
  year: number;
  ghgIntensityActual: number; // gCO2e/MJ
  ghgIntensityTarget: number; // gCO2e/MJ
  energyInScopeMJ: number; // MJ
  cbGCO2eq: number; // gCO2e (can be negative)
  isVerified: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Bank Entry entity - represents banked surplus that can be applied to deficits
 */
export interface IBankEntry {
  id?: number;
  shipId: string;
  year: number; // Year when surplus was banked
  amountGCO2eq: number; // Original banked amount (positive)
  amountUsed: number; // Amount already applied
  amountAvailable: number; // Remaining available
  status: BankEntryStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

export enum BankEntryStatus {
  ACTIVE = 'active',
  FULLY_USED = 'fully_used',
  CANCELLED = 'cancelled',
}

/**
 * Pool entity - represents a compliance pool for CB sharing
 */
export interface IPool {
  id?: number;
  poolName?: string;
  year: number;
  sumInitialCB: number; // Sum of all initial CBs
  sumFinalCB: number; // Sum after allocation (should equal initial)
  isValid: boolean;
  starterCompany?: string;
  verifier?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Pool Member entity - represents a ship's participation in a pool
 */
export interface IPoolMember {
  id?: number;
  poolId: number;
  shipId: string;
  cbBefore: number; // Initial CB before pooling
  cbAfter: number; // Final CB after allocation
  allocationDelta: number; // cb_after - cb_before
  createdAt?: Date;
}

/**
 * Route comparison result
 */
export interface IRouteComparison {
  routeId: string;
  vesselType: string;
  fuelType: string;
  year: number;
  ghgIntensity: number;
  isBaseline: boolean;
  percentDifference?: number; // Only for non-baseline routes
  isCompliant: boolean;
  target: number;
}

/**
 * Banking operation result
 */
export interface IBankingResult {
  success: boolean;
  message: string;
  bankEntry?: IBankEntry;
  cbBefore?: number;
  cbAfter?: number;
}

/**
 * Pool validation result
 */
export interface IPoolValidation {
  isValid: boolean;
  errors: string[];
  sumInitialCB?: number;
  memberCount?: number;
}

/**
 * Pool creation result
 */
export interface IPoolCreationResult {
  success: boolean;
  message: string;
  pool?: IPool;
  members?: IPoolMember[];
  validation?: IPoolValidation;
}

/**
 * Compliance balance calculation result
 */
export interface IComplianceBalanceResult {
  shipId: string;
  year: number;
  ghgIntensityActual: number;
  ghgIntensityTarget: number;
  energyInScopeMJ: number;
  cbGCO2eq: number;
  isSurplus: boolean;
  isDeficit: boolean;
  penalty?: number;
}

/**
 * Adjusted compliance balance (after banking)
 */
export interface IAdjustedComplianceBalance {
  shipId: string;
  year: number;
  cbOriginal: number;
  bankedAmountsApplied: number[];
  totalBankedApplied: number;
  cbAdjusted: number;
  isCompliant: boolean;
}

/**
 * Domain errors
 */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
  }
}

export class ValidationError extends DomainError {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends DomainError {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class BusinessRuleViolationError extends DomainError {
  constructor(message: string) {
    super(message);
    this.name = 'BusinessRuleViolationError';
  }
}
