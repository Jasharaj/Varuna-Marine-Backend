/**
 * PostgreSQL Banking Repository Implementation
 * Implements IBankingRepository interface
 */

import { Pool } from 'pg';
import { BankEntry } from '../../../core/domain/BankEntry';
import {
  IBankingRepository,
  BankingFilters,
} from '../../../core/ports/outbound/IBankingRepository';
import { IBankEntry, BankEntryStatus } from '../../../core/domain/types';

export class PostgresBankingRepository implements IBankingRepository {
  constructor(private readonly pool: Pool) {}

  async findAll(filters?: BankingFilters): Promise<BankEntry[]> {
    let query = 'SELECT * FROM bank_entries WHERE 1=1';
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

    if (filters?.status) {
      query += ` AND status = $${paramIndex}`;
      params.push(filters.status);
      paramIndex++;
    }

    query += ' ORDER BY year DESC, id ASC';

    const result = await this.pool.query(query, params);
    return result.rows.map((row) => this.mapRowToBankEntry(row));
  }

  async findById(id: number): Promise<BankEntry | null> {
    const result = await this.pool.query('SELECT * FROM bank_entries WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToBankEntry(result.rows[0]);
  }

  async findByShip(shipId: string): Promise<BankEntry[]> {
    const result = await this.pool.query(
      'SELECT * FROM bank_entries WHERE ship_id = $1 ORDER BY year DESC',
      [shipId]
    );

    return result.rows.map((row) => this.mapRowToBankEntry(row));
  }

  async findByShipAndYear(shipId: string, year: number): Promise<BankEntry[]> {
    const result = await this.pool.query(
      'SELECT * FROM bank_entries WHERE ship_id = $1 AND year = $2 ORDER BY id ASC',
      [shipId, year]
    );

    return result.rows.map((row) => this.mapRowToBankEntry(row));
  }

  async findAvailableByShip(shipId: string): Promise<BankEntry[]> {
    const result = await this.pool.query(
      "SELECT * FROM bank_entries WHERE ship_id = $1 AND status = 'active' AND amount_available > 0 ORDER BY year ASC",
      [shipId]
    );

    return result.rows.map((row) => this.mapRowToBankEntry(row));
  }

  async getTotalAvailable(shipId: string): Promise<number> {
    const result = await this.pool.query(
      "SELECT COALESCE(SUM(amount_available), 0) as total FROM bank_entries WHERE ship_id = $1 AND status = 'active'",
      [shipId]
    );

    return parseFloat(result.rows[0]?.total ?? '0');
  }

  async save(bankEntry: BankEntry): Promise<BankEntry> {
    const query = `
      INSERT INTO bank_entries (
        ship_id, year, amount_gco2eq, amount_used, amount_available, status
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    const values = [
      bankEntry.shipId,
      bankEntry.year,
      bankEntry.amountGCO2eq,
      bankEntry.amountUsed,
      bankEntry.amountAvailable,
      bankEntry.status,
    ];

    const result = await this.pool.query(query, values);
    return this.mapRowToBankEntry(result.rows[0]);
  }

  async update(bankEntry: BankEntry): Promise<BankEntry> {
    const query = `
      UPDATE bank_entries SET
        amount_used = $1,
        amount_available = $2,
        status = $3,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $4
      RETURNING *
    `;

    const values = [
      bankEntry.amountUsed,
      bankEntry.amountAvailable,
      bankEntry.status,
      bankEntry.id,
    ];

    const result = await this.pool.query(query, values);
    return this.mapRowToBankEntry(result.rows[0]);
  }

  async delete(id: number): Promise<void> {
    await this.pool.query('DELETE FROM bank_entries WHERE id = $1', [id]);
  }

  async exists(id: number): Promise<boolean> {
    const result = await this.pool.query('SELECT 1 FROM bank_entries WHERE id = $1', [id]);
    return result.rows.length > 0;
  }

  /**
   * Map database row to BankEntry entity
   */
  private mapRowToBankEntry(row: any): BankEntry {
    const bankEntryData: IBankEntry = {
      id: row.id,
      shipId: row.ship_id,
      year: row.year,
      amountGCO2eq: parseFloat(row.amount_gco2eq),
      amountUsed: parseFloat(row.amount_used),
      amountAvailable: parseFloat(row.amount_available),
      status: row.status as BankEntryStatus,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };

    return BankEntry.create(bankEntryData);
  }
}
