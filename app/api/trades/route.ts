import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, portfolios, tradeEntries, takeProfitLevels, tradePsychology, tradePlaybooks, manualCloses as manualClosesTable } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { PnLCalculator } from '@/lib/utils/pnl-calculator';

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

interface StopLossRequest {
  price: string;
  isHit?: boolean;
  hitTime?: string;
}

interface RuleCompletionData {
  playbookId: string;
  completions?: Record<string, boolean | string | number>;
  overallCompliance?: boolean;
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
        journal: true,
        tradePlaybooks: {
          with: {
            playbook: true,
          },
        },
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
      psychology,
      selectedPlaybookIds = [],
      ruleCompletionData = []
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

    // Handle stop loss data structure
    let parsedStopLoss: number | null = null;
    let stopLossIsHit = false;
    let stopLossHitTime: Date | null = null;

    if (stopLoss) {
      if (typeof stopLoss === 'string') {
        // Legacy format - just a price string
        parsedStopLoss = parseFloat(stopLoss);
      } else if (typeof stopLoss === 'object' && stopLoss.price) {
        // New format - object with price, isHit, hitTime
        parsedStopLoss = parseFloat((stopLoss as StopLossRequest).price);
        stopLossIsHit = (stopLoss as StopLossRequest).isHit || false;
        stopLossHitTime = (stopLoss as StopLossRequest).hitTime ? new Date((stopLoss as StopLossRequest).hitTime!) : null;
      }
    }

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

    // Calculate trade status and PnL based on conditions
    let tradeStatus: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'CANCELLED' = 'PENDING';
    let realizedPnl = 0;
    const unrealizedPnl = 0;
    let currentQuantity = parsedQuantity;
    let closeTime: Date | null = null;
    let averageExitPrice: number | null = null;

    // Calculate total closed quantity from TP and manual closes
    let totalClosedQuantity = 0;
    let totalClosedValue = 0;
    let latestCloseTime: Date | null = null;

    // Check if any TP levels are hit (have datetime)
    const hitTakeProfits = takeProfits.filter((tp: TakeProfitRequest) => tp.isHit && tp.hitTime);
    for (const tp of hitTakeProfits) {
      const tpQuantity = parseFloat(tp.quantity);
      const tpPrice = parseFloat(tp.actualPrice || tp.price);
      totalClosedQuantity += tpQuantity;
      totalClosedValue += tpQuantity * tpPrice;

      const tpTime = new Date(tp.hitTime!);
      if (!latestCloseTime || tpTime > latestCloseTime) {
        latestCloseTime = tpTime;
      }
    }

    // Check if any manual closes have datetime
    const executedManualCloses = manualCloses.filter((mc: ManualCloseRequest) => mc.executionTime);
    for (const mc of executedManualCloses) {
      const mcQuantity = parseFloat(mc.quantity);
      const mcPrice = parseFloat(mc.price);
      totalClosedQuantity += mcQuantity;
      totalClosedValue += mcQuantity * mcPrice;

      const mcTime = new Date(mc.executionTime!);
      if (!latestCloseTime || mcTime > latestCloseTime) {
        latestCloseTime = mcTime;
      }
    }

    // Check if stop loss is hit
    const isStopLossHit = stopLossIsHit && stopLossHitTime;

    // Calculate status and PnL
    if (isStopLossHit) {
      // Stop loss hit - trade is cancelled (loss)
      tradeStatus = 'CANCELLED';
      closeTime = stopLossHitTime;
      currentQuantity = 0;
      // Calculate PnL using proper forex calculation
      try {
        const pnlResult = PnLCalculator.calculatePnL({
          symbol: symbol.toUpperCase().trim(),
          tradeType: type,
          lotSize: parsedQuantity,
          entryPrice: parsedEntryPrice,
          exitPrice: parsedStopLoss!,
          fees: 0
        });
        realizedPnl = pnlResult.pnl;
      } catch (error) {
        console.warn(`PnL calculation failed for ${symbol}, using simple calculation:`, error);
        realizedPnl = (parsedStopLoss! - parsedEntryPrice) * parsedQuantity * (type === 'BUY' ? 1 : -1);
      }
      averageExitPrice = parsedStopLoss!;
    } else if (totalClosedQuantity > 0) {
      currentQuantity = parsedQuantity - totalClosedQuantity;

      if (totalClosedQuantity > 0) {
        averageExitPrice = totalClosedValue / totalClosedQuantity;
      }

      if (currentQuantity === 0) {
        // Fully closed - determine if via TP or manual close
        if (hitTakeProfits.length > 0 && executedManualCloses.length === 0) {
          // Closed only via Take Profit
          tradeStatus = 'COMPLETED';
        } else if (executedManualCloses.length > 0 && hitTakeProfits.length === 0) {
          // Closed only via Manual Close
          tradeStatus = 'PARTIAL'; // We'll use PARTIAL to represent manual close completion
        } else if (executedManualCloses.length > 0 && hitTakeProfits.length > 0) {
          // Mixed: both TP and manual close - prioritize manual close status
          tradeStatus = 'PARTIAL';
        } else {
          // Fallback - shouldn't happen but default to completed
          tradeStatus = 'COMPLETED';
        }
        
        closeTime = latestCloseTime;
        // Calculate PnL using proper forex calculation
        if (averageExitPrice !== null) {
          try {
            const pnlResult = PnLCalculator.calculatePnL({
              symbol: symbol.toUpperCase().trim(),
              tradeType: type,
              lotSize: totalClosedQuantity,
              entryPrice: parsedEntryPrice,
              exitPrice: averageExitPrice,
              fees: 0
            });
            realizedPnl = pnlResult.pnl;
          } catch (error) {
            console.warn(`PnL calculation failed for ${symbol}, using simple calculation:`, error);
            realizedPnl = (averageExitPrice - parsedEntryPrice) * totalClosedQuantity * (type === 'BUY' ? 1 : -1);
          }
        }
      } else if (currentQuantity > 0) {
        // Partially closed
        tradeStatus = 'PARTIAL';
        // Calculate PnL using proper forex calculation
        if (averageExitPrice !== null) {
          try {
            const pnlResult = PnLCalculator.calculatePnL({
              symbol: symbol.toUpperCase().trim(),
              tradeType: type,
              lotSize: totalClosedQuantity,
              entryPrice: parsedEntryPrice,
              exitPrice: averageExitPrice,
              fees: 0
            });
            realizedPnl = pnlResult.pnl;
          } catch (error) {
            console.warn(`PnL calculation failed for ${symbol}, using simple calculation:`, error);
            realizedPnl = (averageExitPrice - parsedEntryPrice) * totalClosedQuantity * (type === 'BUY' ? 1 : -1);
          }
        }
        // For remaining quantity, we can't calculate unrealized PnL without current market price
        // unrealizedPnl would need current market price vs entry price for remaining quantity
      }
    }

    // Create the trade
    const [newTrade] = await db.insert(trades).values({
      portfolioId,
      symbol: symbol.toUpperCase().trim(),
      type,
      initialQuantity: parsedQuantity.toString(),
      currentQuantity: currentQuantity.toString(),
      averageEntryPrice: parsedEntryPrice.toString(),
      averageExitPrice: averageExitPrice?.toString() || null,
      stopLoss: parsedStopLoss?.toString() || null,
      status: tradeStatus,
      realizedPnl: realizedPnl.toString(),
      unrealizedPnl: unrealizedPnl.toString(),
      totalFees: '0',
      notes: notes?.trim() || null,
      openTime: tradeExecutionTime,
      closeTime: closeTime,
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

    // Create exit entries for hit TPs
    if (hitTakeProfits.length > 0) {
      const tpExitEntries = hitTakeProfits.map((tp: TakeProfitRequest) => {
        const tpQuantity = parseFloat(tp.quantity);
        const tpPrice = parseFloat(tp.actualPrice || tp.price);
        // Calculate PnL using proper forex calculation
        let exitPnl: number;
        try {
          const pnlResult = PnLCalculator.calculatePnL({
            symbol: symbol.toUpperCase().trim(),
            tradeType: type,
            lotSize: tpQuantity,
            entryPrice: parsedEntryPrice,
            exitPrice: tpPrice,
            fees: 0
          });
          exitPnl = pnlResult.pnl;
        } catch (error) {
          console.warn(`PnL calculation failed for ${symbol}, using simple calculation:`, error);
          exitPnl = (tpPrice - parsedEntryPrice) * tpQuantity * (type === 'BUY' ? 1 : -1);
        }

        return {
          tradeId: newTrade.id,
          type: 'EXIT' as const,
          quantity: tpQuantity.toString(),
          price: tpPrice.toString(),
          fees: '0',
          pnl: exitPnl.toString(),
          executionTime: new Date(tp.hitTime!),
          notes: `Take profit hit`,
          createdAt: new Date(),
        };
      });

      await db.insert(tradeEntries).values(tpExitEntries);
    }

    // Create manual closes if provided  
    if (manualCloses && manualCloses.length > 0) {
      // Filter out any invalid manual closes
      const validManualCloses = manualCloses.filter((close: ManualCloseRequest) => 
        close.price && close.quantity && parseFloat(close.price) > 0 && parseFloat(close.quantity) > 0
      );

      if (validManualCloses.length > 0) {
        const manualClosesData = validManualCloses.map((close: ManualCloseRequest) => ({
          tradeId: newTrade.id,
          price: parseFloat(close.price).toString(),
          quantity: parseFloat(close.quantity).toString(),
          fees: close.fees ? parseFloat(close.fees).toString() : '0',
          executionTime: close.executionTime ? new Date(close.executionTime) : new Date(),
          reason: close.reason?.trim() || null,
          notes: close.notes?.trim() || null,
          createdAt: new Date(),
        }));

        await db.insert(manualClosesTable).values(manualClosesData);
        
        // Create exit entries for executed manual closes  
        // Use validManualCloses which have executionTime (executed closes)
        const executedCloses = validManualCloses.filter((mc: ManualCloseRequest) => mc.executionTime);
        if (executedCloses.length > 0) {
          const mcExitEntries = executedCloses.map((mc: ManualCloseRequest) => {
            const mcQuantity = parseFloat(mc.quantity);
            const mcPrice = parseFloat(mc.price);
            // Calculate PnL using proper forex calculation
            let exitPnl: number;
            try {
              const pnlResult = PnLCalculator.calculatePnL({
                symbol: symbol.toUpperCase().trim(),
                tradeType: type,
                lotSize: mcQuantity,
                entryPrice: parsedEntryPrice,
                exitPrice: mcPrice,
                fees: mc.fees ? parseFloat(mc.fees) : 0
              });
              exitPnl = pnlResult.pnl;
            } catch (error) {
              console.warn(`PnL calculation failed for ${symbol}, using simple calculation:`, error);
              exitPnl = (mcPrice - parsedEntryPrice) * mcQuantity * (type === 'BUY' ? 1 : -1);
            }

            return {
              tradeId: newTrade.id,
              type: 'EXIT' as const,
              quantity: mcQuantity.toString(),
              price: mcPrice.toString(),
              fees: mc.fees ? parseFloat(mc.fees).toString() : '0',
              pnl: exitPnl.toString(),
              executionTime: new Date(mc.executionTime!),
              notes: mc.reason || 'Manual close',
              createdAt: new Date(),
            };
          });

          await db.insert(tradeEntries).values(mcExitEntries);
        }
      }
    }

    // Create exit entry for stop loss if hit
    if (isStopLossHit) {
      // Calculate PnL using proper forex calculation
      let slExitPnl: number;
      try {
        const pnlResult = PnLCalculator.calculatePnL({
          symbol: symbol.toUpperCase().trim(),
          tradeType: type,
          lotSize: parsedQuantity,
          entryPrice: parsedEntryPrice,
          exitPrice: parsedStopLoss!,
          fees: 0
        });
        slExitPnl = pnlResult.pnl;
      } catch (error) {
        console.warn(`PnL calculation failed for ${symbol}, using simple calculation:`, error);
        slExitPnl = (parsedStopLoss! - parsedEntryPrice) * parsedQuantity * (type === 'BUY' ? 1 : -1);
      }

      await db.insert(tradeEntries).values({
        tradeId: newTrade.id,
        type: 'EXIT',
        quantity: parsedQuantity.toString(),
        price: parsedStopLoss!.toString(),
        fees: '0',
        pnl: slExitPnl.toString(),
        executionTime: stopLossHitTime!,
        notes: 'Stop loss hit',
        createdAt: new Date(),
      });
    }

    // Create psychology data if provided
    if (psychology) {
      const psychologyData = {
        tradeId: newTrade.id,
        emotionBefore: psychology.emotionBefore?.trim() || null,
        emotionAfter: psychology.emotionAfter?.trim() || null,
        confidenceLevel: psychology.confidenceLevel ? parseInt(psychology.confidenceLevel) : null,
        wasPlanned: psychology.wasPlanned ?? true,
        followedRules: psychology.followedRules ?? true,
        marketCondition: psychology.marketCondition?.trim() || null,
        createdAt: new Date(),
      };

      await db.insert(tradePsychology).values(psychologyData);
    }

    // Create trade-playbook relationships if playbooks are selected
    if (selectedPlaybookIds && selectedPlaybookIds.length > 0) {
      const tradePlaybookData = selectedPlaybookIds.map((playbookId: string) => {
        // Find rule completion data for this playbook
        const playbookRuleData = ruleCompletionData.find((data: RuleCompletionData) => data.playbookId === playbookId);
        
        return {
          tradeId: newTrade.id,
          playbookId,
          ruleCompletions: playbookRuleData ? JSON.stringify(playbookRuleData.completions) : null,
          overallCompliance: playbookRuleData ? playbookRuleData.overallCompliance : null,
          complianceNotes: playbookRuleData ? playbookRuleData.notes : null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      });

      await db.insert(tradePlaybooks).values(tradePlaybookData);
    }

    // Return the created trade with all related data
    const createdTrade = await db.query.trades.findFirst({
      where: eq(trades.id, newTrade.id),
      with: {
        entries: true,
        takeProfitLevels: true,
        manualCloses: true,
        tradePlaybooks: {
          with: {
            playbook: true,
          },
        },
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