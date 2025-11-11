/**
 * GetComparison Use Case
 * Compares all routes with the baseline route
 * Calculates percent difference and compliance status
 */

import { Route } from '../../domain/Route';
import { IRouteComparison, NotFoundError } from '../../domain/types';
import { calculatePercentDifference } from '../../../shared/formulas';
import { getTargetGHGIntensity } from '../../../shared/constants';

export interface IRouteRepository {
  findAll(): Promise<Route[]>;
  findBaseline(): Promise<Route | null>;
}

export class GetComparisonUseCase {
  constructor(private readonly routeRepository: IRouteRepository) {}

  async execute(): Promise<IRouteComparison[]> {
    // Get baseline route
    const baseline = await this.routeRepository.findBaseline();

    if (!baseline) {
      throw new NotFoundError('No baseline route found. Please set a baseline first.');
    }

    // Get all routes
    const allRoutes = await this.routeRepository.findAll();

    // Build comparison results
    const comparisons: IRouteComparison[] = allRoutes.map((route) => {
      const isBaseline = route.isBaseline;
      const routeTarget = getTargetGHGIntensity(route.year);

      // Calculate percent difference only for non-baseline routes
      let percentDifference: number | undefined = undefined;
      if (!isBaseline) {
        percentDifference = calculatePercentDifference(route.ghgIntensity, baseline.ghgIntensity);
      }

      // Check compliance with target
      const isCompliant = route.isCompliantWith(routeTarget);

      return {
        routeId: route.routeId,
        vesselType: route.vesselType,
        fuelType: route.fuelType,
        year: route.year,
        ghgIntensity: route.ghgIntensity,
        isBaseline,
        percentDifference,
        isCompliant,
        target: routeTarget,
      };
    });

    return comparisons;
  }
}
