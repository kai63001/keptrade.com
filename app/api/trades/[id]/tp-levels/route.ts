import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, takeProfitLevels } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { canUseTakeProfits } from '@/lib/utils/trade-validation';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const tradeId = params.id;

    if (!tradeId) {
      return NextResponse.json({ error: 'Trade ID is required' }, { status: 400 });
    }

    const body = await request.json();
    const { takeProfitLevels: tpLevelsData } = body;

    // Validate TP levels
    if (!tpLevelsData || !Array.isArray(tpLevelsData)) {
      return NextResponse.json({ 
        error: 'Take profit levels must be an array' 
      }, { status: 400 });
    }

    // Check if user can use take profits based on their plan
    const takeProfitCheck = await canUseTakeProfits(tpLevelsData.length);
    if (!takeProfitCheck.canUse) {
      return NextResponse.json({
        error: takeProfitCheck.reason || 'Take profit targets not available',
        upgradeRequired: takeProfitCheck.upgradeRequired,
      }, { status: 403 });
    }

    // Validate each TP level
    for (const tp of tpLevelsData) {
      if (!tp.level || !tp.price || !tp.quantity) {
        return NextResponse.json({ 
          error: 'Each take profit level must have level, price, and quantity' 
        }, { status: 400 });
      }
      if (parseFloat(tp.price) <= 0 || parseFloat(tp.quantity) <= 0) {
        return NextResponse.json({ 
          error: 'Invalid take profit price or quantity values' 
        }, { status: 400 });
      }
    }

    // Get the trade and verify ownership
    const trade = await db.query.trades.findFirst({
      where: eq(trades.id, tradeId),
      with: {
        portfolio: true,
      }
    });

    if (!trade) {
      return NextResponse.json({ error: 'Trade not found' }, { status: 404 });
    }

    // Verify user owns the portfolio
    if (trade.portfolio.userId !== userId) {
      return NextResponse.json({ error: 'Unauthorized access to this trade' }, { status: 403 });
    }

    // Update take profit levels
    await db.transaction(async (tx) => {
      // Delete existing TP levels
      await tx.delete(takeProfitLevels)
        .where(eq(takeProfitLevels.tradeId, tradeId));

      // Insert new TP levels
      if (tpLevelsData.length > 0) {
        await tx.insert(takeProfitLevels).values(
          tpLevelsData.map((tp) => ({
            tradeId,
            level: tp.level,
            price: tp.price,
            quantity: tp.quantity,
            isHit: tp.isHit || false,
            hitTime: tp.hitTime ? new Date(tp.hitTime) : null,
            actualPrice: tp.actualPrice || null,
          }))
        );
      }

      // Update trade timestamp
      await tx.update(trades)
        .set({
          updatedAt: new Date(),
        })
        .where(eq(trades.id, tradeId));
    });

    return NextResponse.json({
      success: true,
      message: 'Take profit levels updated successfully',
      takeProfitLevels: tpLevelsData,
    });

  } catch (error) {
    console.error('Error updating take profit levels:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}