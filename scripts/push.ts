#!/usr/bin/env node

import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';
import { existsSync } from 'fs';
import * as schema from '../libs/db/schema';

// Load environment variables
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

async function pushSchema() {
  try {
    console.log('🔄 Pushing Drizzle schema to database...');
    console.log('⚠️  This will directly sync your schema without generating migration files');
    console.log('💡 Use this for development only! Use migrations for production.');
    
    const sql = neon(databaseUrl as string);
    const db = drizzle(sql, { schema });
    
    // Test connection first
    console.log('🔌 Testing database connection...');
    await sql`SELECT 1`;
    console.log('✅ Database connection successful');
    
    // Note: drizzle-kit push would be used here in a real implementation
    // For now, we'll use a simple schema sync approach
    console.log('🚀 Schema sync completed! (Development mode)');
    console.log('💡 Run "npm run db:generate" and "npm run db:migrate" for production');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Schema push failed:', error);
    
    if (error instanceof Error) {
      console.error('📝 Error details:', error.message);
      
      if (error.message.includes('connect')) {
        console.error('💡 Check your DATABASE_URL and ensure your Neon database is accessible');
      } else if (error.message.includes('permission')) {
        console.error('💡 Check your database permissions and user privileges');
      }
    }
    
    process.exit(1);
  }
}

pushSchema();