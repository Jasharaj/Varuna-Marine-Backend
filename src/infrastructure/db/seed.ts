import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import { db } from './connection';

/**
 * Seed database with initial data
 * Executes seed.sql to populate tables
 */
export async function seedDatabase(): Promise<void> {
  const pool: Pool = db.getPool();

  try {
    console.log('🌱 Seeding database...');

    // Read seed file
    const seedPath = path.join(__dirname, '../../../database/seed.sql');
    const seedSql = fs.readFileSync(seedPath, 'utf-8');

    // Execute seed
    await pool.query(seedSql);

    console.log('✅ Database seeding completed successfully');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  }
}

/**
 * Main seed runner
 */
async function main(): Promise<void> {
  try {
    // Test connection
    await db.testConnection();

    // Seed database
    await seedDatabase();

    console.log('✨ Database is ready with seed data');
    process.exit(0);
  } catch (error) {
    console.error('Seeding process failed:', error);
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
