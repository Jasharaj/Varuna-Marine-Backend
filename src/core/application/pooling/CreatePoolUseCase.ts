/**
 * CreatePool Use Case
 * Creates a compliance pool with member allocations
 * Implements greedy allocation algorithm and validates all pooling rules
 */

import { Pool, PoolMember } from '../../domain/Pool';
import { ShipCompliance } from '../../domain/ShipCompliance';
import { IPoolCreationResult, IPoolValidation } from '../../domain/types';
import { allocatePoolCB, validatePoolSum } from '../../../shared/formulas';
import type { PoolMember as PoolMemberType } from '../../../shared/formulas';

export interface CreatePoolInput {
  year: number;
  shipIds: string[];
  poolName?: string;
  starterCompany?: string;
  verifier?: string;
}

export interface IComplianceRepository {
  findByShipAndYear(shipId: string, year: number): Promise<ShipCompliance | null>;
}

export interface IPoolRepository {
  save(pool: Pool): Promise<Pool>;
  saveMembers(members: PoolMember[]): Promise<PoolMember[]>;
}

export class CreatePoolUseCase {
  constructor(
    private readonly complianceRepository: IComplianceRepository,
    private readonly poolRepository: IPoolRepository
  ) {}

  async execute(input: CreatePoolInput): Promise<IPoolCreationResult> {
    const { year, shipIds, poolName, starterCompany, verifier } = input;

    // Validate input
    const validation = await this.validatePool(shipIds, year);

    if (!validation.isValid) {
      return {
        success: false,
        message: `Pool validation failed: ${validation.errors.join(', ')}`,
        validation,
      };
    }

    // Get compliance records for all ships
    const complianceRecords = await Promise.all(
      shipIds.map((shipId) => this.complianceRepository.findByShipAndYear(shipId, year))
    );

    // Build initial member list with CBs
    const initialMembers: PoolMemberType[] = complianceRecords.map((compliance, index) => ({
      shipId: shipIds[index] as string,
      cbBefore: compliance?.cbGCO2eq ?? 0,
      cbAfter: compliance?.cbGCO2eq ?? 0,
    }));

    // Run greedy allocation algorithm
    const allocatedMembers = allocatePoolCB(initialMembers);

    // Extract CBs for pool creation
    const memberCBs = allocatedMembers.map((m) => m.cbBefore);

    // Create pool entity
    const pool = Pool.fromMembers(year, memberCBs, poolName, starterCompany, verifier);

    // Save pool
    const savedPool = await this.poolRepository.save(pool);

    // Create pool members
    const poolMembers = allocatedMembers.map((member) =>
      PoolMember.withAllocation(
        savedPool.id as number,
        member.shipId,
        member.cbBefore,
        member.cbAfter
      )
    );

    // Save pool members
    const savedMembers = await this.poolRepository.saveMembers(poolMembers);

    return {
      success: true,
      message: `Pool created successfully with ${shipIds.length} members`,
      pool: savedPool,
      members: savedMembers,
      validation,
    };
  }

  /**
   * Validate pool creation requirements
   */
  private async validatePool(shipIds: string[], year: number): Promise<IPoolValidation> {
    const errors: string[] = [];

    // Validate minimum members
    if (shipIds.length < 2) {
      errors.push('Pool must have at least 2 members');
    }

    // Get compliance records
    const complianceRecords = await Promise.all(
      shipIds.map(async (shipId) => {
        const compliance = await this.complianceRepository.findByShipAndYear(shipId, year);
        if (!compliance) {
          errors.push(`No compliance record found for ship ${shipId} in year ${year}`);
        }
        return compliance;
      })
    );

    // Check if all records exist
    if (errors.length > 0) {
      return {
        isValid: false,
        errors,
      };
    }

    // Extract CBs
    const cbs = complianceRecords
      .filter((c): c is ShipCompliance => c !== null)
      .map((c) => c.cbGCO2eq);

    // Validate sum is non-negative
    const sumInitialCB = cbs.reduce((sum, cb) => sum + cb, 0);

    if (!validatePoolSum(cbs)) {
      errors.push(
        `Sum of initial CBs must be non-negative. Current sum: ${sumInitialCB.toFixed(5)} gCO2eq`
      );
    }

    const isValid = errors.length === 0;

    return {
      isValid,
      errors,
      sumInitialCB,
      memberCount: shipIds.length,
    };
  }
}
