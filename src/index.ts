import 'reflect-metadata';
import dotenv from 'dotenv';
import { createApp, startServer } from './infrastructure/server';
import { db } from './infrastructure/db';

// Load environment variables
dotenv.config();

/**
 * Bootstrap the application
 */
async function bootstrap(): Promise<void> {
  try {
    console.log('🔧 Starting FuelEU Maritime Backend...');

    // Test database connection
    const isConnected = await db.testConnection();
    if (!isConnected) {
      throw new Error('Failed to connect to database');
    }

    // Create Express app
    const app = createApp();

    // Start server
    await startServer(app);

    console.log('✨ Application started successfully');
  } catch (error) {
    console.error('❌ Failed to start application:', error);
    process.exit(1);
  }
}

// Handle uncaught errors
process.on('uncaughtException', (error: Error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason: unknown) => {
  console.error('Unhandled Rejection:', reason);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  await db.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully...');
  await db.close();
  process.exit(0);
});

// Start the application
bootstrap().catch((error) => {
  console.error('Bootstrap failed:', error);
  process.exit(1);
});
