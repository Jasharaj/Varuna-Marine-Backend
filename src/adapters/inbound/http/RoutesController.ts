/**
 * Routes Controller
 * HTTP handlers for route endpoints
 */

import { Request, Response, NextFunction } from 'express';
import {
  GetAllRoutesUseCase,
  GetRouteByIdUseCase,
  SetBaselineUseCase,
  GetComparisonUseCase,
  GetAllRoutesFilters,
} from '../../../core/application/routes';

export class RoutesController {
  constructor(
    private readonly getAllRoutesUseCase: GetAllRoutesUseCase,
    private readonly getRouteByIdUseCase: GetRouteByIdUseCase,
    private readonly setBaselineUseCase: SetBaselineUseCase,
    private readonly getComparisonUseCase: GetComparisonUseCase
  ) {}

  /**
   * GET /routes
   * Get all routes with optional filters
   */
  async getAllRoutes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filters: GetAllRoutesFilters = {
        vesselType: req.query.vesselType as string | undefined,
        fuelType: req.query.fuelType as string | undefined,
        year: req.query.year ? parseInt(req.query.year as string, 10) : undefined,
      };

      const routes = await this.getAllRoutesUseCase.execute(filters);

      res.status(200).json({
        success: true,
        data: routes.map((route) => route.toObject()),
        count: routes.length,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /routes/:id
   * Get a specific route by ID
   */
  async getRouteById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id as string, 10);

      if (isNaN(id)) {
        res.status(400).json({
          success: false,
          error: 'Invalid route ID',
        });
        return;
      }

      const route = await this.getRouteByIdUseCase.execute(id);

      res.status(200).json({
        success: true,
        data: route.toObject(),
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /routes/:id/baseline
   * Set a route as baseline
   */
  async setBaseline(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id as string, 10);

      if (isNaN(id)) {
        res.status(400).json({
          success: false,
          error: 'Invalid route ID',
        });
        return;
      }

      const route = await this.setBaselineUseCase.execute(id);

      res.status(200).json({
        success: true,
        message: `Route ${route.routeId} set as baseline`,
        data: route.toObject(),
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /routes/comparison
   * Compare all routes with baseline
   */
  async getComparison(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const comparisons = await this.getComparisonUseCase.execute();

      res.status(200).json({
        success: true,
        data: comparisons,
        count: comparisons.length,
      });
    } catch (error) {
      next(error);
    }
  }
}
