import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/libs/db';
import { portfolios, type NewPortfolio } from '@/libs/db/schema';
import { eq, desc } from 'drizzle-orm';
import { z, type ZodIssue } from 'zod';

// Validation schema for portfolio creation
const createPortfolioSchema = z.object({
  name: z.string().min(1, 'Portfolio name is required').max(100, 'Portfolio name too long'),
  description: z.string().optional(),
  currency: z.string().min(3).max(3, 'Currency must be 3 characters'),
  timezone: z.string().regex(/^[+-]\d{2}:\d{2}$/, 'Invalid timezone format'),
  initialBalance: z.string().refine((val: string) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0, 'Initial balance must be a positive number'),
  currentBalance: z.string().optional(),
  totalPnl: z.string().optional(),
  totalTrades: z.number().optional(),
  winRate: z.string().optional(),
  broker: z.string().min(1, 'Broker is required'),
  leverage: z.number().min(0).max(1000, 'Leverage must be between 0 and 1000'),
  riskPercentage: z.string().refine((val: string) => {
    const num = parseFloat(val);
    return !isNaN(num) && num >= 0.1 && num <= 100;
  }, 'Risk percentage must be between 0.1 and 100'),
  traderTypes: z.string().refine((val: string) => {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) && parsed.every((type: unknown) => typeof type === 'string');
    } catch {
      return false;
    }
  }, 'Trader types must be a valid JSON array of strings'),
  profitTargetPerDay: z.string().nullable().optional().refine((val: string | null | undefined) => {
    if (val === null || val === undefined || val === '') return true;
    const num = parseFloat(val);
    return !isNaN(num) && num > 0;
  }, 'Profit target must be a positive number'),
  maxLossPerDay: z.string().nullable().optional().refine((val: string | null | undefined) => {
    if (val === null || val === undefined || val === '') return true;
    const num = parseFloat(val);
    return !isNaN(num) && num > 0;
  }, 'Max loss must be a positive number'),
  maxEntriesPerDay: z.number().nullable().optional().refine((val: number | null | undefined) => {
    if (val === null || val === undefined) return true;
    return Number.isInteger(val) && val > 0;
  }, 'Max entries must be a positive integer'),
  status: z.enum(['Active', 'Demo', 'Inactive']).optional(),
  isDefault: z.boolean().optional(),
});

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

    // Validate the portfolio data
    const validationResult = createPortfolioSchema.safeParse(portfolioData);
    if (!validationResult.success) {
      const errors = validationResult.error.issues.map((err: ZodIssue) => `${err.path.join('.')}: ${err.message}`);
      return NextResponse.json({ 
        error: 'Validation failed', 
        details: errors 
      }, { status: 400 });
    }

    const validatedData = validationResult.data;

    // Check if user already has portfolios
    const existingPortfolios = await db
      .select({ id: portfolios.id })
      .from(portfolios)
      .where(eq(portfolios.clerkUserId, userId))
      .limit(1);

    // If this is the first portfolio, make it default
    const isFirstPortfolio = existingPortfolios.length === 0;

    // Prepare the portfolio data with proper defaults and transformations
    const newPortfolio: NewPortfolio = {
      clerkUserId: userId, // Use server-side userId
      name: validatedData.name,
      description: validatedData.description || null,
      currency: validatedData.currency,
      timezone: validatedData.timezone,
      initialBalance: validatedData.initialBalance,
      currentBalance: validatedData.currentBalance || validatedData.initialBalance,
      totalPnl: validatedData.totalPnl || '0.00',
      totalTrades: validatedData.totalTrades || 0,
      winRate: validatedData.winRate || '0.00',
      broker: validatedData.broker,
      leverage: validatedData.leverage,
      riskPercentage: validatedData.riskPercentage,
      traderTypes: validatedData.traderTypes,
      profitTargetPerDay: validatedData.profitTargetPerDay || null,
      maxLossPerDay: validatedData.maxLossPerDay || null,
      maxEntriesPerDay: validatedData.maxEntriesPerDay || null,
      status: validatedData.status || 'Active',
      isDefault: isFirstPortfolio || validatedData.isDefault || false,
    };

    const createdPortfolio = await db
      .insert(portfolios)
      .values(newPortfolio)
      .returning();

    return NextResponse.json({ 
      portfolio: createdPortfolio[0],
      message: 'Portfolio created successfully'
    });
  } catch (error) {
    console.error('Error creating portfolio:', error);
    
    // Handle specific database errors
    if (error instanceof Error) {
      if (error.message.includes('unique constraint')) {
        return NextResponse.json({ 
          error: 'Portfolio with this name already exists' 
        }, { status: 409 });
      }
    }
    
    return NextResponse.json({ 
      error: 'Failed to create portfolio',
      details: process.env.NODE_ENV === 'development' ? error : undefined
    }, { status: 500 });
  }
}