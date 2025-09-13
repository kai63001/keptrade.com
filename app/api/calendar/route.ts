import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, tradeEntries, portfolios, takeProfitLevels, manualCloses } from '@/lib/db/schema';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import { startOfDay, endOfDay, parseISO } from 'date-fns';

// P&L Calculator for different trading instruments
class TradingCalculator {
  // Calculate P&L based on instrument type
  static calculatePnL(
    symbol: string,
    type: 'BUY' | 'SELL',
    entryPrice: number,
    exitPrice: number,
    quantity: number
  ): number {
    const instrumentType = this.getInstrumentType(symbol);

    switch (instrumentType) {
      case 'FOREX':
        return this.calculateForexPnL(type, entryPrice, exitPrice, quantity, symbol);

      case 'CRYPTO':
        return this.calculateCryptoPnL(type, entryPrice, exitPrice, quantity);

      case 'INDEX':
        return this.calculateIndexPnL(type, entryPrice, exitPrice, quantity, symbol);

      case 'COMMODITY':
        return this.calculateCommodityPnL(type, entryPrice, exitPrice, quantity, symbol);

      case 'STOCK':
        return this.calculateStockPnL(type, entryPrice, exitPrice, quantity);

      default:
        return this.calculateStockPnL(type, entryPrice, exitPrice, quantity);
    }
  }

  // Determine instrument type from symbol
  static getInstrumentType(symbol: string): string {
    const symbolUpper = symbol.toUpperCase();

    // Forex pairs (6-7 characters, currency pairs)
    if (/^[A-Z]{6,7}$/.test(symbolUpper) &&
        (symbolUpper.includes('USD') || symbolUpper.includes('EUR') ||
         symbolUpper.includes('GBP') || symbolUpper.includes('JPY') ||
         symbolUpper.includes('CHF') || symbolUpper.includes('CAD') ||
         symbolUpper.includes('AUD') || symbolUpper.includes('NZD'))) {
      return 'FOREX';
    }

    // Crypto (contains common crypto patterns)
    if (symbolUpper.includes('BTC') || symbolUpper.includes('ETH') ||
        symbolUpper.includes('USDT') || symbolUpper.includes('USDC') ||
        symbolUpper.endsWith('USD') && symbolUpper.length <= 8) {
      return 'CRYPTO';
    }

    // Indices (common index symbols)
    if (['SPX', 'SPY', 'QQQ', 'DJI', 'NASDAQ', 'DAX', 'FTSE', 'NIKKEI', 'HSI'].includes(symbolUpper) ||
        symbolUpper.startsWith('US') || symbolUpper.startsWith('DE') ||
        symbolUpper.startsWith('UK') || symbolUpper.startsWith('JP')) {
      return 'INDEX';
    }

    // Commodities
    if (['GOLD', 'SILVER', 'OIL', 'CRUDE', 'WTI', 'BRENT', 'COPPER', 'PLATINUM'].some(comm => symbolUpper.includes(comm)) ||
        symbolUpper.startsWith('XAU') || symbolUpper.startsWith('XAG')) {
      return 'COMMODITY';
    }

    return 'STOCK';
  }

  // Forex P&L calculation (considering pip value and lot sizes)
  static calculateForexPnL(
    type: 'BUY' | 'SELL',
    entryPrice: number,
    exitPrice: number,
    lots: number,
    pair: string
  ): number {
    const standardLotSize = 100000; // Standard lot size for forex
    const units = lots * standardLotSize;
    const pipValue = this.getForexPipValue(pair, units);

    let pips: number;
    if (type === 'BUY') {
      pips = (exitPrice - entryPrice) / this.getPipSize(pair);
    } else {
      pips = (entryPrice - exitPrice) / this.getPipSize(pair);
    }

    return pips * pipValue;
  }

  // Get pip value for forex pairs
  static getForexPipValue(pair: string, units: number): number {
    const pairUpper = pair.toUpperCase();

    // For pairs quoted in USD (like EURUSD, GBPUSD)
    if (pairUpper.endsWith('USD')) {
      return (0.0001 * units);
    }

    // For JPY pairs (like USDJPY, EURJPY)
    if (pairUpper.includes('JPY')) {
      return (0.01 * units);
    }

    // For other pairs, approximate pip value (would need real-time rates for exact calculation)
    return (0.0001 * units);
  }

  // Get pip size for different forex pairs
  static getPipSize(pair: string): number {
    const pairUpper = pair.toUpperCase();

    // JPY pairs have different pip size
    if (pairUpper.includes('JPY')) {
      return 0.01;
    }

    return 0.0001;
  }

  // Crypto P&L calculation
  static calculateCryptoPnL(
    type: 'BUY' | 'SELL',
    entryPrice: number,
    exitPrice: number,
    quantity: number
  ): number {
    if (type === 'BUY') {
      return (exitPrice - entryPrice) * quantity;
    } else {
      return (entryPrice - exitPrice) * quantity;
    }
  }

  // Index P&L calculation (considering point values)
  static calculateIndexPnL(
    type: 'BUY' | 'SELL',
    entryPrice: number,
    exitPrice: number,
    contracts: number,
    symbol: string
  ): number {
    const pointValue = this.getIndexPointValue(symbol);
    let points: number;

    if (type === 'BUY') {
      points = exitPrice - entryPrice;
    } else {
      points = entryPrice - exitPrice;
    }

    return points * pointValue * contracts;
  }

  // Get point value for different indices
  static getIndexPointValue(symbol: string): number {
    const symbolUpper = symbol.toUpperCase();

    switch (symbolUpper) {
      case 'SPX':
      case 'SPY':
        return 50; // S&P 500 futures contract multiplier
      case 'QQQ':
      case 'NASDAQ':
        return 20; // NASDAQ futures contract multiplier
      case 'DJI':
        return 5; // Dow Jones futures contract multiplier
      default:
        return 10; // Default multiplier
    }
  }

  // Commodity P&L calculation
  static calculateCommodityPnL(
    type: 'BUY' | 'SELL',
    entryPrice: number,
    exitPrice: number,
    contracts: number,
    symbol: string
  ): number {
    const contractSize = this.getCommodityContractSize(symbol);
    let priceDiff: number;

    if (type === 'BUY') {
      priceDiff = exitPrice - entryPrice;
    } else {
      priceDiff = entryPrice - exitPrice;
    }

    return priceDiff * contractSize * contracts;
  }

  // Get contract size for commodities
  static getCommodityContractSize(symbol: string): number {
    const symbolUpper = symbol.toUpperCase();

    if (symbolUpper.includes('GOLD') || symbolUpper.startsWith('XAU')) {
      return 100; // 100 troy ounces per contract
    }
    if (symbolUpper.includes('SILVER') || symbolUpper.startsWith('XAG')) {
      return 5000; // 5,000 troy ounces per contract
    }
    if (symbolUpper.includes('OIL') || symbolUpper.includes('CRUDE')) {
      return 1000; // 1,000 barrels per contract
    }

    return 100; // Default contract size
  }

  // Stock P&L calculation
  static calculateStockPnL(
    type: 'BUY' | 'SELL',
    entryPrice: number,
    exitPrice: number,
    shares: number
  ): number {
    if (type === 'BUY') {
      return (exitPrice - entryPrice) * shares;
    } else {
      return (entryPrice - exitPrice) * shares;
    }
  }
}

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const portfolioId = searchParams.get('portfolioId');

    if (!startDate || !endDate) {
      return NextResponse.json({ error: 'Start date and end date are required' }, { status: 400 });
    }

    const start = startOfDay(parseISO(startDate));
    const end = endOfDay(parseISO(endDate));

    // Build the query condition
    let whereCondition = and(
      eq(portfolios.userId, userId),
      gte(trades.openTime, start),
      lte(trades.openTime, end)
    );

    if (portfolioId) {
      whereCondition = and(whereCondition, eq(trades.portfolioId, portfolioId));
    }

    // Get all trades within the date range with related data
    const tradesData = await db
      .select({
        trade: trades,
        entries: tradeEntries,
        takeProfits: takeProfitLevels,
        manualCloses: manualCloses,
      })
      .from(trades)
      .innerJoin(portfolios, eq(trades.portfolioId, portfolios.id))
      .leftJoin(tradeEntries, eq(tradeEntries.tradeId, trades.id))
      .leftJoin(takeProfitLevels, eq(takeProfitLevels.tradeId, trades.id))
      .leftJoin(manualCloses, eq(manualCloses.tradeId, trades.id))
      .where(whereCondition)
      .orderBy(desc(trades.openTime));

    // Group trades by date and calculate daily P&L
    const dailyData = new Map<string, {
      date: Date;
      profit: number;
      loss: number;
      netPnL: number;
      tradesCount: number;
      trades: (typeof trades.$inferSelect)[];
    }>();

    for (const row of tradesData as Array<{
      trade: typeof trades.$inferSelect;
      entries: typeof tradeEntries.$inferSelect | null;
      takeProfits: typeof takeProfitLevels.$inferSelect | null;
      manualCloses: typeof manualCloses.$inferSelect | null;
    }>) {
      const trade = row.trade;
      const dateKey = startOfDay(trade.openTime).toISOString();

      if (!dailyData.has(dateKey)) {
        dailyData.set(dateKey, {
          date: startOfDay(trade.openTime),
          profit: 0,
          loss: 0,
          netPnL: 0,
          tradesCount: 0,
          trades: []
        });
      }

      const dayData = dailyData.get(dateKey)!;

      // Calculate total P&L for this trade
      let tradePnL = 0;

      // Add realized P&L from the trade
      if (trade.realizedPnl) {
        tradePnL += parseFloat(trade.realizedPnl);
      }

      // Calculate P&L from manual closes
      if (row.manualCloses && row.manualCloses.pnl) {
        tradePnL += parseFloat(row.manualCloses.pnl);
      }

      // Calculate P&L from take profit levels that were hit
      if (row.takeProfits && row.takeProfits.isHit && row.takeProfits.actualPrice) {
        const tpPnL = TradingCalculator.calculatePnL(
          trade.symbol,
          trade.type,
          parseFloat(trade.averageEntryPrice || '0'),
          parseFloat(row.takeProfits.actualPrice),
          parseFloat(row.takeProfits.quantity)
        );
        tradePnL += tpPnL;
      }

      // Subtract fees
      if (trade.totalFees) {
        tradePnL -= parseFloat(trade.totalFees);
      }

      // Update daily totals
      if (tradePnL > 0) {
        dayData.profit += tradePnL;
      } else if (tradePnL < 0) {
        dayData.loss += Math.abs(tradePnL);
      }

      dayData.netPnL += tradePnL;

      // Count unique trades
      if (!dayData.trades.find(t => t.id === trade.id)) {
        dayData.tradesCount += 1;
        dayData.trades.push(trade);
      }
    }

    // Convert map to array and format for frontend
    interface CalendarDataItem {
      date: Date;
      profit: number;
      loss: number;
      netPnL: number;
      tradesCount: number;
    }

    const calendarData: CalendarDataItem[] = Array.from(dailyData.values()).map(day => ({
      date: day.date,
      profit: Number(day.profit.toFixed(2)),
      loss: Number(day.loss.toFixed(2)),
      netPnL: Number(day.netPnL.toFixed(2)),
      tradesCount: day.tradesCount
    }));

    return NextResponse.json({
      success: true,
      data: calendarData,
      meta: {
        totalDays: calendarData.length,
        totalTrades: calendarData.reduce((sum, day) => sum + day.tradesCount, 0),
        totalPnL: calendarData.reduce((sum, day) => sum + day.netPnL, 0),
        winningDays: calendarData.filter(day => day.netPnL > 0).length,
        losingDays: calendarData.filter(day => day.netPnL < 0).length
      }
    });

  } catch (error) {
    console.error('Calendar API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch calendar data' },
      { status: 500 }
    );
  }
}