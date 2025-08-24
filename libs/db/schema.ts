import { 
  pgTable, 
  serial, 
  varchar, 
  text, 
  decimal, 
  timestamp, 
  integer,
  pgEnum
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const tradeTypeEnum = pgEnum('trade_type', ['buy', 'sell']);
export const tradeStatusEnum = pgEnum('trade_status', ['open', 'closed', 'cancelled']);
export const portfolioStatusEnum = pgEnum('portfolio_status', ['Active', 'Inactive', 'Demo']);

// Users table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  clerkId: varchar('clerk_id', { length: 255 }).notNull().unique(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Portfolios table
export const portfolios = pgTable('portfolios', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  currency: varchar('currency', { length: 10 }).default('USD').notNull(),
  initialBalance: decimal('initial_balance', { precision: 15, scale: 2 }).default('0').notNull(),
  currentBalance: decimal('current_balance', { precision: 15, scale: 2 }).default('0').notNull(),
  status: portfolioStatusEnum('status').default('Active').notNull(),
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
  fee: decimal('fee', { precision: 15, scale: 2 }).default('0').notNull(),
  status: tradeStatusEnum('status').default('open').notNull(),
  entryDate: timestamp('entry_date').defaultNow().notNull(),
  exitDate: timestamp('exit_date'),
  notes: text('notes'),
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
  entryDate: timestamp('entry_date').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Trading strategies table
export const strategies = pgTable('strategies', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  rules: text('rules'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Trade notes/journal entries
export const tradeNotes = pgTable('trade_notes', {
  id: serial('id').primaryKey(),
  tradeId: integer('trade_id').references(() => trades.id, { onDelete: 'cascade' }).notNull(),
  noteType: varchar('note_type', { length: 50 }).notNull(), // 'pre_trade', 'during_trade', 'post_trade'
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Trade images/screenshots
export const tradeImages = pgTable('trade_images', {
  id: serial('id').primaryKey(),
  tradeId: integer('trade_id').references(() => trades.id, { onDelete: 'cascade' }).notNull(),
  imageUrl: varchar('image_url', { length: 500 }).notNull(),
  imageType: varchar('image_type', { length: 50 }), // 'entry_chart', 'exit_chart', 'analysis'
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  portfolios: many(portfolios),
  strategies: many(strategies),
}));

export const portfoliosRelations = relations(portfolios, ({ one, many }) => ({
  user: one(users, {
    fields: [portfolios.userId],
    references: [users.id],
  }),
  trades: many(trades),
}));

export const tradesRelations = relations(trades, ({ one, many }) => ({
  portfolio: one(portfolios, {
    fields: [trades.portfolioId],
    references: [portfolios.id],
  }),
  targets: many(tradeTargets),
  entries: many(tradeEntries),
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

export const strategiesRelations = relations(strategies, ({ one }) => ({
  user: one(users, {
    fields: [strategies.userId],
    references: [users.id],
  }),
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
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Portfolio = typeof portfolios.$inferSelect;
export type NewPortfolio = typeof portfolios.$inferInsert;

export type Trade = typeof trades.$inferSelect;
export type NewTrade = typeof trades.$inferInsert;

export type TradeTarget = typeof tradeTargets.$inferSelect;
export type NewTradeTarget = typeof tradeTargets.$inferInsert;

export type TradeEntry = typeof tradeEntries.$inferSelect;
export type NewTradeEntry = typeof tradeEntries.$inferInsert;

export type Strategy = typeof strategies.$inferSelect;
export type NewStrategy = typeof strategies.$inferInsert;

export type TradeNote = typeof tradeNotes.$inferSelect;
export type NewTradeNote = typeof tradeNotes.$inferInsert;

export type TradeImage = typeof tradeImages.$inferSelect;
export type NewTradeImage = typeof tradeImages.$inferInsert;