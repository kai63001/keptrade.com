import { config } from 'dotenv';

// Load environment variables first
config({ path: '.env.local' });

import { db } from '../lib/db';

async function testConnection() {
  try {
    console.log('🔌 Testing database connection...');
    
    // Simple query to test connection
    const result = await db.execute('SELECT NOW() as current_time');
    
    console.log('✅ Database connection successful!');
    console.log('📊 Current time from database:', result.rows[0]);
    
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    return false;
  }
}

// Test database tables exist
async function testTables() {
  try {
    console.log('🗄️ Checking if tables exist...');
    
    const result = await db.execute(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('users', 'portfolios', 'trades')
    `);
    
    const tables = result.rows.map(row => row.table_name);
    console.log('📋 Found tables:', tables);
    
    if (tables.length === 0) {
      console.log('⚠️ No tables found. Run database migration first.');
      console.log('💡 To migrate: npm run db:push (and confirm with "Yes, I want to execute all statements")');
      return false;
    }
    
    console.log('✅ Database tables exist!');
    return true;
  } catch (error) {
    console.error('❌ Failed to check tables:', error);
    return false;
  }
}

async function main() {
  const connectionOk = await testConnection();
  
  if (connectionOk) {
    await testTables();
  }
  
  console.log('\n🎯 Next steps:');
  console.log('1. If tables don\'t exist, run: npm run db:push');
  console.log('2. When prompted, type: Yes, I want to execute all statements');
  console.log('3. Your auto user creation will then work!');
}

main().catch(console.error);