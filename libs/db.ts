import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { eq, and, desc, count, sum, sql as drizzleSql } from 'drizzle-orm';
import * as schema from './db/schema';
import { users, portfolios, trades, tradeTargets, tradeEntries } from './db/schema';
import type { User, Portfolio, Trade, NewUser, NewPortfolio, NewTrade } from './db/schema';

// Get the database URL from environment variables
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    'DATABASE_URL environment variable is not set. Please add your Neon database URL to your environment variables.'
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
    console.log('✅ Database connected successfully:', result.rows[0]);
    return { success: true, version: result.rows[0] };
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

// Helper function to safely execute queries
export async function safeQuery<T = unknown>(
  queryFn: () => Promise<T>
): Promise<{ data?: T; error?: string; success: boolean }> {
  try {
    const data = await queryFn();
    return { data, success: true };
  } catch (error) {
    console.error('Query execution error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown database error'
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

// User management functions with Drizzle ORM
export const userQueries = {
  async createUser(clerkId: string, email: string, name?: string) {
    return safeQuery(async () => {
      const result = await db
        .insert(users)
        .values({ clerkId, email, name })
        .onConflictDoUpdate({
          target: users.clerkId,
          set: {
            email,
            name,
            updatedAt: new Date(),
          },
        })
        .returning();
      return result[0];
    });
  },
  
  async getUserByClerkId(clerkId: string) {
    return safeQuery(async () => {
      const result = await db
        .select()
        .from(users)
        .where(eq(users.clerkId, clerkId))
        .limit(1);
      return result[0];
    });
  },
  
  async updateUser(clerkId: string, updates: { email?: string; name?: string }) {
    return safeQuery(async () => {
      if (!updates.email && !updates.name) {
        throw new Error('No updates provided');
      }
      
      const updateData: Partial<typeof users.$inferInsert> = {
        updatedAt: new Date(),
      };
      
      if (updates.email) updateData.email = updates.email;
      if (updates.name) updateData.name = updates.name;
      
      const result = await db
        .update(users)
        .set(updateData)
        .where(eq(users.clerkId, clerkId))
        .returning();
      return result[0];
    });
  },
  
  async deleteUser(clerkId: string) {
    return safeQuery(async () => {
      const result = await db
        .delete(users)
        .where(eq(users.clerkId, clerkId))
        .returning();
      return result[0];
    });
  }
};

// Portfolio management functions with Drizzle ORM
export const portfolioQueries = {
  async createPortfolio(
    userId: number, 
    name: string, 
    description?: string, 
    currency = 'USD', 
    initialBalance = '0'
  ) {
    return safeQuery(async () => {
      const result = await db
        .insert(portfolios)
        .values({ 
          userId, 
          name, 
          description, 
          currency, 
          initialBalance, 
          currentBalance: initialBalance 
        })
        .returning();
      return result[0];
    });
  },
  
  async getUserPortfolios(userId: number) {
    return safeQuery(async () => {
      const result = await db
        .select({
          id: portfolios.id,
          userId: portfolios.userId,
          name: portfolios.name,
          description: portfolios.description,
          currency: portfolios.currency,
          initialBalance: portfolios.initialBalance,
          currentBalance: portfolios.currentBalance,
          status: portfolios.status,
          createdAt: portfolios.createdAt,
          updatedAt: portfolios.updatedAt,
          tradeCount: count(trades.id),
          totalPnl: sum(trades.pnl),
        })
        .from(portfolios)
        .leftJoin(trades, eq(portfolios.id, trades.portfolioId))
        .where(eq(portfolios.userId, userId))
        .groupBy(portfolios.id)
        .orderBy(desc(portfolios.createdAt));
      return result;
    });
  },
  
  async getPortfolioById(portfolioId: number) {
    return safeQuery(async () => {
      const result = await db
        .select()
        .from(portfolios)
        .where(eq(portfolios.id, portfolioId))
        .limit(1);
      return result[0];
    });
  },
  
  async updatePortfolioBalance(portfolioId: number, newBalance: string) {
    return safeQuery(async () => {
      const result = await db
        .update(portfolios)
        .set({ 
          currentBalance: newBalance, 
          updatedAt: new Date() 
        })
        .where(eq(portfolios.id, portfolioId))
        .returning();
      return result[0];
    });
  },
  
  async updatePortfolio(portfolioId: number, updates: Partial<NewPortfolio>) {
    return safeQuery(async () => {
      const result = await db
        .update(portfolios)
        .set({ ...updates, updatedAt: new Date() })
        .where(eq(portfolios.id, portfolioId))
        .returning();
      return result[0];
    });
  },
  
  async deletePortfolio(portfolioId: number) {
    return safeQuery(async () => {
      const result = await db
        .delete(portfolios)
        .where(eq(portfolios.id, portfolioId))
        .returning();
      return result[0];
    });
  }
};

// Trade management functions with Drizzle ORM
export const tradeQueries = {
  async createTrade(tradeData: NewTrade) {
    return safeQuery(async () => {
      const result = await db
        .insert(trades)
        .values(tradeData)
        .returning();
      return result[0];
    });
  },
  
  async getTradeById(tradeId: number) {
    return safeQuery(async () => {
      const result = await db
        .select()
        .from(trades)
        .where(eq(trades.id, tradeId))
        .limit(1);
      return result[0];
    });
  },
  
  async getPortfolioTrades(portfolioId: number, limit = 50) {
    return safeQuery(async () => {
      const result = await db
        .select()
        .from(trades)
        .where(eq(trades.portfolioId, portfolioId))
        .orderBy(desc(trades.createdAt))
        .limit(limit);
      return result;
    });
  },
  
  async closeTrade(tradeId: number, exitPrice: string, exitDate?: Date) {
    return safeQuery(async () => {
      const trade = await db
        .select()
        .from(trades)
        .where(eq(trades.id, tradeId))
        .limit(1);
      
      if (!trade[0]) {
        throw new Error('Trade not found');
      }
      
      // Calculate PnL
      const entryPrice = parseFloat(trade[0].entryPrice);
      const exitPriceNum = parseFloat(exitPrice);
      const quantity = parseFloat(trade[0].quantity);
      const fee = parseFloat(trade[0].fee);
      
      const multiplier = trade[0].tradeType === 'buy' ? 1 : -1;
      const priceDiff = (exitPriceNum - entryPrice) * multiplier;
      const pnl = (priceDiff * quantity) - fee;
      
      const result = await db
        .update(trades)
        .set({
          exitPrice,
          exitDate: exitDate || new Date(),
          pnl: pnl.toString(),
          status: 'closed',
          updatedAt: new Date(),
        })
        .where(eq(trades.id, tradeId))
        .returning();
      
      return result[0];
    });
  }
};

// Advanced Drizzle utility functions
export const drizzleUtils = {
  // Get table statistics
  async getTableStats() {
    return safeQuery(async () => {
      const userCount = await db.select({ count: count() }).from(users);
      const portfolioCount = await db.select({ count: count() }).from(portfolios);
      const tradeCount = await db.select({ count: count() }).from(trades);
      
      return {
        users: userCount[0]?.count || 0,
        portfolios: portfolioCount[0]?.count || 0,
        trades: tradeCount[0]?.count || 0,
      };
    });
  },
  
  // Check if tables exist using Drizzle
  async checkTablesExist() {
    return safeQuery(async () => {
      const result = await db.execute(drizzleSql`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name IN ('users', 'portfolios', 'trades')
      `);
      
      const existingTables = result.rows.map(row => row.table_name);
      return {
        users: existingTables.includes('users'),
        portfolios: existingTables.includes('portfolios'),
        trades: existingTables.includes('trades'),
        allExist: existingTables.length === 3
      };
    });
  },
  
  // Database cleanup utilities
  async truncateAllTables() {
    return safeQuery(async () => {
      await db.delete(trades);
      await db.delete(portfolios);
      await db.delete(users);
      return { message: 'All tables truncated successfully' };
    });
  }
};

// Export the Drizzle instance as default
export default db;