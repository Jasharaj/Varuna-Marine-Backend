/**
 * GetRouteById Use Case
 * Retrieves a specific route by its ID
 */

import { Route } from '../../domain/Route';
import { NotFoundError } from '../../domain/types';

export interface IRouteRepository {
  findById(id: number): Promise<Route | null>;
  findByRouteId(routeId: string): Promise<Route | null>;
}

export class GetRouteByIdUseCase {
  constructor(private readonly routeRepository: IRouteRepository) {}

  async execute(id: number): Promise<Route> {
    const route = await this.routeRepository.findById(id);

    if (!route) {
      throw new NotFoundError(`Route with ID ${id} not found`);
    }

    return route;
  }

  async executeByRouteId(routeId: string): Promise<Route> {
    const route = await this.routeRepository.findByRouteId(routeId);

    if (!route) {
      throw new NotFoundError(`Route with routeId ${routeId} not found`);
    }

    return route;
  }
}
