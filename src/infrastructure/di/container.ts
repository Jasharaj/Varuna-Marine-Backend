/**
 * Dependency Injection Container
 * Wires repositories → use cases → controllers
 */

import { Pool } from 'pg';
import { pool } from '../../infrastructure/db/connection';

// Repositories
import { PostgresRouteRepository } from '../../adapters/outbound/postgres/RouteRepository';
import { PostgresComplianceRepository } from '../../adapters/outbound/postgres/ComplianceRepository';
import { PostgresBankingRepository } from '../../adapters/outbound/postgres/BankingRepository';
import { PostgresPoolRepository } from '../../adapters/outbound/postgres/PoolRepository';

// Use Cases - Routes
import {
  GetAllRoutesUseCase,
  GetRouteByIdUseCase,
  SetBaselineUseCase,
  GetComparisonUseCase,
} from '../../core/application/routes';

// Use Cases - Compliance
import {
  ComputeComplianceBalanceUseCase,
  GetComplianceBalanceUseCase,
  GetAdjustedComplianceBalanceUseCase,
} from '../../core/application/compliance';

// Use Cases - Banking
import {
  BankSurplusUseCase,
  ApplyBankedUseCase,
  GetBankingRecordsUseCase,
} from '../../core/application/banking';

// Use Cases - Pooling
import { CreatePoolUseCase } from '../../core/application/pooling';

// Controllers
import {
  RoutesController,
  ComplianceController,
  BankingController,
  PoolingController,
} from '../../adapters/inbound/http';

export class Container {
  private dbPool: Pool;

  // Repositories
  private routeRepository: PostgresRouteRepository;
  private complianceRepository: PostgresComplianceRepository;
  private bankingRepository: PostgresBankingRepository;
  private poolRepository: PostgresPoolRepository;

  // Use Cases - Routes
  private getAllRoutesUseCase: GetAllRoutesUseCase;
  private getRouteByIdUseCase: GetRouteByIdUseCase;
  private setBaselineUseCase: SetBaselineUseCase;
  private getComparisonUseCase: GetComparisonUseCase;

  // Use Cases - Compliance
  private computeComplianceBalanceUseCase: ComputeComplianceBalanceUseCase;
  private getComplianceBalanceUseCase: GetComplianceBalanceUseCase;
  private getAdjustedComplianceBalanceUseCase: GetAdjustedComplianceBalanceUseCase;

  // Use Cases - Banking
  private bankSurplusUseCase: BankSurplusUseCase;
  private applyBankedUseCase: ApplyBankedUseCase;
  private getBankingRecordsUseCase: GetBankingRecordsUseCase;

  // Use Cases - Pooling
  private createPoolUseCase: CreatePoolUseCase;

  // Controllers
  public routesController: RoutesController;
  public complianceController: ComplianceController;
  public bankingController: BankingController;
  public poolingController: PoolingController;

  constructor() {
    // Initialize database pool
    this.dbPool = pool;

    // Initialize repositories
    this.routeRepository = new PostgresRouteRepository(this.dbPool);
    this.complianceRepository = new PostgresComplianceRepository(this.dbPool);
    this.bankingRepository = new PostgresBankingRepository(this.dbPool);
    this.poolRepository = new PostgresPoolRepository(this.dbPool);

    // Initialize use cases - Routes
    this.getAllRoutesUseCase = new GetAllRoutesUseCase(this.routeRepository);
    this.getRouteByIdUseCase = new GetRouteByIdUseCase(this.routeRepository);
    this.setBaselineUseCase = new SetBaselineUseCase(this.routeRepository);
    this.getComparisonUseCase = new GetComparisonUseCase(this.routeRepository);

    // Initialize use cases - Compliance
    this.computeComplianceBalanceUseCase = new ComputeComplianceBalanceUseCase(this.complianceRepository);
    this.getComplianceBalanceUseCase = new GetComplianceBalanceUseCase(this.complianceRepository);
    this.getAdjustedComplianceBalanceUseCase = new GetAdjustedComplianceBalanceUseCase(
      this.complianceRepository,
      this.bankingRepository
    );

    // Initialize use cases - Banking
    this.bankSurplusUseCase = new BankSurplusUseCase(this.complianceRepository, this.bankingRepository);
    this.applyBankedUseCase = new ApplyBankedUseCase(this.complianceRepository, this.bankingRepository);
    this.getBankingRecordsUseCase = new GetBankingRecordsUseCase(this.bankingRepository);

    // Initialize use cases - Pooling
    this.createPoolUseCase = new CreatePoolUseCase(this.complianceRepository, this.poolRepository);

    // Initialize controllers
    this.routesController = new RoutesController(
      this.getAllRoutesUseCase,
      this.getRouteByIdUseCase,
      this.setBaselineUseCase,
      this.getComparisonUseCase
    );

    this.complianceController = new ComplianceController(
      this.computeComplianceBalanceUseCase,
      this.getComplianceBalanceUseCase,
      this.getAdjustedComplianceBalanceUseCase
    );

    this.bankingController = new BankingController(
      this.bankSurplusUseCase,
      this.applyBankedUseCase,
      this.getBankingRecordsUseCase
    );

    this.poolingController = new PoolingController(this.createPoolUseCase);
  }

  /**
   * Close all connections (for graceful shutdown)
   */
  async close(): Promise<void> {
    await this.dbPool.end();
  }
}
