/**
 * Banking Repository Port (Outbound Interface)
 * Contract for banking entry data persistence operations
 */

import { BankEntry } from '../../domain/BankEntry';
import { BankEntryStatus } from '../../domain/types';

/**
 * Filters for banking queries
 */
export interface BankingFilters {
  shipId?: string;
  year?: number;
  status?: BankEntryStatus;
}

/**
 * Banking Repository Interface
 * Defines all operations for bank entry persistence
 */
export interface IBankingRepository {
  /**
   * Find all bank entries with optional filters
   */
  findAll(filters?: BankingFilters): Promise<BankEntry[]>;

  /**
   * Find a bank entry by database ID
   */
  findById(id: number): Promise<BankEntry | null>;

  /**
   * Find all bank entries for a ship
   */
  findByShip(shipId: string): Promise<BankEntry[]>;

  /**
   * Find all bank entries for a ship in a specific year
   */
  findByShipAndYear(shipId: string, year: number): Promise<BankEntry[]>;

  /**
   * Find all available (active) bank entries for a ship
   * Available means status = 'active' and amountAvailable > 0
   */
  findAvailableByShip(shipId: string): Promise<BankEntry[]>;

  /**
   * Get total available banked amount for a ship
   */
  getTotalAvailable(shipId: string): Promise<number>;

  /**
   * Save a new bank entry
   */
  save(bankEntry: BankEntry): Promise<BankEntry>;

  /**
   * Update an existing bank entry
   */
  update(bankEntry: BankEntry): Promise<BankEntry>;

  /**
   * Delete a bank entry by ID
   */
  delete(id: number): Promise<void>;

  /**
   * Check if a bank entry exists
   */
  exists(id: number): Promise<boolean>;
}
