import postgres from 'postgres';

async function testConnection() {
  const connectionString = process.env.DATABASE_URL || 'postgresql://postgres_vxhx_user:S4RYoO8DKS4qCwVvaU2kIEs7afGtHaD7@dpg-d37spjnfte5s73bihu60-a.singapore-postgres.render.com/postgres_vxhx?sslmode=require';
  
  console.log('Testing connection to:', connectionString.replace(/:[^:]*@/, ':***@'));
  
  const sql = postgres(connectionString);
  
  try {
    const result = await sql`SELECT NOW()`;
    console.log('✅ Database connected successfully:', result[0].now);
    await sql.end();
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    console.error('Full error:', error);
    await sql.end();
    process.exit(1);
  }
}

testConnection();