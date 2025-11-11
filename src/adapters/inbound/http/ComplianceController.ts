/**
 * Compliance Controller
 * HTTP handlers for compliance endpoints
 */

import { Request, Response, NextFunction } from 'express';
import {
  ComputeComplianceBalanceUseCase,
  GetComplianceBalanceUseCase,
  GetAdjustedComplianceBalanceUseCase,
  ComputeCBInput,
  GetCBInput,
  GetAdjustedCBInput,
} from '../../../core/application/compliance';

export class ComplianceController {
  constructor(
    private readonly computeComplianceBalanceUseCase: ComputeComplianceBalanceUseCase,
    private readonly getComplianceBalanceUseCase: GetComplianceBalanceUseCase,
    private readonly getAdjustedComplianceBalanceUseCase: GetAdjustedComplianceBalanceUseCase
  ) {}

  /**
   * POST /compliance/compute
   * Compute compliance balance for a ship
   */
  async computeCompliance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input: ComputeCBInput = {
        shipId: req.body.shipId,
        year: req.body.year,
        ghgIntensityActual: req.body.ghgIntensityActual,
        fuelConsumptionTonnes: req.body.fuelConsumptionTonnes,
      };

      // Validate required fields
      if (!input.shipId || !input.year || !input.ghgIntensityActual || !input.fuelConsumptionTonnes) {
        res.status(400).json({
          success: false,
          error: 'Missing required fields: shipId, year, ghgIntensityActual, fuelConsumptionTonnes',
        });
        return;
      }

      const result = await this.computeComplianceBalanceUseCase.execute(input);

      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /compliance/cb
   * Get compliance balance for a ship and year
   */
  async getComplianceBalance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input: GetCBInput = {
        shipId: req.query.shipId as string,
        year: parseInt(req.query.year as string, 10),
      };

      if (!input.shipId || isNaN(input.year)) {
        res.status(400).json({
          success: false,
          error: 'Missing or invalid query parameters: shipId and year are required',
        });
        return;
      }

      const compliance = await this.getComplianceBalanceUseCase.execute(input);

      res.status(200).json({
        success: true,
        data: compliance.toObject(),
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /compliance/adjusted-cb
   * Get adjusted compliance balance (including banking)
   */
  async getAdjustedComplianceBalance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input: GetAdjustedCBInput = {
        shipId: req.query.shipId as string,
        year: parseInt(req.query.year as string, 10),
      };

      if (!input.shipId || isNaN(input.year)) {
        res.status(400).json({
          success: false,
          error: 'Missing or invalid query parameters: shipId and year are required',
        });
        return;
      }

      const result = await this.getAdjustedComplianceBalanceUseCase.execute(input);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}
