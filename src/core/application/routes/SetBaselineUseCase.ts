/**
 * SetBaseline Use Case
 * Sets a route as the baseline for comparisons
 * Only one route can be baseline at a time
 */

import { Route } from '../../domain/Route';
import { NotFoundError, BusinessRuleViolationError } from '../../domain/types';

export interface IRouteRepository {
  findById(id: number): Promise<Route | null>;
  findBaseline(): Promise<Route | null>;
  clearBaseline(): Promise<void>;
  update(route: Route): Promise<Route>;
}

export class SetBaselineUseCase {
  constructor(private readonly routeRepository: IRouteRepository) {}

  async execute(routeId: number): Promise<Route> {
    // Find the route to set as baseline
    const route = await this.routeRepository.findById(routeId);

    if (!route) {
      throw new NotFoundError(`Route with ID ${routeId} not found`);
    }

    // Check if route is already baseline
    if (route.isBaseline) {
      throw new BusinessRuleViolationError('Route is already set as baseline');
    }

    // Clear existing baseline (only one baseline allowed)
    const existingBaseline = await this.routeRepository.findBaseline();
    if (existingBaseline) {
      await this.routeRepository.clearBaseline();
    }

    // Set new baseline
    const baselineRoute = route.setAsBaseline();
    return await this.routeRepository.update(baselineRoute);
  }
}
