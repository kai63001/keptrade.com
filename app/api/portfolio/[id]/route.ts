import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { portfolios } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

// GET - Get specific portfolio
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const portfolio = await db.query.portfolios.findFirst({
      where: and(
        eq(portfolios.id, id),
        eq(portfolios.userId, clerkUser.id)
      )
    });

    if (!portfolio) {
      return Response.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    return Response.json({
      success: true,
      portfolio
    });

  } catch (error) {
    console.error('Error fetching portfolio:', error);
    return Response.json({ 
      error: 'Failed to fetch portfolio' 
    }, { status: 500 });
  }
}

// PUT - Update portfolio
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await request.json();
    const { name, description, accountType, balance, currency, isActive, color } = body;

    // Verify portfolio belongs to user
    const existingPortfolio = await db.query.portfolios.findFirst({
      where: and(
        eq(portfolios.id, id),
        eq(portfolios.userId, clerkUser.id)
      )
    });

    if (!existingPortfolio) {
      return Response.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    // Validate fields if provided
    if (name !== undefined && (!name || !name.trim())) {
      return Response.json({ error: 'Portfolio name cannot be empty' }, { status: 400 });
    }

    if (accountType !== undefined && !['DEMO', 'LIVE', 'FUNDED_ACCOUNT', 'PERSONAL'].includes(accountType)) {
      return Response.json({ error: 'Invalid account type' }, { status: 400 });
    }

    if (balance !== undefined && (isNaN(parseFloat(balance)) || !Number.isFinite(parseFloat(balance)))) {
      return Response.json({ error: 'Invalid balance amount' }, { status: 400 });
    }

    if (color !== undefined && (typeof color !== 'string' || !color.trim())) {
      return Response.json({ error: 'Invalid color value' }, { status: 400 });
    }

    // Build update data
    const updateData: {
      name?: string;
      description?: string | null;
      accountType?: 'FUNDED_ACCOUNT' | 'PERSONAL' | 'DEMO' | 'LIVE';
      balance?: string;
      currency?: 'USD' | 'EUR' | 'GBP' | 'THB';
      isActive?: boolean;
      color?: string;
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };

    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description?.trim() || null;
    if (accountType !== undefined) updateData.accountType = accountType as 'FUNDED_ACCOUNT' | 'PERSONAL' | 'DEMO' | 'LIVE';
    if (balance !== undefined) updateData.balance = parseFloat(balance).toFixed(2);
    if (currency !== undefined) updateData.currency = currency.toUpperCase() as 'USD' | 'EUR' | 'GBP' | 'THB';
    if (isActive !== undefined) updateData.isActive = isActive;
    if (color !== undefined) updateData.color = color.trim();

    // Update portfolio
    const updatedPortfolio = await db
      .update(portfolios)
      .set(updateData)
      .where(and(
        eq(portfolios.id, id),
        eq(portfolios.userId, clerkUser.id)
      ))
      .returning();

    return Response.json({
      success: true,
      message: 'Portfolio updated successfully',
      portfolio: updatedPortfolio[0]
    });

  } catch (error) {
    console.error('Error updating portfolio:', error);
    
    if (error instanceof Error && error.message.includes('unique')) {
      return Response.json({ 
        error: 'A portfolio with this name already exists' 
      }, { status: 409 });
    }

    return Response.json({ 
      error: 'Failed to update portfolio' 
    }, { status: 500 });
  }
}

// DELETE - Delete portfolio
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // Check if portfolio exists and belongs to user
    const existingPortfolio = await db.query.portfolios.findFirst({
      where: and(
        eq(portfolios.id, id),
        eq(portfolios.userId, clerkUser.id)
      )
    });

    if (!existingPortfolio) {
      return Response.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    // Check if user has other portfolios
    const userPortfolios = await db.query.portfolios.findMany({
      where: eq(portfolios.userId, clerkUser.id),
      columns: { id: true }
    });

    if (userPortfolios.length <= 1) {
      return Response.json({ 
        error: 'Cannot delete your only portfolio. Create another portfolio first.' 
      }, { status: 400 });
    }

    // Delete the portfolio (this will cascade delete related trades etc.)
    await db
      .delete(portfolios)
      .where(and(
        eq(portfolios.id, id),
        eq(portfolios.userId, clerkUser.id)
      ));

    console.log('Portfolio deleted:', {
      userId: clerkUser.id,
      portfolioId: id,
      portfolioName: existingPortfolio.name
    });

    return Response.json({
      success: true,
      message: 'Portfolio deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting portfolio:', error);
    return Response.json({ 
      error: 'Failed to delete portfolio' 
    }, { status: 500 });
  }
}
