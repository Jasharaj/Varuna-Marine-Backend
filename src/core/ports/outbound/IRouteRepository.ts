/**
 * Route Repository Port (Outbound Interface)
 * Contract for route data persistence operations
 */

import { Route } from '../../domain/Route';

/**
 * Filters for route queries
 */
export interface RouteFilters {
  vesselType?: string;
  fuelType?: string;
  year?: number;
}

/**
 * Route Repository Interface
 * Defines all operations for route persistence
 */
export interface IRouteRepository {
  /**
   * Find all routes with optional filters
   */
  findAll(filters?: RouteFilters): Promise<Route[]>;

  /**
   * Find a route by database ID
   */
  findById(id: number): Promise<Route | null>;

  /**
   * Find a route by route ID (business identifier)
   */
  findByRouteId(routeId: string): Promise<Route | null>;

  /**
   * Find the baseline route (only one should exist)
   */
  findBaseline(): Promise<Route | null>;

  /**
   * Save a new route
   */
  save(route: Route): Promise<Route>;

  /**
   * Update an existing route
   */
  update(route: Route): Promise<Route>;

  /**
   * Clear the baseline flag from all routes
   */
  clearBaseline(): Promise<void>;

  /**
   * Delete a route by ID
   */
  delete(id: number): Promise<void>;

  /**
   * Check if a route exists by route ID
   */
  exists(routeId: string): Promise<boolean>;
}
