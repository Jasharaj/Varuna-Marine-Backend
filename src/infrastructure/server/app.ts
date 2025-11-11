import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { Container } from '../di/container';
import { createRouter } from '../../adapters/inbound/http/routes';

dotenv.config();

/**
 * Error response interface
 */
interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
  timestamp: string;
}

/**
 * Create and configure Express application
 */
export function createApp(): Application {
  const app: Application = express();

  // Initialize dependency injection container
  const container = new Container();

  // Middleware
  app.use(helmet()); // Security headers
  app.use(cors()); // Enable CORS
  app.use(express.json()); // Parse JSON bodies
  app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies

  // Request logging middleware
  app.use((req: Request, _res: Response, next: NextFunction) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
  });

  // Health check endpoint
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'FuelEU Maritime Backend',
    });
  });

  // Register API routes
  const apiPrefix = process.env.API_PREFIX || '/api/v1';
  const apiRouter = createRouter(
    container.routesController,
    container.complianceController,
    container.bankingController,
    container.poolingController
  );
  app.use(apiPrefix, apiRouter);

  // API root endpoint
  app.get(apiPrefix, (_req: Request, res: Response) => {
    res.status(200).json({
      message: 'FuelEU Maritime API v1',
      version: '1.0.0',
      endpoints: {
        routes: `${apiPrefix}/routes`,
        compliance: `${apiPrefix}/compliance`,
        banking: `${apiPrefix}/banking`,
        pools: `${apiPrefix}/pools`,
      },
    });
  });

  // 404 handler
  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      error: 'Not Found',
      message: 'The requested resource does not exist',
      statusCode: 404,
      timestamp: new Date().toISOString(),
    } as ErrorResponse);
  });

  // Global error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Error:', err);

    const statusCode = (err as any).statusCode || 500;
    const message = err.message || 'Internal Server Error';

    res.status(statusCode).json({
      error: err.name || 'Error',
      message,
      statusCode,
      timestamp: new Date().toISOString(),
    } as ErrorResponse);
  });

  return app;
}

/**
 * Start the Express server
 */
export async function startServer(app: Application): Promise<void> {
  const port = process.env.PORT || 3000;

  app.listen(port, () => {
    console.log(`🚀 Server is running on port ${port}`);
    console.log(`📍 Health check: http://localhost:${port}/health`);
    console.log(`📍 API: http://localhost:${port}${process.env.API_PREFIX || '/api/v1'}`);
  });
}
