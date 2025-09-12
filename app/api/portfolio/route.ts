import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { portfolios } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// GET - List all user portfolios
export async function GET() {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const userPortfolios = await db.query.portfolios.findMany({
      where: eq(portfolios.userId, clerkUser.id),
      orderBy: [portfolios.createdAt]
    });

    return Response.json({
      success: true,
      portfolios: userPortfolios
    });

  } catch (error) {
    console.error('Error fetching portfolios:', error);
    return Response.json({ 
      error: 'Failed to fetch portfolios' 
    }, { status: 500 });
  }
}

// POST - Create new portfolio
export async function POST(request: Request) {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await request.json();
    const { name, description, accountType, balance, currency } = body;

    // Validate required fields
    if (!name || !name.trim()) {
      return Response.json({ error: 'Portfolio name is required' }, { status: 400 });
    }

    if (!accountType || !['DEMO', 'LIVE', 'FUNDED_ACCOUNT', 'PERSONAL'].includes(accountType)) {
      return Response.json({ error: 'Invalid account type' }, { status: 400 });
    }

    if (!balance || isNaN(parseFloat(balance)) || parseFloat(balance) < 0) {
      return Response.json({ error: 'Invalid balance amount' }, { status: 400 });
    }

    if (!currency || !currency.trim()) {
      return Response.json({ error: 'Currency is required' }, { status: 400 });
    }

    // Create the new portfolio
    const newPortfolio = await db.insert(portfolios).values({
      userId: clerkUser.id,
      name: name.trim(),
      description: description?.trim() || null,
      accountType,
      balance: parseFloat(balance).toFixed(2),
      currency: currency.toUpperCase(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    console.log('New portfolio created:', {
      userId: clerkUser.id,
      portfolioId: newPortfolio[0]?.id,
      name: name.trim(),
    });

    return Response.json({
      success: true,
      message: 'Portfolio created successfully',
      portfolio: newPortfolio[0]
    });

  } catch (error) {
    console.error('Error creating portfolio:', error);
    
    // Handle unique constraint violations
    if (error instanceof Error && error.message.includes('unique')) {
      return Response.json({ 
        error: 'A portfolio with this name already exists' 
      }, { status: 409 });
    }

    return Response.json({ 
      error: 'Failed to create portfolio' 
    }, { status: 500 });
  }
}