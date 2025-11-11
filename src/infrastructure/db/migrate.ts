import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import { db } from './connection';

/**
 * Run database migrations
 * Executes schema.sql to create tables
 */
export async function runMigrations(): Promise<void> {
  const pool: Pool = db.getPool();

  try {
    console.log('🔄 Running database migrations...');

    // Read schema file
    const schemaPath = path.join(__dirname, '../../../database/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');

    // Execute schema
    await pool.query(schemaSql);

    console.log('✅ Database migrations completed successfully');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

/**
 * Main migration runner
 */
async function main(): Promise<void> {
  try {
    // Test connection
    await db.testConnection();

    // Run migrations
    await runMigrations();

    console.log('✨ All migrations completed');
    process.exit(0);
  } catch (error) {
    console.error('Migration process failed:', error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}
