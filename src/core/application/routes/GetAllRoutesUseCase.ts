/**
 * GetAllRoutes Use Case
 * Retrieves all routes from the repository with optional filtering
 */

import { Route } from '../../domain/Route';

export interface GetAllRoutesFilters {
  vesselType?: string;
  fuelType?: string;
  year?: number;
}

export interface IRouteRepository {
  findAll(filters?: GetAllRoutesFilters): Promise<Route[]>;
}

export class GetAllRoutesUseCase {
  constructor(private readonly routeRepository: IRouteRepository) {}

  async execute(filters?: GetAllRoutesFilters): Promise<Route[]> {
    return await this.routeRepository.findAll(filters);
  }
}
