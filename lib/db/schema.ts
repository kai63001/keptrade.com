import { pgTable, text, timestamp, uuid, integer, decimal, boolean, bigint, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const userPlanEnum = pgEnum('user_plan', ['FREE', 'PRO', 'PREMIUM']);
export const accountTypeEnum = pgEnum('account_type', ['FUNDED_ACCOUNT', 'PERSONAL', 'DEMO', 'LIVE']);
export const currencyEnum = pgEnum('currency', ['USD', 'EUR', 'GBP', 'THB']);
export const tradeStatusEnum = pgEnum('trade_status', ['PENDING', 'PARTIAL', 'COMPLETED', 'CANCELLED']);
export const tradeTypeEnum = pgEnum('trade_type', ['BUY', 'SELL']);
export const fileTypeEnum = pgEnum('file_type', ['IMAGE', 'DOCUMENT', 'SCREENSHOT']);
export const portfolioTransactionTypeEnum = pgEnum('portfolio_transaction_type', ['DEPOSIT', 'WITHDRAW']);

// Users table
export const users = pgTable('users', {
  id: text('id').primaryKey(), // Clerk user ID
  email: text('email').notNull().unique(),
  firstName: text('first_name'),
  lastName: text('last_name'),
  imageUrl: text('image_url'),
  plan: userPlanEnum('plan').notNull().default('FREE'),
  storageUsed: bigint('storage_used', { mode: 'number' }).notNull().default(0), // bytes
  storageLimit: bigint('storage_limit', { mode: 'number' }).notNull().default(0), // 0 bytes for FREE plan (no uploads)
  timezone: text('timezone').notNull().default('UTC'),
  dateFormat: text('date_format').notNull().default('MM/DD/YYYY'), // User preferred date format
  timeFormat: text('time_format').notNull().default('12h'), // '12h' or '24h'
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// User subscriptions
export const subscriptions = pgTable('subscriptions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  plan: userPlanEnum('plan').notNull(),
  status: text('status').notNull(), // active, cancelled, past_due, etc.
  currentPeriodStart: timestamp('current_period_start').notNull(),
  currentPeriodEnd: timestamp('current_period_end').notNull(),
  cancelAtPeriodEnd: boolean('cancel_at_period_end').notNull().default(false),
  stripeCustomerId: text('stripe_customer_id'),
  stripeSubscriptionId: text('stripe_subscription_id'),
  stripePriceId: text('stripe_price_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Portfolios table
export const portfolios = pgTable('portfolios', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  accountType: accountTypeEnum('account_type').notNull(),
  balance: decimal('balance', { precision: 15, scale: 2 }).notNull(),
  currency: currencyEnum('currency').notNull().default('USD'),
  color: text('color').notNull().default('blue'),
  isActive: boolean('is_active').notNull().default(false), // Only one active portfolio per user
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const portfolioTransactions = pgTable('portfolio_transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  portfolioId: uuid('portfolio_id').notNull().references(() => portfolios.id, { onDelete: 'cascade' }),
  type: portfolioTransactionTypeEnum('type').notNull(),
  amount: decimal('amount', { precision: 15, scale: 2 }).notNull(),
  occurredAt: timestamp('occurred_at').notNull(),
  title: text('title'),
  note: text('note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Main trades table - represents a complete trading position
export const trades = pgTable('trades', {
  id: uuid('id').defaultRandom().primaryKey(),
  portfolioId: uuid('portfolio_id').notNull().references(() => portfolios.id, { onDelete: 'cascade' }),
  symbol: text('symbol').notNull(), // e.g., AAPL, EURUSD, BTCUSDT
  type: tradeTypeEnum('type').notNull(), // BUY or SELL
  initialQuantity: decimal('initial_quantity', { precision: 15, scale: 8 }).notNull(), // Original position size
  currentQuantity: decimal('current_quantity', { precision: 15, scale: 8 }).notNull(), // Remaining position size
  averageEntryPrice: decimal('average_entry_price', { precision: 15, scale: 8 }), // Calculated from entries
  averageExitPrice: decimal('average_exit_price', { precision: 15, scale: 8 }), // Calculated from exits
  stopLoss: decimal('stop_loss', { precision: 15, scale: 8 }),
  status: tradeStatusEnum('status').notNull().default('PENDING'),
  realizedPnl: decimal('realized_pnl', { precision: 15, scale: 2 }).default('0'), // From closed portions
  unrealizedPnl: decimal('unrealized_pnl', { precision: 15, scale: 2 }).default('0'), // From open portions
  totalFees: decimal('total_fees', { precision: 15, scale: 2 }).default('0'), // Sum of all entry/exit fees
  notes: text('notes'),
  openTime: timestamp('open_time').notNull(), // When first entry was made
  closeTime: timestamp('close_time'), // When last portion was closed
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Trade entries table - multiple entries for a single trade (scaling in/out)
export const tradeEntries = pgTable('trade_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  tradeId: uuid('trade_id').notNull().references(() => trades.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // 'ENTRY' or 'EXIT'
  quantity: decimal('quantity', { precision: 15, scale: 8 }).notNull(),
  price: decimal('price', { precision: 15, scale: 8 }).notNull(),
  fees: decimal('fees', { precision: 15, scale: 2 }).default('0'),
  pnl: decimal('pnl', { precision: 15, scale: 2 }), // Only for EXIT entries
  executionTime: timestamp('execution_time').notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Take profit levels table - multiple TP levels for advanced trading
export const takeProfitLevels = pgTable('take_profit_levels', {
  id: uuid('id').defaultRandom().primaryKey(),
  tradeId: uuid('trade_id').notNull().references(() => trades.id, { onDelete: 'cascade' }),
  level: integer('level').notNull(), // TP1, TP2, TP3, etc.
  price: decimal('price', { precision: 15, scale: 8 }).notNull(),
  quantity: decimal('quantity', { precision: 15, scale: 8 }).notNull(), // Portion to close at this level
  isHit: boolean('is_hit').notNull().default(false),
  hitTime: timestamp('hit_time'),
  actualPrice: decimal('actual_price', { precision: 15, scale: 8 }), // Actual execution price if hit
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Playbooks table - User-created trading strategies/setups
export const playbooks = pgTable('playbooks', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  tradingRules: text('trading_rules'), // JSON string of grouped rules
  isActive: boolean('is_active').notNull().default(true),
  usageCount: integer('usage_count').notNull().default(0), // Track how often it's used
  successRate: decimal('success_rate', { precision: 5, scale: 2 }), // Calculated success rate
  avgPnl: decimal('avg_pnl', { precision: 15, scale: 2 }), // Average P&L when using this playbook
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Trade-Playbook relationship table with rule completion tracking
export const tradePlaybooks = pgTable('trade_playbooks', {
  id: uuid('id').defaultRandom().primaryKey(),
  tradeId: uuid('trade_id').notNull().references(() => trades.id, { onDelete: 'cascade' }),
  playbookId: uuid('playbook_id').notNull().references(() => playbooks.id, { onDelete: 'cascade' }),
  ruleCompletions: text('rule_completions'), // JSON object storing rule group completions: {"entryRules": ["rule1", "rule2"], "exitRules": [...], ...}
  overallCompliance: boolean('overall_compliance'), // Whether all required rules were followed
  complianceNotes: text('compliance_notes'), // Additional notes about rule adherence
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Trade psychology/emotion tracking - Enhanced (removed playbook reference as it's now in separate table)
export const tradePsychology = pgTable('trade_psychology', {
  id: uuid('id').defaultRandom().primaryKey(),
  tradeId: uuid('trade_id').notNull().references(() => trades.id, { onDelete: 'cascade' }),
  emotionBefore: text('emotion_before'), // confident, anxious, excited, fearful, greedy, patient, etc.
  emotionAfter: text('emotion_after'),
  confidenceLevel: integer('confidence_level'), // 1-10 scale
  wasPlanned: boolean('was_planned').notNull().default(true),
  followedRules: boolean('followed_rules').notNull().default(true),
  marketCondition: text('market_condition'), // trending, ranging, volatile, calm
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Trading journal entries - Enhanced for comprehensive journaling
export const tradeJournal = pgTable('trade_journal', {
  id: uuid('id').defaultRandom().primaryKey(),
  tradeId: uuid('trade_id').notNull().references(() => trades.id, { onDelete: 'cascade' }),
  journalEntry: text('journal_entry'), // Detailed analysis
  quickNotes: text('quick_notes'), // Brief notes
  lessonsLearned: text('lessons_learned'), // What was learned from this trade
  whatWentWell: text('what_went_well'), // Positive aspects
  whatToImprove: text('what_to_improve'), // Areas for improvement
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Manual close records - for partial manual exits
export const manualCloses = pgTable('manual_closes', {
  id: uuid('id').defaultRandom().primaryKey(),
  tradeId: uuid('trade_id').notNull().references(() => trades.id, { onDelete: 'cascade' }),
  price: decimal('price', { precision: 15, scale: 8 }).notNull(),
  quantity: decimal('quantity', { precision: 15, scale: 8 }).notNull(),
  pnl: decimal('pnl', { precision: 15, scale: 2 }),
  fees: decimal('fees', { precision: 15, scale: 2 }).default('0'),
  executionTime: timestamp('execution_time').notNull(),
  reason: text('reason'), // Why was it manually closed
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// File storage table
export const files = pgTable('files', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tradeId: uuid('trade_id').references(() => trades.id, { onDelete: 'cascade' }), // Optional - files can be trade-specific
  fileName: text('file_name').notNull(),
  originalName: text('original_name').notNull(),
  fileType: fileTypeEnum('file_type').notNull(),
  mimeType: text('mime_type').notNull(),
  fileSize: bigint('file_size', { mode: 'number' }).notNull(), // bytes
  fileUrl: text('file_url').notNull(), // S3 or storage URL
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Trading journal entries
export const journalEntries = pgTable('journal_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  portfolioId: uuid('portfolio_id').notNull().references(() => portfolios.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  content: text('content').notNull(),
  date: timestamp('date').notNull(),
  tags: text('tags'), // JSON array of tags
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Trading goals and milestones
export const goals = pgTable('goals', {
  id: uuid('id').defaultRandom().primaryKey(),
  portfolioId: uuid('portfolio_id').notNull().references(() => portfolios.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description'),
  targetValue: decimal('target_value', { precision: 15, scale: 2 }),
  currentValue: decimal('current_value', { precision: 15, scale: 2 }).default('0'),
  targetDate: timestamp('target_date'),
  isCompleted: boolean('is_completed').notNull().default(false),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Storage usage tracking
export const storageUsage = pgTable('storage_usage', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  fileId: uuid('file_id').notNull().references(() => files.id, { onDelete: 'cascade' }),
  sizeBytes: bigint('size_bytes', { mode: 'number' }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Orders table for sales management
export const orders = pgTable('orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  orderNumber: text('order_number').notNull().unique(), // Generated order number
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email'),
  customerPhone: text('customer_phone'),
  items: text('items').notNull(), // JSON string of ordered items
  totalAmount: decimal('total_amount', { precision: 10, scale: 2 }).notNull(),
  currency: currencyEnum('currency').notNull().default('USD'),
  status: text('status').notNull().default('pending'), // pending, processing, completed, cancelled
  paymentStatus: text('payment_status').notNull().default('unpaid'), // unpaid, paid, refunded
  notes: text('notes'),
  queue: integer('queue').notNull().default(0), // For sorting by queue
  canReprint: boolean('can_reprint').notNull().default(true),
  lastPrintedAt: timestamp('last_printed_at'),
  printCount: integer('print_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// User preferences
export const userPreferences = pgTable('user_preferences', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }).unique(),
  theme: text('theme').notNull().default('system'), // 'light', 'dark', 'system'
  emailNotifications: boolean('email_notifications').notNull().default(true),
  pushNotifications: boolean('push_notifications').notNull().default(true),
  tradeReminders: boolean('trade_reminders').notNull().default(true),
  weekendMode: boolean('weekend_mode').notNull().default(false),
  autoBackup: boolean('auto_backup').notNull().default(true),
  breakevenType: text('breakeven_type').notNull().default('amount'),
  breakevenFrom: decimal('breakeven_from', { precision: 10, scale: 2 }).notNull().default('-10.00'),
  breakevenTo: decimal('breakeven_to', { precision: 10, scale: 2 }).notNull().default('10.00'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  portfolios: many(portfolios),
  files: many(files),
  subscription: one(subscriptions),
  storageUsage: many(storageUsage),
  preferences: one(userPreferences),
  playbooks: many(playbooks),
  orders: many(orders),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  user: one(users, {
    fields: [subscriptions.userId],
    references: [users.id],
  }),
}));

export const portfoliosRelations = relations(portfolios, ({ one, many }) => ({
  user: one(users, {
    fields: [portfolios.userId],
    references: [users.id],
  }),
  trades: many(trades),
  journalEntries: many(journalEntries),
  goals: many(goals),
  transactions: many(portfolioTransactions),
}));

export const portfolioTransactionsRelations = relations(portfolioTransactions, ({ one }) => ({
  portfolio: one(portfolios, {
    fields: [portfolioTransactions.portfolioId],
    references: [portfolios.id],
  }),
}));

export const tradesRelations = relations(trades, ({ one, many }) => ({
  portfolio: one(portfolios, {
    fields: [trades.portfolioId],
    references: [portfolios.id],
  }),
  psychology: one(tradePsychology),
  journal: one(tradeJournal),
  files: many(files),
  entries: many(tradeEntries),
  takeProfitLevels: many(takeProfitLevels),
  manualCloses: many(manualCloses),
  tradePlaybooks: many(tradePlaybooks),
}));

export const tradeEntriesRelations = relations(tradeEntries, ({ one }) => ({
  trade: one(trades, {
    fields: [tradeEntries.tradeId],
    references: [trades.id],
  }),
}));

export const takeProfitLevelsRelations = relations(takeProfitLevels, ({ one }) => ({
  trade: one(trades, {
    fields: [takeProfitLevels.tradeId],
    references: [trades.id],
  }),
}));

export const playbooksRelations = relations(playbooks, ({ one, many }) => ({
  user: one(users, {
    fields: [playbooks.userId],
    references: [users.id],
  }),
  tradePlaybooks: many(tradePlaybooks),
}));

export const tradePlaybooksRelations = relations(tradePlaybooks, ({ one }) => ({
  trade: one(trades, {
    fields: [tradePlaybooks.tradeId],
    references: [trades.id],
  }),
  playbook: one(playbooks, {
    fields: [tradePlaybooks.playbookId],
    references: [playbooks.id],
  }),
}));

export const tradePsychologyRelations = relations(tradePsychology, ({ one }) => ({
  trade: one(trades, {
    fields: [tradePsychology.tradeId],
    references: [trades.id],
  }),
}));

export const tradeJournalRelations = relations(tradeJournal, ({ one }) => ({
  trade: one(trades, {
    fields: [tradeJournal.tradeId],
    references: [trades.id],
  }),
}));

export const manualClosesRelations = relations(manualCloses, ({ one }) => ({
  trade: one(trades, {
    fields: [manualCloses.tradeId],
    references: [trades.id],
  }),
}));

export const filesRelations = relations(files, ({ one }) => ({
  user: one(users, {
    fields: [files.userId],
    references: [users.id],
  }),
  trade: one(trades, {
    fields: [files.tradeId],
    references: [trades.id],
  }),
  storageUsage: one(storageUsage, {
    fields: [files.id],
    references: [storageUsage.fileId],
  }),
}));

export const journalEntriesRelations = relations(journalEntries, ({ one }) => ({
  portfolio: one(portfolios, {
    fields: [journalEntries.portfolioId],
    references: [portfolios.id],
  }),
}));

export const goalsRelations = relations(goals, ({ one }) => ({
  portfolio: one(portfolios, {
    fields: [goals.portfolioId],
    references: [portfolios.id],
  }),
}));

export const storageUsageRelations = relations(storageUsage, ({ one }) => ({
  user: one(users, {
    fields: [storageUsage.userId],
    references: [users.id],
  }),
  file: one(files, {
    fields: [storageUsage.fileId],
    references: [files.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
}));

export const userPreferencesRelations = relations(userPreferences, ({ one }) => ({
  user: one(users, {
    fields: [userPreferences.userId],
    references: [users.id],
  }),
}));

// Types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Subscription = typeof subscriptions.$inferSelect;
export type NewSubscription = typeof subscriptions.$inferInsert;
export type Portfolio = typeof portfolios.$inferSelect;
export type NewPortfolio = typeof portfolios.$inferInsert;
export type PortfolioTransaction = typeof portfolioTransactions.$inferSelect;
export type NewPortfolioTransaction = typeof portfolioTransactions.$inferInsert;
export type Trade = typeof trades.$inferSelect;
export type NewTrade = typeof trades.$inferInsert;
export type TradeEntry = typeof tradeEntries.$inferSelect;
export type NewTradeEntry = typeof tradeEntries.$inferInsert;
export type TakeProfitLevel = typeof takeProfitLevels.$inferSelect;
export type NewTakeProfitLevel = typeof takeProfitLevels.$inferInsert;
export type Playbook = typeof playbooks.$inferSelect;
export type NewPlaybook = typeof playbooks.$inferInsert;
export type TradePlaybook = typeof tradePlaybooks.$inferSelect;
export type NewTradePlaybook = typeof tradePlaybooks.$inferInsert;
export type TradePsychology = typeof tradePsychology.$inferSelect;
export type NewTradePsychology = typeof tradePsychology.$inferInsert;
export type TradeJournal = typeof tradeJournal.$inferSelect;
export type NewTradeJournal = typeof tradeJournal.$inferInsert;
export type ManualClose = typeof manualCloses.$inferSelect;
export type NewManualClose = typeof manualCloses.$inferInsert;
export type File = typeof files.$inferSelect;
export type NewFile = typeof files.$inferInsert;
export type JournalEntry = typeof journalEntries.$inferSelect;
export type NewJournalEntry = typeof journalEntries.$inferInsert;
export type Goal = typeof goals.$inferSelect;
export type NewGoal = typeof goals.$inferInsert;
export type StorageUsage = typeof storageUsage.$inferSelect;
export type NewStorageUsage = typeof storageUsage.$inferInsert;
export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;
export type UserPreferences = typeof userPreferences.$inferSelect;
export type NewUserPreferences = typeof userPreferences.$inferInsert;
