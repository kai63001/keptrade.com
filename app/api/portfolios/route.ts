import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/libs/db';
import { portfolios, type NewPortfolio } from '@/libs/db/schema';
import { eq, desc } from 'drizzle-orm';

export async function GET() {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userPortfolios = await db
      .select()
      .from(portfolios)
      .where(eq(portfolios.clerkUserId, userId))
      .orderBy(desc(portfolios.isDefault), desc(portfolios.createdAt));

    return NextResponse.json({ portfolios: userPortfolios });
  } catch (error) {
    console.error('Error fetching portfolios:', error);
    return NextResponse.json({ error: 'Failed to fetch portfolios' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { clerkUserId, ...portfolioData } = body; // Remove clerkUserId from body

    // Check if user already has portfolios
    const existingPortfolios = await db
      .select({ id: portfolios.id })
      .from(portfolios)
      .where(eq(portfolios.clerkUserId, userId))
      .limit(1);

    // If this is the first portfolio, make it default
    const isFirstPortfolio = existingPortfolios.length === 0;

    const newPortfolio: NewPortfolio = {
      clerkUserId: userId, // Use server-side userId
      ...portfolioData,
      isDefault: isFirstPortfolio || portfolioData.isDefault || false,
    };

    const createdPortfolio = await db
      .insert(portfolios)
      .values(newPortfolio)
      .returning();

    return NextResponse.json({ portfolio: createdPortfolio[0] });
  } catch (error) {
    console.error('Error creating portfolio:', error);
    return NextResponse.json({ error: 'Failed to create portfolio' }, { status: 500 });
  }
}