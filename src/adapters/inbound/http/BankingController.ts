/**
 * Banking Controller
 * HTTP handlers for banking endpoints
 */

import { Request, Response, NextFunction } from 'express';
import {
  BankSurplusUseCase,
  ApplyBankedUseCase,
  GetBankingRecordsUseCase,
  BankSurplusInput,
  ApplyBankedInput,
  GetBankingRecordsInput,
} from '../../../core/application/banking';

export class BankingController {
  constructor(
    private readonly bankSurplusUseCase: BankSurplusUseCase,
    private readonly applyBankedUseCase: ApplyBankedUseCase,
    private readonly getBankingRecordsUseCase: GetBankingRecordsUseCase
  ) {}

  /**
   * POST /banking/bank
   * Bank positive compliance balance
   */
  async bankSurplus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input: BankSurplusInput = {
        shipId: req.body.shipId,
        year: req.body.year,
      };

      if (!input.shipId || !input.year) {
        res.status(400).json({
          success: false,
          error: 'Missing required fields: shipId and year',
        });
        return;
      }

      const result = await this.bankSurplusUseCase.execute(input);

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /banking/apply
   * Apply banked surplus to a deficit
   */
  async applyBanked(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input: ApplyBankedInput = {
        shipId: req.body.shipId,
        year: req.body.year,
        amountToApply: req.body.amountToApply,
        sourceBankEntryId: req.body.sourceBankEntryId,
      };

      if (!input.shipId || !input.year || !input.amountToApply || !input.sourceBankEntryId) {
        res.status(400).json({
          success: false,
          error: 'Missing required fields: shipId, year, amountToApply, sourceBankEntryId',
        });
        return;
      }

      const result = await this.applyBankedUseCase.execute(input);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /banking/records
   * Get banking records for a ship
   */
  async getBankingRecords(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input: GetBankingRecordsInput = {
        shipId: req.query.shipId as string,
        year: req.query.year ? parseInt(req.query.year as string, 10) : undefined,
        includeUsed: req.query.includeUsed !== 'false', // Default to true
      };

      if (!input.shipId) {
        res.status(400).json({
          success: false,
          error: 'Missing required query parameter: shipId',
        });
        return;
      }

      const records = await this.getBankingRecordsUseCase.execute(input);

      res.status(200).json({
        success: true,
        data: records.map((record) => record.toObject()),
        count: records.length,
      });
    } catch (error) {
      next(error);
    }
  }
}
