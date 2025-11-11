/**
 * PostgreSQL Route Repository Implementation
 * Implements IRouteRepository interface
 */

import { Pool } from 'pg';
import { Route } from '../../../core/domain/Route';
import { IRouteRepository, RouteFilters } from '../../../core/ports/outbound/IRouteRepository';
import { IRoute } from '../../../core/domain/types';

export class PostgresRouteRepository implements IRouteRepository {
  constructor(private readonly pool: Pool) {}

  async findAll(filters?: RouteFilters): Promise<Route[]> {
    let query = 'SELECT * FROM routes WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.vesselType) {
      query += ` AND vessel_type = $${paramIndex}`;
      params.push(filters.vesselType);
      paramIndex++;
    }

    if (filters?.fuelType) {
      query += ` AND fuel_type = $${paramIndex}`;
      params.push(filters.fuelType);
      paramIndex++;
    }

    if (filters?.year) {
      query += ` AND year = $${paramIndex}`;
      params.push(filters.year);
      paramIndex++;
    }

    query += ' ORDER BY year DESC, route_id ASC';

    const result = await this.pool.query(query, params);
    return result.rows.map((row) => this.mapRowToRoute(row));
  }

  async findById(id: number): Promise<Route | null> {
    const result = await this.pool.query('SELECT * FROM routes WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToRoute(result.rows[0]);
  }

  async findByRouteId(routeId: string): Promise<Route | null> {
    const result = await this.pool.query('SELECT * FROM routes WHERE route_id = $1', [routeId]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToRoute(result.rows[0]);
  }

  async findBaseline(): Promise<Route | null> {
    const result = await this.pool.query('SELECT * FROM routes WHERE is_baseline = true LIMIT 1');

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToRoute(result.rows[0]);
  }

  async save(route: Route): Promise<Route> {
    const query = `
      INSERT INTO routes (
        route_id, vessel_type, fuel_type, year, ghg_intensity,
        fuel_consumption, distance, total_emissions, is_baseline
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;

    const values = [
      route.routeId,
      route.vesselType,
      route.fuelType,
      route.year,
      route.ghgIntensity,
      route.fuelConsumption,
      route.distance,
      route.totalEmissions,
      route.isBaseline,
    ];

    const result = await this.pool.query(query, values);
    return this.mapRowToRoute(result.rows[0]);
  }

  async update(route: Route): Promise<Route> {
    const query = `
      UPDATE routes SET
        vessel_type = $1,
        fuel_type = $2,
        year = $3,
        ghg_intensity = $4,
        fuel_consumption = $5,
        distance = $6,
        total_emissions = $7,
        is_baseline = $8,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $9
      RETURNING *
    `;

    const values = [
      route.vesselType,
      route.fuelType,
      route.year,
      route.ghgIntensity,
      route.fuelConsumption,
      route.distance,
      route.totalEmissions,
      route.isBaseline,
      route.id,
    ];

    const result = await this.pool.query(query, values);
    return this.mapRowToRoute(result.rows[0]);
  }

  async clearBaseline(): Promise<void> {
    await this.pool.query('UPDATE routes SET is_baseline = false WHERE is_baseline = true');
  }

  async delete(id: number): Promise<void> {
    await this.pool.query('DELETE FROM routes WHERE id = $1', [id]);
  }

  async exists(routeId: string): Promise<boolean> {
    const result = await this.pool.query('SELECT 1 FROM routes WHERE route_id = $1', [routeId]);
    return result.rows.length > 0;
  }

  /**
   * Map database row to Route entity
   */
  private mapRowToRoute(row: any): Route {
    const routeData: IRoute = {
      id: row.id,
      routeId: row.route_id,
      vesselType: row.vessel_type,
      fuelType: row.fuel_type,
      year: row.year,
      ghgIntensity: parseFloat(row.ghg_intensity),
      fuelConsumption: parseFloat(row.fuel_consumption),
      distance: parseFloat(row.distance),
      totalEmissions: parseFloat(row.total_emissions),
      isBaseline: row.is_baseline,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };

    return Route.create(routeData);
  }
}
