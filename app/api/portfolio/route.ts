import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { portfolios, portfolioTransactions } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { getUserPlanType } from '@/lib/utils/plan-validation';
import { planLimits } from '@/lib/db';
import { checkRateLimit } from '@/lib/utils/rate-limit';

/**
 * Retrieve all portfolios belonging to the currently authenticated user.
 *
 * @returns A Response whose JSON body is either `{ success: true, portfolios: [...] }` on success, or `{ error: string }` on failure; status codes used include 200 for success, 401 when not authenticated, and 500 for server errors.
 */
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

/**
 * Create a new portfolio for the authenticated user, optionally recording initial transactions.
 *
 * Validates required fields, enforces per-user rate limits and plan-based portfolio limits, normalizes
 * and sanitizes provided transactions, computes the portfolio balance from those transactions, and
 * persists the portfolio and any valid transactions to the database.
 *
 * @param request - The incoming HTTP request containing portfolio data (name, description, accountType, currency, color, transactions).
 * @returns A JSON response object. On success, includes `success: true`, a message, and the created `portfolio` (with `balance`). On failure, includes an `error` message and an appropriate HTTP status (e.g., 400, 401, 403, 409, 429, 500).
 */
export async function POST(request: Request) {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const RATE_LIMIT_WINDOW = 60_000;
    const RATE_LIMIT_MAX = 10;
    if (!checkRateLimit(clerkUser.id, 'portfolio:create', RATE_LIMIT_MAX, RATE_LIMIT_WINDOW)) {
      return Response.json({
        error: 'Too many portfolio creations in a short period. Please try again shortly.',
      }, { status: 429 });
    }

    const body = await request.json();
    const { name, description, accountType, currency, color, transactions } = body;

    // Validate required fields
    if (!name || !name.trim()) {
      return Response.json({ error: 'Portfolio name is required' }, { status: 400 });
    }

    if (!accountType || !['DEMO', 'LIVE', 'FUNDED_ACCOUNT', 'PERSONAL'].includes(accountType)) {
      return Response.json({ error: 'Invalid account type' }, { status: 400 });
    }

    if (!currency || !currency.trim()) {
      return Response.json({ error: 'Currency is required' }, { status: 400 });
    }

    // Check if user can create more portfolios based on their plan
    const planType = await getUserPlanType();
    const planConfig = planLimits[planType];

    // Get current portfolio count
    const userPortfolios = await db.query.portfolios.findMany({
      where: eq(portfolios.userId, clerkUser.id),
      columns: { id: true }
    });

    const currentCount = userPortfolios.length;
    const maxAllowed = planConfig.maxPortfolios;
    const canCreate = maxAllowed === -1 || currentCount < maxAllowed;

    if (!canCreate) {
      const upgradeRequired = planType === 'FREE' ? 'STARTER' : 'PRO';
      const upgradeMessage = planType === 'FREE' 
        ? 'Upgrade to STARTER for 3 portfolios or PRO for unlimited portfolios'
        : 'Upgrade to PRO for unlimited portfolios';

      return Response.json({
        error: `You've reached the maximum of ${maxAllowed} portfolios for your plan`,
        upgradeRequired,
        upgradeMessage,
      }, { status: 403 });
    }

    const parsedColor = typeof color === 'string' && color.trim().length > 0 ? color.trim() : 'blue';

    const rawTransactions = Array.isArray(transactions) ? transactions : [];
    const sanitizedTransactions = rawTransactions
      .map((transaction) => {
        const type = transaction?.type === 'WITHDRAW' ? 'WITHDRAW' : 'DEPOSIT';
        const amount = typeof transaction?.amount === 'number' ? transaction.amount : parseFloat(transaction?.amount ?? '0');
        const occurredAt = new Date(transaction?.occurredAt ?? transaction?.date ?? Date.now());
        const title = typeof transaction?.title === 'string' ? transaction.title.trim() : null;
        const note = typeof transaction?.note === 'string' ? transaction.note.trim() : null;

        if (!Number.isFinite(amount) || amount <= 0) {
          return null;
        }

        if (Number.isNaN(occurredAt.getTime())) {
          return null;
        }

        return {
          type,
          amount: amount,
          occurredAt,
          title: title && title.length > 0 ? title : null,
          note: note && note.length > 0 ? note : null,
        };
      })
      .filter((transaction): transaction is {
        type: 'DEPOSIT' | 'WITHDRAW';
        amount: number;
        occurredAt: Date;
        title: string | null;
        note: string | null;
      } => transaction !== null);

    const netDeposit = sanitizedTransactions.reduce((total, transaction) => {
      return transaction.type === 'WITHDRAW' ? total - transaction.amount : total + transaction.amount;
    }, 0);

    // Create the new portfolio
    const createdAt = new Date();
    const [newPortfolio] = await db
      .insert(portfolios)
      .values({
        userId: clerkUser.id,
        name: name.trim(),
        description: description?.trim() || null,
        accountType,
        balance: netDeposit.toFixed(2),
        currency: currency.toUpperCase(),
        color: parsedColor,
        isActive: true,
        createdAt,
        updatedAt: createdAt,
      })
      .returning();

    if (!newPortfolio) {
      throw new Error('Failed to create portfolio');
    }

    if (sanitizedTransactions.length > 0) {
      await db.insert(portfolioTransactions).values(
        sanitizedTransactions.map((transaction) => ({
          portfolioId: newPortfolio.id,
          type: transaction.type,
          amount: transaction.amount.toFixed(2),
          occurredAt: transaction.occurredAt,
          title: transaction.title,
          note: transaction.note,
          createdAt,
          updatedAt: createdAt,
        }))
      );
    }

    
    return Response.json({
      success: true,
      message: 'Portfolio created successfully',
      portfolio: {
        ...newPortfolio,
        balance: newPortfolio.balance,
      }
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