/**
 * PostgreSQL Pool Repository Implementation
 * Implements IPoolRepository interface
 */

import { Pool as PgPool } from 'pg';
import { Pool, PoolMember } from '../../../core/domain/Pool';
import { IPoolRepository, PoolFilters } from '../../../core/ports/outbound/IPoolRepository';
import { IPool, IPoolMember } from '../../../core/domain/types';

export class PostgresPoolRepository implements IPoolRepository {
  constructor(private readonly pool: PgPool) {}

  async findAll(filters?: PoolFilters): Promise<Pool[]> {
    let query = 'SELECT * FROM pools WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.year) {
      query += ` AND year = $${paramIndex}`;
      params.push(filters.year);
      paramIndex++;
    }

    if (filters?.isValid !== undefined) {
      query += ` AND is_valid = $${paramIndex}`;
      params.push(filters.isValid);
      paramIndex++;
    }

    if (filters?.starterCompany) {
      query += ` AND starter_company = $${paramIndex}`;
      params.push(filters.starterCompany);
      paramIndex++;
    }

    query += ' ORDER BY year DESC, id DESC';

    const result = await this.pool.query(query, params);
    return result.rows.map((row) => this.mapRowToPool(row));
  }

  async findById(id: number): Promise<Pool | null> {
    const result = await this.pool.query('SELECT * FROM pools WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToPool(result.rows[0]);
  }

  async findByYear(year: number): Promise<Pool[]> {
    const result = await this.pool.query('SELECT * FROM pools WHERE year = $1 ORDER BY id DESC', [
      year,
    ]);

    return result.rows.map((row) => this.mapRowToPool(row));
  }

  async findByShipMember(shipId: string): Promise<Pool[]> {
    const query = `
      SELECT p.* FROM pools p
      INNER JOIN pool_members pm ON p.id = pm.pool_id
      WHERE pm.ship_id = $1
      ORDER BY p.year DESC
    `;

    const result = await this.pool.query(query, [shipId]);
    return result.rows.map((row) => this.mapRowToPool(row));
  }

  async save(poolEntity: Pool): Promise<Pool> {
    const query = `
      INSERT INTO pools (
        pool_name, year, sum_initial_cb, sum_final_cb,
        is_valid, starter_company, verifier
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const values = [
      poolEntity.poolName,
      poolEntity.year,
      poolEntity.sumInitialCB,
      poolEntity.sumFinalCB,
      poolEntity.isValid,
      poolEntity.starterCompany,
      poolEntity.verifier,
    ];

    const result = await this.pool.query(query, values);
    return this.mapRowToPool(result.rows[0]);
  }

  async update(poolEntity: Pool): Promise<Pool> {
    const query = `
      UPDATE pools SET
        pool_name = $1,
        sum_initial_cb = $2,
        sum_final_cb = $3,
        is_valid = $4,
        starter_company = $5,
        verifier = $6,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $7
      RETURNING *
    `;

    const values = [
      poolEntity.poolName,
      poolEntity.sumInitialCB,
      poolEntity.sumFinalCB,
      poolEntity.isValid,
      poolEntity.starterCompany,
      poolEntity.verifier,
      poolEntity.id,
    ];

    const result = await this.pool.query(query, values);
    return this.mapRowToPool(result.rows[0]);
  }

  async delete(id: number): Promise<void> {
    await this.pool.query('DELETE FROM pools WHERE id = $1', [id]);
  }

  async exists(id: number): Promise<boolean> {
    const result = await this.pool.query('SELECT 1 FROM pools WHERE id = $1', [id]);
    return result.rows.length > 0;
  }

  // Pool Member operations

  async saveMembers(members: PoolMember[]): Promise<PoolMember[]> {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      const savedMembers: PoolMember[] = [];

      for (const member of members) {
        const query = `
          INSERT INTO pool_members (
            pool_id, ship_id, cb_before, cb_after, allocation_delta
          ) VALUES ($1, $2, $3, $4, $5)
          RETURNING *
        `;

        const values = [
          member.poolId,
          member.shipId,
          member.cbBefore,
          member.cbAfter,
          member.allocationDelta,
        ];

        const result = await client.query(query, values);
        savedMembers.push(this.mapRowToPoolMember(result.rows[0]));
      }

      await client.query('COMMIT');
      return savedMembers;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async findMembersByPoolId(poolId: number): Promise<PoolMember[]> {
    const result = await this.pool.query('SELECT * FROM pool_members WHERE pool_id = $1', [
      poolId,
    ]);

    return result.rows.map((row) => this.mapRowToPoolMember(row));
  }

  async findMemberByPoolAndShip(poolId: number, shipId: string): Promise<PoolMember | null> {
    const result = await this.pool.query(
      'SELECT * FROM pool_members WHERE pool_id = $1 AND ship_id = $2',
      [poolId, shipId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToPoolMember(result.rows[0]);
  }

  async updateMember(member: PoolMember): Promise<PoolMember> {
    const query = `
      UPDATE pool_members SET
        cb_before = $1,
        cb_after = $2,
        allocation_delta = $3
      WHERE id = $4
      RETURNING *
    `;

    const values = [member.cbBefore, member.cbAfter, member.allocationDelta, member.id];

    const result = await this.pool.query(query, values);
    return this.mapRowToPoolMember(result.rows[0]);
  }

  async deleteMembers(poolId: number): Promise<void> {
    await this.pool.query('DELETE FROM pool_members WHERE pool_id = $1', [poolId]);
  }

  async isShipInPool(shipId: string, year: number): Promise<boolean> {
    const query = `
      SELECT 1 FROM pool_members pm
      INNER JOIN pools p ON pm.pool_id = p.id
      WHERE pm.ship_id = $1 AND p.year = $2
    `;

    const result = await this.pool.query(query, [shipId, year]);
    return result.rows.length > 0;
  }

  /**
   * Map database row to Pool entity
   */
  private mapRowToPool(row: any): Pool {
    const poolData: IPool = {
      id: row.id,
      poolName: row.pool_name,
      year: row.year,
      sumInitialCB: parseFloat(row.sum_initial_cb),
      sumFinalCB: parseFloat(row.sum_final_cb),
      isValid: row.is_valid,
      starterCompany: row.starter_company,
      verifier: row.verifier,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };

    return Pool.create(poolData);
  }

  /**
   * Map database row to PoolMember entity
   */
  private mapRowToPoolMember(row: any): PoolMember {
    const memberData: IPoolMember = {
      id: row.id,
      poolId: row.pool_id,
      shipId: row.ship_id,
      cbBefore: parseFloat(row.cb_before),
      cbAfter: parseFloat(row.cb_after),
      allocationDelta: parseFloat(row.allocation_delta),
      createdAt: row.created_at,
    };

    return PoolMember.create(memberData);
  }
}
