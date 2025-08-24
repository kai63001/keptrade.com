import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { sql as drizzleSql } from "drizzle-orm";
import * as schema from "./db/schema";

// Get the database URL from environment variables
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL environment variable is not set. Please add your Neon database URL to your environment variables."
  );
}

// Create the Neon database connection
const sql = neon(databaseUrl);

// Create Drizzle instance with schema
export const db = drizzle(sql, { schema });

// Database configuration
export const dbConfig = {
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
  max: 20, // Maximum pool size
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

// Test connection function using Drizzle
export async function testConnection() {
  try {
    const result = await db.execute(drizzleSql`SELECT version()`);
    console.log("✅ Database connected successfully:", result.rows[0]);
    return { success: true, version: result.rows[0] };
  } catch (error) {
    console.error("❌ Database connection failed:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// Database health check using Drizzle
export async function healthCheck() {
  try {
    const startTime = Date.now();
    const result = await db.execute(drizzleSql`SELECT 
      1 as health,
      current_timestamp as server_time,
      version() as pg_version`);
    const endTime = Date.now();
    
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      latency: `${endTime - startTime}ms`,
      database: {
        health: result.rows[0]?.health,
        server_time: result.rows[0]?.server_time,
        pg_version: result.rows[0]?.pg_version
      }
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// Export the Drizzle instance as default
export default db;
