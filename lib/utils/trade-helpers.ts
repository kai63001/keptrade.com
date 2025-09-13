import { db } from '@/lib/db';
import * as schema from '@/lib/db/schema';
import { Trade } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { PnLCalculator } from './pnl-calculator';

export const tradeHelpers = {
  async createTrade({
    portfolioId,
    symbol,
    type,
    quantity,
    price,
    stopLoss,
    takeProfitLevels,
    fees = 0,
    notes,
    tags,
    executionTime,
  }: {
    portfolioId: string;
    symbol: string;
    type: 'BUY' | 'SELL';
    quantity: number;
    price: number;
    stopLoss?: number;
    takeProfitLevels?: Array<{ level: number; price: number; quantity: number }>;
    fees?: number;
    notes?: string;
    tags?: string[];
    executionTime: Date;
  }) {
    // Create main trade record
    const [trade] = await db.insert(schema.trades).values({
      portfolioId,
      symbol,
      type,
      initialQuantity: quantity.toString(),
      currentQuantity: quantity.toString(),
      averageEntryPrice: price.toString(),
      stopLoss: stopLoss?.toString(),
      status: 'PENDING',
      totalFees: fees.toString(),
      notes,
      tags: JSON.stringify(tags || []),
      openTime: executionTime,
    }).returning();

    // Create initial entry record
    await db.insert(schema.tradeEntries).values({
      tradeId: trade.id,
      type: 'ENTRY',
      quantity: quantity.toString(),
      price: price.toString(),
      fees: fees.toString(),
      executionTime,
      notes: 'Initial entry',
    });

    // Create take profit levels if provided
    if (takeProfitLevels && takeProfitLevels.length > 0) {
      await db.insert(schema.takeProfitLevels).values(
        takeProfitLevels.map(tp => ({
          tradeId: trade.id,
          level: tp.level,
          price: tp.price.toString(),
          quantity: tp.quantity.toString(),
        }))
      );
    }

    return trade;
  },

  // Add additional entry to existing trade (scaling in)
  async addEntry({
    tradeId,
    quantity,
    price,
    fees = 0,
    executionTime,
    notes,
  }: {
    tradeId: string;
    quantity: number;
    price: number;
    fees?: number;
    executionTime: Date;
    notes?: string;
  }) {
    // Get current trade
    const trade = await db.query.trades.findFirst({
      where: eq(schema.trades.id, tradeId),
    });

    if (!trade) throw new Error('Trade not found');

    const currentQuantity = parseFloat(trade.currentQuantity);
    const currentAvgPrice = parseFloat(trade.averageEntryPrice || '0');
    const currentFees = parseFloat(trade.totalFees || '0');

    // Calculate new average entry price
    const totalValue = (currentQuantity * currentAvgPrice) + (quantity * price);
    const newQuantity = currentQuantity + quantity;
    const newAvgPrice = totalValue / newQuantity;

    // Update trade record
    await db.update(schema.trades)
      .set({
        currentQuantity: newQuantity.toString(),
        averageEntryPrice: newAvgPrice.toString(),
        totalFees: (currentFees + fees).toString(),
        updatedAt: new Date(),
      })
      .where(eq(schema.trades.id, tradeId));

    // Create entry record
    await db.insert(schema.tradeEntries).values({
      tradeId,
      type: 'ENTRY',
      quantity: quantity.toString(),
      price: price.toString(),
      fees: fees.toString(),
      executionTime,
      notes: notes || 'Additional entry',
    });
  },

  // Partial or full exit from trade
  async exitTrade({
    tradeId,
    quantity,
    price,
    fees = 0,
    executionTime,
    notes,
  }: {
    tradeId: string;
    quantity: number;
    price: number;
    fees?: number;
    executionTime: Date;
    notes?: string;
  }) {
    // Get current trade
    const trade = await db.query.trades.findFirst({
      where: eq(schema.trades.id, tradeId),
    });

    if (!trade) throw new Error('Trade not found');

    const currentQuantity = parseFloat(trade.currentQuantity);
    const avgEntryPrice = parseFloat(trade.averageEntryPrice || '0');
    const currentRealizedPnl = parseFloat(trade.realizedPnl || '0');
    const currentFees = parseFloat(trade.totalFees || '0');

    if (quantity > currentQuantity) {
      throw new Error('Cannot exit more quantity than available');
    }

    // Calculate P&L for this exit using proper forex calculation
    let exitPnl: number;
    try {
      const pnlResult = PnLCalculator.calculatePnL({
        symbol: trade.symbol,
        tradeType: trade.type,
        lotSize: quantity,
        entryPrice: avgEntryPrice,
        exitPrice: price,
        fees
      });
      exitPnl = pnlResult.pnl;
    } catch (error) {
      // Fallback to simple calculation if symbol not found
      console.warn(`PnL calculation failed for ${trade.symbol}, using simple calculation:`, error);
      const pnlMultiplier = trade.type === 'BUY' ? 1 : -1;
      exitPnl = (price - avgEntryPrice) * quantity * pnlMultiplier - fees;
    }
    const newQuantity = currentQuantity - quantity;
    const newRealizedPnl = currentRealizedPnl + exitPnl;

    // Calculate average exit price
    let newAvgExitPrice = price;
    if (trade.averageExitPrice) {
      const exitedQuantity = parseFloat(trade.initialQuantity) - newQuantity;
      const previousExitQuantity = exitedQuantity - quantity;
      const previousExitValue = previousExitQuantity * parseFloat(trade.averageExitPrice);
      const totalExitValue = previousExitValue + (quantity * price);
      newAvgExitPrice = totalExitValue / exitedQuantity;
    }

    // Update trade record
    const updateData: Partial<Trade> = {
      currentQuantity: newQuantity.toString(),
      realizedPnl: newRealizedPnl.toString(),
      totalFees: (currentFees + fees).toString(),
      averageExitPrice: newAvgExitPrice.toString(),
      updatedAt: new Date(),
    };

    // If fully closed, update status and close time
    if (newQuantity === 0) {
      updateData.status = 'COMPLETED';
      updateData.closeTime = executionTime;
    }

    await db.update(schema.trades)
      .set(updateData)
      .where(eq(schema.trades.id, tradeId));

    // Create exit record
    await db.insert(schema.tradeEntries).values({
      tradeId,
      type: 'EXIT',
      quantity: quantity.toString(),
      price: price.toString(),
      fees: fees.toString(),
      pnl: exitPnl.toString(),
      executionTime,
      notes: notes || 'Exit',
    });
  },

  // Hit a take profit level
  async hitTakeProfit({
    tradeId,
    level,
    actualPrice,
    hitTime,
  }: {
    tradeId: string;
    level: number;
    actualPrice: number;
    hitTime: Date;
  }) {
    // Get the TP level
    const tpLevel = await db.query.takeProfitLevels.findFirst({
      where: and(
        eq(schema.takeProfitLevels.tradeId, tradeId),
        eq(schema.takeProfitLevels.level, level)
      ),
    });

    if (!tpLevel) throw new Error('Take profit level not found');

    const quantity = parseFloat(tpLevel.quantity);

    // Exit the trade at this level
    await this.exitTrade({
      tradeId,
      quantity,
      price: actualPrice,
      executionTime: hitTime,
      notes: `Take profit ${level} hit`,
    });

    // Mark TP level as hit
    await db.update(schema.takeProfitLevels)
      .set({
        isHit: true,
        hitTime,
        actualPrice: actualPrice.toString(),
      })
      .where(eq(schema.takeProfitLevels.id, tpLevel.id));
  },

  // Get complete trade data with all entries and TP levels
  async getTradeWithDetails(tradeId: string) {
    return await db.query.trades.findFirst({
      where: eq(schema.trades.id, tradeId),
      with: {
        entries: {
          orderBy: (entries, { asc }) => [asc(entries.executionTime)],
        },
        takeProfitLevels: {
          orderBy: (levels, { asc }) => [asc(levels.level)],
        },
        psychology: true,
        files: true,
      },
    });
  },

  // Format time for user's timezone
  formatTimeForUser(date: Date, timezone: string, timeFormat: '12h' | '24h' = '12h') {
    const options: Intl.DateTimeFormatOptions = {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: timeFormat === '12h',
    };

    return new Intl.DateTimeFormat('en-US', options).format(date);
  },

  // Convert user local time to UTC for storage
  convertToUTC(localTime: Date): Date {
    // This is a simplified conversion - in production you'd use a library like date-fns-tz
    return new Date(localTime.toLocaleString('en-US', { timeZone: 'UTC' }));
  },

  // Get user timezone from database
  async getUserTimezone(userId: string): Promise<string> {
    const user = await db.query.users.findFirst({
      where: eq(schema.users.id, userId),
      columns: { timezone: true },
    });
    
    return user?.timezone || 'UTC';
  },
};