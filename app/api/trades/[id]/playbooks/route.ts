import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, tradePlaybooks } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

interface PlaybookCompletionData {
  playbookId: string;
  completions: Record<string, boolean>;
  overallCompliance: boolean | null;
  notes: string | null;
}

// PUT - Update trade playbooks
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: tradeId } = await params;
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }
    const body = await request.json();
    const {
      selectedPlaybookIds = [],
      playbookCompletions = []
    }: {
      selectedPlaybookIds: string[];
      playbookCompletions: PlaybookCompletionData[];
    } = body;

    // Verify trade exists and belongs to user
    const trade = await db.query.trades.findFirst({
      where: eq(trades.id, tradeId),
      with: {
        portfolio: true
      }
    });

    if (!trade) {
      return Response.json({ error: 'Trade not found' }, { status: 404 });
    }

    // Verify portfolio belongs to user
    if (trade.portfolio.userId !== clerkUser.id) {
      return Response.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Delete existing trade playbook associations
    await db.delete(tradePlaybooks).where(eq(tradePlaybooks.tradeId, tradeId));

    // Create new trade playbook associations
    if (selectedPlaybookIds.length > 0 && playbookCompletions.length > 0) {
      const tradePlaybookData = playbookCompletions.map((completion) => ({
        tradeId,
        playbookId: completion.playbookId,
        ruleCompletions: JSON.stringify(completion.completions),
        overallCompliance: completion.overallCompliance,
        complianceNotes: completion.notes,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      await db.insert(tradePlaybooks).values(tradePlaybookData);
    }

    // Return updated trade with playbooks
    const updatedTrade = await db.query.trades.findFirst({
      where: eq(trades.id, tradeId),
      with: {
        tradePlaybooks: {
          with: {
            playbook: true,
          },
        },
      }
    });

    return Response.json({
      success: true,
      message: 'Trade playbooks updated successfully',
      trade: updatedTrade
    });

  } catch (error) {
    console.error('Error updating trade playbooks:', error);
    return Response.json(
      { error: 'Failed to update trade playbooks' },
      { status: 500 }
    );
  }
}