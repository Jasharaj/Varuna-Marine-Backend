/**
 * Route Entity - Domain Model
 * Represents a ship route with fuel consumption and emissions data
 */

import { IRoute } from './types';
import { ValidationError } from './types';

export class Route {
  private constructor(
    public readonly id: number | undefined,
    public readonly routeId: string,
    public readonly vesselType: string,
    public readonly fuelType: string,
    public readonly year: number,
    public readonly ghgIntensity: number,
    public readonly fuelConsumption: number,
    public readonly distance: number,
    public readonly totalEmissions: number,
    public readonly isBaseline: boolean,
    public readonly createdAt?: Date,
    public readonly updatedAt?: Date
  ) {
    this.validate();
  }

  /**
   * Create a new Route instance
   */
  static create(data: IRoute): Route {
    return new Route(
      data.id,
      data.routeId,
      data.vesselType,
      data.fuelType,
      data.year,
      data.ghgIntensity,
      data.fuelConsumption,
      data.distance,
      data.totalEmissions,
      data.isBaseline,
      data.createdAt,
      data.updatedAt
    );
  }

  /**
   * Validate route data
   */
  private validate(): void {
    if (!this.routeId || this.routeId.trim().length === 0) {
      throw new ValidationError('Route ID is required');
    }

    if (!this.vesselType || this.vesselType.trim().length === 0) {
      throw new ValidationError('Vessel type is required');
    }

    if (!this.fuelType || this.fuelType.trim().length === 0) {
      throw new ValidationError('Fuel type is required');
    }

    if (this.year < 2025 || this.year > 2050) {
      throw new ValidationError('Year must be between 2025 and 2050');
    }

    if (this.ghgIntensity <= 0) {
      throw new ValidationError('GHG intensity must be positive');
    }

    if (this.fuelConsumption <= 0) {
      throw new ValidationError('Fuel consumption must be positive');
    }

    if (this.distance <= 0) {
      throw new ValidationError('Distance must be positive');
    }

    if (this.totalEmissions <= 0) {
      throw new ValidationError('Total emissions must be positive');
    }
  }

  /**
   * Set this route as baseline
   */
  setAsBaseline(): Route {
    return new Route(
      this.id,
      this.routeId,
      this.vesselType,
      this.fuelType,
      this.year,
      this.ghgIntensity,
      this.fuelConsumption,
      this.distance,
      this.totalEmissions,
      true,
      this.createdAt,
      new Date()
    );
  }

  /**
   * Check if route is compliant with target
   */
  isCompliantWith(targetGHGIntensity: number): boolean {
    return this.ghgIntensity <= targetGHGIntensity;
  }

  /**
   * Convert to plain object
   */
  toObject(): IRoute {
    return {
      id: this.id,
      routeId: this.routeId,
      vesselType: this.vesselType,
      fuelType: this.fuelType,
      year: this.year,
      ghgIntensity: this.ghgIntensity,
      fuelConsumption: this.fuelConsumption,
      distance: this.distance,
      totalEmissions: this.totalEmissions,
      isBaseline: this.isBaseline,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
