#!/usr/bin/env node

import { drizzle } from 'drizzle-orm/neon-http';
import { migrate } from 'drizzle-orm/neon-http/migrator';
import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';
import { existsSync } from 'fs';

// Load environment variables from multiple possible locations
function loadEnvFile() {
  const envFiles = ['.env.local', '.env.development', '.env'];
  
  for (const envFile of envFiles) {
    if (existsSync(envFile)) {
      config({ path: envFile });
      console.log(`📄 Loaded environment from: ${envFile}`);
      break;
    }
  }
}

loadEnvFile();

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('❌ DATABASE_URL environment variable is not set');
  console.error('💡 Make sure you have a .env.local file with your Neon database URL');
  process.exit(1);
}

const migrationsFolder = './drizzle';

if (!existsSync(migrationsFolder)) {
  console.error(`❌ Migrations folder not found: ${migrationsFolder}`);
  console.error('💡 Run "npm run db:generate" first to create migration files');
  process.exit(1);
}

async function runMigrations() {
  try {
    console.log('🔄 Starting Drizzle database migrations...');
    console.log(`📁 Using migrations from: ${migrationsFolder}`);
    
    const sql = neon(databaseUrl as string);
    const db = drizzle(sql);
    
    // Test connection first
    console.log('🔌 Testing database connection...');
    await sql`SELECT 1`;
    console.log('✅ Database connection successful');
    
    // Run migrations
    console.log('🚀 Running migrations...');
    await migrate(db, { migrationsFolder });
    
    console.log('✅ Database migrations completed successfully!');
    console.log('🎉 Your database is now up to date with the latest schema');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    
    if (error instanceof Error) {
      console.error('📝 Error details:', error.message);
      
      // Provide helpful error messages
      if (error.message.includes('connect')) {
        console.error('💡 Check your DATABASE_URL and ensure your Neon database is accessible');
      } else if (error.message.includes('permission')) {
        console.error('💡 Check your database permissions and user privileges');
      } else if (error.message.includes('syntax')) {
        console.error('💡 Check your migration files for SQL syntax errors');
      }
    }
    
    process.exit(1);
  }
}

// Handle process signals gracefully
process.on('SIGINT', () => {
  console.log('\n⚠️  Migration interrupted by user');
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log('\n⚠️  Migration terminated');
  process.exit(1);
});

runMigrations();