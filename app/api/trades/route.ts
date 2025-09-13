import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, portfolios, tradeEntries, takeProfitLevels } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';

// Interfaces for request data
interface TakeProfitRequest {
  price: string;
  quantity: string;
  isHit?: boolean;
  hitTime?: string;
  actualPrice?: string;
}

interface ManualCloseRequest {
  price: string;
  quantity: string;
  fees?: string;
  executionTime?: string;
  reason?: string;
  notes?: string;
}

// GET - List all trades for user's active portfolio
export async function GET(request: Request) {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const portfolioId = searchParams.get('portfolioId');

    if (!portfolioId) {
      return Response.json({ error: 'Portfolio ID is required' }, { status: 400 });
    }

    // Verify portfolio belongs to user
    const portfolio = await db.query.portfolios.findFirst({
      where: and(
        eq(portfolios.id, portfolioId),
        eq(portfolios.userId, clerkUser.id)
      )
    });

    if (!portfolio) {
      return Response.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    // Get all trades for the portfolio with related data
    const userTrades = await db.query.trades.findMany({
      where: eq(trades.portfolioId, portfolioId),
      orderBy: [desc(trades.createdAt)],
      with: {
        entries: true,
        takeProfitLevels: true,
        manualCloses: true,
        psychology: true,
        journal: true
      }
    });

    return Response.json({
      success: true,
      trades: userTrades,
      portfolio: portfolio
    });

  } catch (error) {
    console.error('Error fetching trades:', error);
    return Response.json({ 
      error: 'Failed to fetch trades' 
    }, { status: 500 });
  }
}

// POST - Create new trade
export async function POST(request: Request) {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await request.json();
    const {
      portfolioId,
      symbol,
      type,
      quantity,
      entryPrice,
      stopLoss,
      takeProfits = [],
      manualCloses = [],
      executionTime,
      notes,
      tags
    } = body;

    // Validate required fields
    if (!portfolioId || !symbol || !type || !quantity || !entryPrice) {
      return Response.json({ 
        error: 'Missing required fields: portfolioId, symbol, type, quantity, entryPrice' 
      }, { status: 400 });
    }

    // Verify portfolio belongs to user
    const portfolio = await db.query.portfolios.findFirst({
      where: and(
        eq(portfolios.id, portfolioId),
        eq(portfolios.userId, clerkUser.id)
      )
    });

    if (!portfolio) {
      return Response.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    // Validate trade type
    if (!['BUY', 'SELL'].includes(type)) {
      return Response.json({ error: 'Invalid trade type' }, { status: 400 });
    }

    // Validate quantities and prices
    const parsedQuantity = parseFloat(quantity);
    const parsedEntryPrice = parseFloat(entryPrice);
    const parsedStopLoss = stopLoss ? parseFloat(stopLoss) : null;

    if (isNaN(parsedQuantity) || parsedQuantity <= 0) {
      return Response.json({ error: 'Invalid quantity' }, { status: 400 });
    }

    if (isNaN(parsedEntryPrice) || parsedEntryPrice <= 0) {
      return Response.json({ error: 'Invalid entry price' }, { status: 400 });
    }

    if (parsedStopLoss && (isNaN(parsedStopLoss) || parsedStopLoss <= 0)) {
      return Response.json({ error: 'Invalid stop loss' }, { status: 400 });
    }

    const tradeExecutionTime = executionTime ? new Date(executionTime) : new Date();

    // Create the trade
    const [newTrade] = await db.insert(trades).values({
      portfolioId,
      symbol: symbol.toUpperCase().trim(),
      type,
      initialQuantity: parsedQuantity.toString(),
      currentQuantity: parsedQuantity.toString(),
      averageEntryPrice: parsedEntryPrice.toString(),
      stopLoss: parsedStopLoss?.toString() || null,
      status: 'PENDING',
      realizedPnl: '0',
      unrealizedPnl: '0',
      totalFees: '0',
      notes: notes?.trim() || null,
      tags: tags ? JSON.stringify(tags) : null,
      openTime: tradeExecutionTime,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    // Create initial entry
    await db.insert(tradeEntries).values({
      tradeId: newTrade.id,
      type: 'ENTRY',
      quantity: parsedQuantity.toString(),
      price: parsedEntryPrice.toString(),
      fees: '0',
      executionTime: tradeExecutionTime,
      createdAt: new Date(),
    });

    // Create take profit levels if provided
    if (takeProfits && takeProfits.length > 0) {
      const tpLevels = takeProfits.map((tp: TakeProfitRequest, index: number) => ({
        tradeId: newTrade.id,
        level: index + 1,
        price: parseFloat(tp.price).toString(),
        quantity: parseFloat(tp.quantity).toString(),
        isHit: tp.isHit || false,
        hitTime: tp.isHit && tp.hitTime ? new Date(tp.hitTime) : null,
        actualPrice: tp.isHit && tp.actualPrice ? parseFloat(tp.actualPrice).toString() : null,
        createdAt: new Date(),
      }));

      await db.insert(takeProfitLevels).values(tpLevels);
    }

    // Create manual closes if provided
    if (manualCloses && manualCloses.length > 0) {
      const manualClosesData = manualCloses.map((close: ManualCloseRequest) => ({
        tradeId: newTrade.id,
        price: parseFloat(close.price).toString(),
        quantity: parseFloat(close.quantity).toString(),
        fees: close.fees ? parseFloat(close.fees).toString() : '0',
        executionTime: close.executionTime ? new Date(close.executionTime) : new Date(),
        reason: close.reason?.trim() || null,
        notes: close.notes?.trim() || null,
        createdAt: new Date(),
      }));

      await db.insert(manualCloses).values(manualClosesData);
    }

    console.log('New trade created:', {
      userId: clerkUser.id,
      tradeId: newTrade.id,
      symbol: newTrade.symbol,
      portfolioId
    });

    // Return the created trade with all related data
    const createdTrade = await db.query.trades.findFirst({
      where: eq(trades.id, newTrade.id),
      with: {
        entries: true,
        takeProfitLevels: true,
        manualCloses: true,
      }
    });

    return Response.json({
      success: true,
      message: 'Trade created successfully',
      trade: createdTrade
    });

  } catch (error) {
    console.error('Error creating trade:', error);
    return Response.json({ 
      error: 'Failed to create trade' 
    }, { status: 500 });
  }
}