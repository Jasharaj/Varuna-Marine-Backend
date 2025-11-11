/**
 * Pool Repository Port (Outbound Interface)
 * Contract for pool and pool member data persistence operations
 */

import { Pool, PoolMember } from '../../domain/Pool';

/**
 * Filters for pool queries
 */
export interface PoolFilters {
  year?: number;
  isValid?: boolean;
  starterCompany?: string;
}

/**
 * Pool Repository Interface
 * Defines all operations for pool persistence
 */
export interface IPoolRepository {
  /**
   * Find all pools with optional filters
   */
  findAll(filters?: PoolFilters): Promise<Pool[]>;

  /**
   * Find a pool by database ID
   */
  findById(id: number): Promise<Pool | null>;

  /**
   * Find all pools for a specific year
   */
  findByYear(year: number): Promise<Pool[]>;

  /**
   * Find pools that a ship is a member of
   */
  findByShipMember(shipId: string): Promise<Pool[]>;

  /**
   * Save a new pool
   */
  save(pool: Pool): Promise<Pool>;

  /**
   * Update an existing pool
   */
  update(pool: Pool): Promise<Pool>;

  /**
   * Delete a pool by ID (cascades to members)
   */
  delete(id: number): Promise<void>;

  /**
   * Check if a pool exists
   */
  exists(id: number): Promise<boolean>;

  // Pool Member operations

  /**
   * Save multiple pool members
   */
  saveMembers(members: PoolMember[]): Promise<PoolMember[]>;

  /**
   * Find all members of a pool
   */
  findMembersByPoolId(poolId: number): Promise<PoolMember[]>;

  /**
   * Find a specific pool member
   */
  findMemberByPoolAndShip(poolId: number, shipId: string): Promise<PoolMember | null>;

  /**
   * Update a pool member
   */
  updateMember(member: PoolMember): Promise<PoolMember>;

  /**
   * Delete all members of a pool
   */
  deleteMembers(poolId: number): Promise<void>;

  /**
   * Check if a ship is already in a pool for a given year
   */
  isShipInPool(shipId: string, year: number): Promise<boolean>;
}
