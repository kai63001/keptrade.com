import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { playbooks } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get('includeInactive') === 'true';

    const whereClause = includeInactive 
      ? eq(playbooks.userId, userId)
      : and(eq(playbooks.userId, userId), eq(playbooks.isActive, true));

    const userPlaybooks = await db.query.playbooks.findMany({
      where: whereClause,
      orderBy: [desc(playbooks.updatedAt)],
      with: {
        tradePlaybooks: {
          with: {
            trade: true,
          },
        },
      },
    });

    // Calculate individual statistics for each playbook
    const playbooksWithStats = userPlaybooks.map(playbook => {
      const relatedTrades = playbook.tradePlaybooks || [];
      const completedTrades = relatedTrades.filter(tp => 
        tp.trade && tp.trade.status === 'COMPLETED'
      );
      
      let successRate = null;
      let avgPnl = null;
      
      if (completedTrades.length > 0) {
        const winningTrades = completedTrades.filter(tp => {
          const pnl = parseFloat(tp.trade.realizedPnl || '0');
          return pnl > 0;
        });
        
        successRate = ((winningTrades.length / completedTrades.length) * 100).toFixed(1);
        
        const totalPnl = completedTrades.reduce((sum, tp) => {
          return sum + parseFloat(tp.trade.realizedPnl || '0');
        }, 0);
        
        avgPnl = (totalPnl / completedTrades.length).toFixed(2);
      }
      
      // Remove the nested relation data from the response
      const { tradePlaybooks: _ignoredTradePlaybooks, ...playbookData } = playbook;
      void _ignoredTradePlaybooks;
      
      return {
        ...playbookData,
        usageCount: relatedTrades.length, // Total number of trades using this playbook
        successRate,
        avgPnl,
        totalTrades: completedTrades.length,
      };
    });

    return NextResponse.json({
      playbooks: playbooksWithStats,
    });
  } catch (error) {
    console.error('Error fetching playbooks:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { 
      name, 
      description, 
      tradingRules,
      isActive 
    } = body;

    // Validate required fields
    if (!name || !name.trim()) {
      return NextResponse.json({ 
        error: 'Playbook name is required' 
      }, { status: 400 });
    }

    if (name.trim().length > 100) {
      return NextResponse.json({ 
        error: 'Playbook name must be 100 characters or less' 
      }, { status: 400 });
    }

    // Check if playbook name already exists for this user
    const existingPlaybook = await db.query.playbooks.findFirst({
      where: and(
        eq(playbooks.userId, userId),
        eq(playbooks.name, name.trim())
      ),
    });

    if (existingPlaybook) {
      return NextResponse.json({ 
        error: 'A playbook with this name already exists' 
      }, { status: 400 });
    }

    // Create new playbook
    const [newPlaybook] = await db.insert(playbooks).values({
      userId,
      name: name.trim(),
      description: description?.trim() || null,
      tradingRules: tradingRules?.trim() || null,
      isActive: isActive ?? true,
      usageCount: 0,
      successRate: null,
      avgPnl: null,
    }).returning();

    return NextResponse.json({
      success: true,
      playbook: newPlaybook,
    });
  } catch (error) {
    console.error('Error creating playbook:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
