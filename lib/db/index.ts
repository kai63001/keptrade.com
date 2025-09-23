import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';
import { eq, sql as rawSql } from 'drizzle-orm';

const connectionString = process.env.DATABASE_URL || process.env.RENDER_DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is not set');
}

declare global {
  var __drizzlePool: Pool | undefined;
}

// Configure pool for Render PostgreSQL
const poolConfig = {
  connectionString,
  ssl: { rejectUnauthorized: false }, // Always use SSL for Render PostgreSQL
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 10000, // Return an error after 10 seconds if connection could not be established
  maxUses: 7500, // Close (and replace) a connection after it has been used 7500 times
};

const pool = globalThis.__drizzlePool ?? new Pool(poolConfig);

if (process.env.NODE_ENV !== 'production') {
  globalThis.__drizzlePool = pool;
}

export const db = drizzle(pool, { schema });

// Storage helper functions
export const storageHelpers = {
  // Check if user can upload file
  async canUploadFile(userId: string, fileSize: number): Promise<boolean> {
    const user = await db.query.users.findFirst({
      where: (users, { eq }) => eq(users.id, userId),
    });
    
    if (!user) return false;
    
    const newUsage = user.storageUsed + fileSize;
    return newUsage <= user.storageLimit;
  },

  // Update user storage usage
  async updateStorageUsage(userId: string, sizeChange: number) {
    await db.update(schema.users)
      .set({ 
        storageUsed: rawSql<number>`storage_used + ${sizeChange}`,
        updatedAt: new Date()
      })
      .where(eq(schema.users.id, userId));
  },

  // Get user storage info
  async getUserStorageInfo(userId: string) {
    const user = await db.query.users.findFirst({
      where: (users, { eq }) => eq(users.id, userId),
      columns: {
        storageUsed: true,
        storageLimit: true,
        plan: true,
      },
    });
    
    if (!user) return null;
    
    return {
      used: user.storageUsed,
      limit: user.storageLimit,
      available: user.storageLimit - user.storageUsed,
      percentage: (user.storageUsed / user.storageLimit) * 100,
      plan: user.plan,
    };
  },

  // Clean up storage when file is deleted
  async handleFileDelete(fileId: string) {
    const file = await db.query.files.findFirst({
      where: (files, { eq }) => eq(files.id, fileId),
    });
    
    if (file) {
      // Update user storage
      await this.updateStorageUsage(file.userId, -file.fileSize);
      
      // Delete storage usage record
      await db.delete(schema.storageUsage)
        .where(eq(schema.storageUsage.fileId, fileId));
      
      // Delete file record
      await db.delete(schema.files)
        .where(eq(schema.files.id, fileId));
    }
  },
};

// Portfolio helpers
export const portfolioHelpers = {
  // Set active portfolio (ensure only one is active per user)
  async setActivePortfolio(userId: string, portfolioId: string) {
    // First, deactivate all portfolios for the user
    await db.update(schema.portfolios)
      .set({ isActive: false })
      .where(eq(schema.portfolios.userId, userId));
    
    // Then activate the selected portfolio
    await db.update(schema.portfolios)
      .set({ isActive: true, updatedAt: new Date() })
      .where(eq(schema.portfolios.id, portfolioId));
  },

  // Get active portfolio for user
  async getActivePortfolio(userId: string) {
    return await db.query.portfolios.findFirst({
      where: (portfolios, { eq, and }) => and(
        eq(portfolios.userId, userId),
        eq(portfolios.isActive, true)
      ),
    });
  },
};

// Plan limits configuration - Updated to match pricing plans
export const planLimits = {
  FREE: {
    storageLimit: 0, // No image upload
    maxPortfolios: 1,
    maxTradesPerMonth: 15,
    maxPlaybooks: 1,
    features: [
      'basic_analytics',
      'manual_trade_entry',
    ],
    restrictions: [
      'no_image_upload',
      'no_realtime_data',
      'no_chart_data',
      'no_psychology_tracking',
      'no_multi_entry',
      'no_manual_close',
    ],
  },
  STARTER: {
    storageLimit: 524288000, // 500MB
    maxPortfolios: 3,
    maxTradesPerMonth: -1, // unlimited
    maxPlaybooks: 5,
    features: [
      'unlimited_trades',
      'psychology_tracking',
      'realtime_data',
      'full_entry_features',
      'image_upload',
      'multi_entry',
      'manual_close',
    ],
  },
  PRO: {
    storageLimit: 2147483648, // 2GB
    maxPortfolios: -1, // unlimited
    maxTradesPerMonth: -1, // unlimited
    maxPlaybooks: -1, // unlimited
    features: [
      'everything_in_starter',
      'unlimited_playbooks',
      'unlimited_portfolios',
      'advanced_analytics',
      'priority_support',
    ],
  },
} as const;
