/**
 * Routes Configuration
 * Wires controllers to Express router
 */

import { Router } from 'express';
import { RoutesController } from './RoutesController';
import { ComplianceController } from './ComplianceController';
import { BankingController } from './BankingController';
import { PoolingController } from './PoolingController';

export function createRouter(
  routesController: RoutesController,
  complianceController: ComplianceController,
  bankingController: BankingController,
  poolingController: PoolingController
): Router {
  const router = Router();

  // Routes endpoints
  router.get('/routes', (req, res, next) => routesController.getAllRoutes(req, res, next));
  router.get('/routes/:id', (req, res, next) => routesController.getRouteById(req, res, next));
  router.post('/routes/:id/baseline', (req, res, next) => routesController.setBaseline(req, res, next));
  router.get('/routes/comparison/:routeId/:baselineId', (req, res, next) =>
    routesController.getComparison(req, res, next)
  );

  // Compliance endpoints
  router.post('/compliance/compute', (req, res, next) => complianceController.computeCompliance(req, res, next));
  router.get('/compliance/cb', (req, res, next) => complianceController.getComplianceBalance(req, res, next));
  router.get('/compliance/adjusted-cb', (req, res, next) =>
    complianceController.getAdjustedComplianceBalance(req, res, next)
  );

  // Banking endpoints
  router.post('/banking/bank', (req, res, next) => bankingController.bankSurplus(req, res, next));
  router.post('/banking/apply', (req, res, next) => bankingController.applyBanked(req, res, next));
  router.get('/banking/records', (req, res, next) => bankingController.getBankingRecords(req, res, next));

  // Pooling endpoints
  router.post('/pools', (req, res, next) => poolingController.createPool(req, res, next));

  return router;
}
