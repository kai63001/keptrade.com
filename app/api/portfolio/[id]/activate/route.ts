import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { portfolios } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

// POST - Switch active portfolio
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // Verify portfolio exists and belongs to user
    const targetPortfolio = await db.query.portfolios.findFirst({
      where: and(
        eq(portfolios.id, parseInt(id)),
        eq(portfolios.userId, clerkUser.id)
      )
    });

    if (!targetPortfolio) {
      return Response.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    // Deactivate all user portfolios first
    await db
      .update(portfolios)
      .set({ 
        isActive: false,
        updatedAt: new Date()
      })
      .where(eq(portfolios.userId, clerkUser.id));

    // Activate the target portfolio
    const activatedPortfolio = await db
      .update(portfolios)
      .set({ 
        isActive: true,
        updatedAt: new Date()
      })
      .where(and(
        eq(portfolios.id, parseInt(id)),
        eq(portfolios.userId, clerkUser.id)
      ))
      .returning();

    console.log('Portfolio switched:', {
      userId: clerkUser.id,
      newActivePortfolio: id,
      portfolioName: targetPortfolio.name
    });

    return Response.json({
      success: true,
      message: 'Portfolio switched successfully',
      activePortfolio: activatedPortfolio[0]
    });

  } catch (error) {
    console.error('Error switching portfolio:', error);
    return Response.json({ 
      error: 'Failed to switch portfolio' 
    }, { status: 500 });
  }
}