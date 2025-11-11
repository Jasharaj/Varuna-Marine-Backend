/**
 * Pooling Controller
 * HTTP handlers for pooling endpoints
 */

import { Request, Response, NextFunction } from 'express';
import { CreatePoolUseCase, CreatePoolInput } from '../../../core/application/pooling';

export class PoolingController {
  constructor(private readonly createPoolUseCase: CreatePoolUseCase) {}

  /**
   * POST /pools
   * Create a compliance pool
   */
  async createPool(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input: CreatePoolInput = {
        year: req.body.year,
        shipIds: req.body.shipIds,
        poolName: req.body.poolName,
        starterCompany: req.body.starterCompany,
        verifier: req.body.verifier,
      };

      // Validate required fields
      if (!input.year || !input.shipIds || !Array.isArray(input.shipIds) || input.shipIds.length < 2) {
        res.status(400).json({
          success: false,
          error: 'Missing or invalid fields: year and shipIds (array with at least 2 ships) are required',
        });
        return;
      }

      const result = await this.createPoolUseCase.execute(input);

      if (!result.success) {
        res.status(400).json(result);
        return;
      }

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }
}
