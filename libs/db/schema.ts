import { 
  pgTable, 
  serial, 
  varchar, 
  text, 
  decimal, 
  timestamp, 
  integer,
  boolean,
  pgEnum
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const tradeTypeEnum = pgEnum('trade_type', ['buy', 'sell']);
export const tradeStatusEnum = pgEnum('trade_status', ['open', 'closed', 'cancelled']);
export const portfolioStatusEnum = pgEnum('portfolio_status', ['Active', 'Inactive', 'Demo']);
export const closeTypeEnum = pgEnum('close_type', ['manual', 'target', 'stop_loss', 'time_based']);
export const traderTypeEnum = pgEnum('trader_type', ['day_trade', 'swing_trade', 'position_trade', 'scalping', 'algorithmic']);
// Removed brokerEnum - now using flexible text field

// Portfolios table (Clerk manages users)
export const portfolios = pgTable('portfolios', {
  id: serial('id').primaryKey(),
  clerkUserId: text('clerk_user_id').notNull(), // Reference to Clerk user
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  currency: varchar('currency', { length: 10 }).default('USD').notNull(),
  timezone: varchar('timezone', { length: 10 }).default('+0').notNull(), // UTC offset like +7, -5, +0
  initialBalance: decimal('initial_balance', { precision: 15, scale: 2 }).default('0').notNull(),
  currentBalance: decimal('current_balance', { precision: 15, scale: 2 }).default('0').notNull(),
  totalPnl: decimal('total_pnl', { precision: 15, scale: 2 }).default('0').notNull(),
  totalTrades: integer('total_trades').default(0).notNull(),
  winRate: decimal('win_rate', { precision: 5, scale: 2 }).default('0'),
  broker: varchar('broker', { length: 100 }).default('demo').notNull(), // Flexible broker field
  leverage: integer('leverage').default(0).notNull(), // 0 = no leverage, 1+ = leverage amount
  riskPercentage: decimal('risk_percentage', { precision: 5, scale: 2 }).default('2.00'),
  traderTypes: text('trader_types'), // JSON array of selected trader types
  profitTargetPerDay: decimal('profit_target_per_day', { precision: 15, scale: 2 }), // Optional daily profit target
  maxLossPerDay: decimal('max_loss_per_day', { precision: 15, scale: 2 }), // Optional daily loss limit
  maxEntriesPerDay: integer('max_entries_per_day'), // Optional daily entry limit
  status: portfolioStatusEnum('status').default('Active').notNull(),
  isDefault: boolean('is_default').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Trades table
export const trades = pgTable('trades', {
  id: serial('id').primaryKey(),
  portfolioId: integer('portfolio_id').references(() => portfolios.id, { onDelete: 'cascade' }).notNull(),
  symbol: varchar('symbol', { length: 50 }).notNull(),
  tradeType: tradeTypeEnum('trade_type').notNull(),
  entryPrice: decimal('entry_price', { precision: 15, scale: 8 }).notNull(),
  exitPrice: decimal('exit_price', { precision: 15, scale: 8 }),
  quantity: decimal('quantity', { precision: 15, scale: 8 }).notNull(),
  pnl: decimal('pnl', { precision: 15, scale: 2 }),
  pnlPercentage: decimal('pnl_percentage', { precision: 8, scale: 4 }),
  fee: decimal('fee', { precision: 15, scale: 2 }).default('0').notNull(),
  status: tradeStatusEnum('status').default('open').notNull(),
  closeType: closeTypeEnum('close_type'),
  isManualClose: boolean('is_manual_close').default(false).notNull(),
  stopLoss: decimal('stop_loss', { precision: 15, scale: 8 }),
  takeProfit: decimal('take_profit', { precision: 15, scale: 8 }),
  riskAmount: decimal('risk_amount', { precision: 15, scale: 2 }),
  riskPercentage: decimal('risk_percentage', { precision: 5, scale: 2 }),
  riskRewardRatio: decimal('risk_reward_ratio', { precision: 8, scale: 2 }),
  entryDate: timestamp('entry_date').defaultNow().notNull(),
  exitDate: timestamp('exit_date'),
  notes: text('notes'),
  tags: text('tags'), // JSON string for trade tags
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Trade targets table (for multiple profit targets)
export const tradeTargets = pgTable('trade_targets', {
  id: serial('id').primaryKey(),
  tradeId: integer('trade_id').references(() => trades.id, { onDelete: 'cascade' }).notNull(),
  targetPrice: decimal('target_price', { precision: 15, scale: 8 }).notNull(),
  targetPercentage: decimal('target_percentage', { precision: 5, scale: 2 }),
  isHit: timestamp('is_hit'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Trade entries table (for multiple entries)
export const tradeEntries = pgTable('trade_entries', {
  id: serial('id').primaryKey(),
  tradeId: integer('trade_id').references(() => trades.id, { onDelete: 'cascade' }).notNull(),
  entryPrice: decimal('entry_price', { precision: 15, scale: 8 }).notNull(),
  quantity: decimal('quantity', { precision: 15, scale: 8 }).notNull(),
  percentage: decimal('percentage', { precision: 5, scale: 2 }), // Percentage of total position
  entryDate: timestamp('entry_date').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Manual closes table (for tracking manual close events)
export const manualCloses = pgTable('manual_closes', {
  id: serial('id').primaryKey(),
  tradeId: integer('trade_id').references(() => trades.id, { onDelete: 'cascade' }).notNull(),
  closePrice: decimal('close_price', { precision: 15, scale: 8 }).notNull(),
  quantity: decimal('quantity', { precision: 15, scale: 8 }).notNull(),
  percentage: decimal('percentage', { precision: 5, scale: 2 }).notNull(), // Percentage closed
  pnl: decimal('pnl', { precision: 15, scale: 2 }).notNull(),
  pnlPercentage: decimal('pnl_percentage', { precision: 8, scale: 4 }),
  reason: varchar('reason', { length: 100 }), // Reason for manual close
  notes: text('notes'),
  closeDate: timestamp('close_date').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Trading strategies table
export const strategies = pgTable('strategies', {
  id: serial('id').primaryKey(),
  clerkUserId: text('clerk_user_id').notNull(), // Reference to Clerk user
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  rules: text('rules'),
  winRate: decimal('win_rate', { precision: 5, scale: 2 }),
  avgRiskReward: decimal('avg_risk_reward', { precision: 8, scale: 2 }),
  totalTrades: integer('total_trades').default(0),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Trade notes/journal entries
export const tradeNotes = pgTable('trade_notes', {
  id: serial('id').primaryKey(),
  tradeId: integer('trade_id').references(() => trades.id, { onDelete: 'cascade' }).notNull(),
  noteType: varchar('note_type', { length: 50 }).notNull(), // 'pre_trade', 'during_trade', 'post_trade', 'manual_close'
  content: text('content').notNull(),
  isImportant: boolean('is_important').default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Trade images/screenshots
export const tradeImages = pgTable('trade_images', {
  id: serial('id').primaryKey(),
  tradeId: integer('trade_id').references(() => trades.id, { onDelete: 'cascade' }).notNull(),
  imageUrl: varchar('image_url', { length: 500 }).notNull(),
  imageType: varchar('image_type', { length: 50 }), // 'entry_chart', 'exit_chart', 'analysis', 'manual_close'
  description: text('description'),
  fileSize: integer('file_size'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const portfoliosRelations = relations(portfolios, ({ many }) => ({
  trades: many(trades),
}));

export const tradesRelations = relations(trades, ({ one, many }) => ({
  portfolio: one(portfolios, {
    fields: [trades.portfolioId],
    references: [portfolios.id],
  }),
  targets: many(tradeTargets),
  entries: many(tradeEntries),
  manualCloses: many(manualCloses),
  notes: many(tradeNotes),
  images: many(tradeImages),
}));

export const tradeTargetsRelations = relations(tradeTargets, ({ one }) => ({
  trade: one(trades, {
    fields: [tradeTargets.tradeId],
    references: [trades.id],
  }),
}));

export const tradeEntriesRelations = relations(tradeEntries, ({ one }) => ({
  trade: one(trades, {
    fields: [tradeEntries.tradeId],
    references: [trades.id],
  }),
}));

export const manualClosesRelations = relations(manualCloses, ({ one }) => ({
  trade: one(trades, {
    fields: [manualCloses.tradeId],
    references: [trades.id],
  }),
}));

export const strategiesRelations = relations(strategies, ({ many }) => ({
  // Add any relations to strategies if needed
}));

export const tradeNotesRelations = relations(tradeNotes, ({ one }) => ({
  trade: one(trades, {
    fields: [tradeNotes.tradeId],
    references: [trades.id],
  }),
}));

export const tradeImagesRelations = relations(tradeImages, ({ one }) => ({
  trade: one(trades, {
    fields: [tradeImages.tradeId],
    references: [trades.id],
  }),
}));

// Export types
export type Portfolio = typeof portfolios.$inferSelect;
export type NewPortfolio = typeof portfolios.$inferInsert;

export type Trade = typeof trades.$inferSelect;
export type NewTrade = typeof trades.$inferInsert;

export type TradeTarget = typeof tradeTargets.$inferSelect;
export type NewTradeTarget = typeof tradeTargets.$inferInsert;

export type TradeEntry = typeof tradeEntries.$inferSelect;
export type NewTradeEntry = typeof tradeEntries.$inferInsert;

export type ManualClose = typeof manualCloses.$inferSelect;
export type NewManualClose = typeof manualCloses.$inferInsert;

export type Strategy = typeof strategies.$inferSelect;
export type NewStrategy = typeof strategies.$inferInsert;

export type TradeNote = typeof tradeNotes.$inferSelect;
export type NewTradeNote = typeof tradeNotes.$inferInsert;

export type TradeImage = typeof tradeImages.$inferSelect;
export type NewTradeImage = typeof tradeImages.$inferInsert;