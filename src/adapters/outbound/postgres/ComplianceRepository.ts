/**
 * PostgreSQL Compliance Repository Implementation
 * Implements IComplianceRepository interface
 */

import { Pool } from 'pg';
import { ShipCompliance } from '../../../core/domain/ShipCompliance';
import {
  IComplianceRepository,
  ComplianceFilters,
} from '../../../core/ports/outbound/IComplianceRepository';
import { IShipCompliance } from '../../../core/domain/types';

export class PostgresComplianceRepository implements IComplianceRepository {
  constructor(private readonly pool: Pool) {}

  async findAll(filters?: ComplianceFilters): Promise<ShipCompliance[]> {
    let query = 'SELECT * FROM ship_compliance WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.shipId) {
      query += ` AND ship_id = $${paramIndex}`;
      params.push(filters.shipId);
      paramIndex++;
    }

    if (filters?.year) {
      query += ` AND year = $${paramIndex}`;
      params.push(filters.year);
      paramIndex++;
    }

    if (filters?.isVerified !== undefined) {
      query += ` AND is_verified = $${paramIndex}`;
      params.push(filters.isVerified);
      paramIndex++;
    }

    query += ' ORDER BY year DESC, ship_id ASC';

    const result = await this.pool.query(query, params);
    return result.rows.map((row) => this.mapRowToCompliance(row));
  }

  async findById(id: number): Promise<ShipCompliance | null> {
    const result = await this.pool.query('SELECT * FROM ship_compliance WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToCompliance(result.rows[0]);
  }

  async findByShipAndYear(shipId: string, year: number): Promise<ShipCompliance | null> {
    const result = await this.pool.query(
      'SELECT * FROM ship_compliance WHERE ship_id = $1 AND year = $2',
      [shipId, year]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToCompliance(result.rows[0]);
  }

  async findByShip(shipId: string): Promise<ShipCompliance[]> {
    const result = await this.pool.query(
      'SELECT * FROM ship_compliance WHERE ship_id = $1 ORDER BY year DESC',
      [shipId]
    );

    return result.rows.map((row) => this.mapRowToCompliance(row));
  }

  async findByYear(year: number): Promise<ShipCompliance[]> {
    const result = await this.pool.query(
      'SELECT * FROM ship_compliance WHERE year = $1 ORDER BY ship_id ASC',
      [year]
    );

    return result.rows.map((row) => this.mapRowToCompliance(row));
  }

  async save(compliance: ShipCompliance): Promise<ShipCompliance> {
    const query = `
      INSERT INTO ship_compliance (
        ship_id, year, ghg_intensity_actual, ghg_intensity_target,
        energy_in_scope_mj, cb_gco2eq, is_verified
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (ship_id, year) 
      DO UPDATE SET
        ghg_intensity_actual = EXCLUDED.ghg_intensity_actual,
        ghg_intensity_target = EXCLUDED.ghg_intensity_target,
        energy_in_scope_mj = EXCLUDED.energy_in_scope_mj,
        cb_gco2eq = EXCLUDED.cb_gco2eq,
        is_verified = EXCLUDED.is_verified,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;

    const values = [
      compliance.shipId,
      compliance.year,
      compliance.ghgIntensityActual,
      compliance.ghgIntensityTarget,
      compliance.energyInScopeMJ,
      compliance.cbGCO2eq,
      compliance.isVerified,
    ];

    const result = await this.pool.query(query, values);
    return this.mapRowToCompliance(result.rows[0]);
  }

  async update(compliance: ShipCompliance): Promise<ShipCompliance> {
    const query = `
      UPDATE ship_compliance SET
        ghg_intensity_actual = $1,
        ghg_intensity_target = $2,
        energy_in_scope_mj = $3,
        cb_gco2eq = $4,
        is_verified = $5,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $6
      RETURNING *
    `;

    const values = [
      compliance.ghgIntensityActual,
      compliance.ghgIntensityTarget,
      compliance.energyInScopeMJ,
      compliance.cbGCO2eq,
      compliance.isVerified,
      compliance.id,
    ];

    const result = await this.pool.query(query, values);
    return this.mapRowToCompliance(result.rows[0]);
  }

  async delete(id: number): Promise<void> {
    await this.pool.query('DELETE FROM ship_compliance WHERE id = $1', [id]);
  }

  async exists(shipId: string, year: number): Promise<boolean> {
    const result = await this.pool.query(
      'SELECT 1 FROM ship_compliance WHERE ship_id = $1 AND year = $2',
      [shipId, year]
    );
    return result.rows.length > 0;
  }

  /**
   * Map database row to ShipCompliance entity
   */
  private mapRowToCompliance(row: any): ShipCompliance {
    const complianceData: IShipCompliance = {
      id: row.id,
      shipId: row.ship_id,
      year: row.year,
      ghgIntensityActual: parseFloat(row.ghg_intensity_actual),
      ghgIntensityTarget: parseFloat(row.ghg_intensity_target),
      energyInScopeMJ: parseFloat(row.energy_in_scope_mj),
      cbGCO2eq: parseFloat(row.cb_gco2eq),
      isVerified: row.is_verified,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };

    return ShipCompliance.create(complianceData);
  }
}
