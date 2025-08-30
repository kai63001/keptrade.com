#!/usr/bin/env node

import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';
import { existsSync } from 'fs';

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
  process.exit(1);
}

// Type for database column information
interface ColumnInfo {
  column_name: string;
  data_type: string;
  is_nullable: string;
  column_default: string | null;
}

async function checkSchema() {
  try {
    console.log('🔍 Checking database schema...');
    
    const sql = neon(databaseUrl!);
    const db = drizzle(sql);
    
    // Check if portfolios table exists and get its columns
    const result = await sql`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns 
      WHERE table_name = 'portfolios' 
      ORDER BY ordinal_position;
    ` as ColumnInfo[];
    
    console.log('\n📋 Portfolios table columns:');
    console.log('================================');
    
    if (result.length === 0) {
      console.log('❌ Portfolios table not found!');
    } else {
      result.forEach((col) => {
        console.log(`${col.column_name} (${col.data_type}) - Nullable: ${col.is_nullable}`);
      });
    }
    
    // Check if trader_types column specifically exists
    const traderTypesColumn = result.find((col) => col.column_name === 'trader_types');
    
    if (traderTypesColumn) {
      console.log('\n✅ trader_types column exists!');
    } else {
      console.log('\n❌ trader_types column is missing!');
      console.log('\n🔧 Available columns:');
      result.forEach((col) => console.log(`  - ${col.column_name}`));
    }
    
  } catch (error) {
    console.error('❌ Error checking schema:', error);
  }
}

checkSchema();