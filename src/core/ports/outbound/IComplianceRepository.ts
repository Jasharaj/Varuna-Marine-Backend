/**
 * Compliance Repository Port (Outbound Interface)
 * Contract for ship compliance data persistence operations
 */

import { ShipCompliance } from '../../domain/ShipCompliance';

/**
 * Filters for compliance queries
 */
export interface ComplianceFilters {
  shipId?: string;
  year?: number;
  isVerified?: boolean;
}

/**
 * Compliance Repository Interface
 * Defines all operations for compliance balance persistence
 */
export interface IComplianceRepository {
  /**
   * Find all compliance records with optional filters
   */
  findAll(filters?: ComplianceFilters): Promise<ShipCompliance[]>;

  /**
   * Find a compliance record by database ID
   */
  findById(id: number): Promise<ShipCompliance | null>;

  /**
   * Find a compliance record by ship ID and year
   */
  findByShipAndYear(shipId: string, year: number): Promise<ShipCompliance | null>;

  /**
   * Find all compliance records for a ship
   */
  findByShip(shipId: string): Promise<ShipCompliance[]>;

  /**
   * Find all compliance records for a year
   */
  findByYear(year: number): Promise<ShipCompliance[]>;

  /**
   * Save a new compliance record
   */
  save(compliance: ShipCompliance): Promise<ShipCompliance>;

  /**
   * Update an existing compliance record
   */
  update(compliance: ShipCompliance): Promise<ShipCompliance>;

  /**
   * Delete a compliance record by ID
   */
  delete(id: number): Promise<void>;

  /**
   * Check if a compliance record exists for ship and year
   */
  exists(shipId: string, year: number): Promise<boolean>;
}
