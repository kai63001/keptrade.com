import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { portfolios, portfolioTransactions } from '@/lib/db/schema';
import { and, desc, eq } from 'drizzle-orm';

async function getPortfolioForUser(userId: string, portfolioId: string) {
  return db.query.portfolios.findFirst({
    where: and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)),
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const portfolio = await getPortfolioForUser(clerkUser.id, id);

    if (!portfolio) {
      return Response.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    const transactions = await db.query.portfolioTransactions.findMany({
      where: eq(portfolioTransactions.portfolioId, id),
      orderBy: [desc(portfolioTransactions.occurredAt)],
    });

    return Response.json({
      success: true,
      transactions,
    });
  } catch (error) {
    console.error('Error fetching portfolio transactions:', error);
    return Response.json({ error: 'Failed to fetch transactions' }, { status: 500 });
  }
}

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

    const body = await request.json();
    const { type, amount, occurredAt, title, note } = body ?? {};

    if (!type || !['DEPOSIT', 'WITHDRAW'].includes(type)) {
      return Response.json({ error: 'Invalid transaction type' }, { status: 400 });
    }

    const numericAmount = typeof amount === 'number' ? amount : parseFloat(String(amount));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return Response.json({ error: 'Invalid transaction amount' }, { status: 400 });
    }

    const occurredAtDate = occurredAt ? new Date(occurredAt) : new Date();
    if (Number.isNaN(occurredAtDate.getTime())) {
      return Response.json({ error: 'Invalid transaction date' }, { status: 400 });
    }

    const sanitizedTitle = typeof title === 'string' && title.trim().length > 0 ? title.trim() : null;
    const sanitizedNote = typeof note === 'string' && note.trim().length > 0 ? note.trim() : null;

    const result = await db.transaction(async (tx) => {
      const portfolio = await tx.query.portfolios.findFirst({
        where: and(eq(portfolios.id, id), eq(portfolios.userId, clerkUser.id)),
      });

      if (!portfolio) {
        throw new Error('Portfolio not found');
      }

      const insertPayload = {
        portfolioId: id,
        type,
        amount: numericAmount.toFixed(2),
        occurredAt: occurredAtDate,
        title: sanitizedTitle,
        note: sanitizedNote,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const [transaction] = await tx
        .insert(portfolioTransactions)
        .values(insertPayload)
        .returning();

      const adjustment = type === 'WITHDRAW' ? -numericAmount : numericAmount;
      const currentBalance = parseFloat(portfolio.balance) || 0;
      const updatedBalance = (currentBalance + adjustment).toFixed(2);

      await tx
        .update(portfolios)
        .set({
          balance: updatedBalance,
          updatedAt: new Date(),
        })
        .where(and(eq(portfolios.id, id), eq(portfolios.userId, clerkUser.id)));

      return {
        transaction,
        balance: updatedBalance,
      };
    });

    return Response.json({
      success: true,
      transaction: result.transaction,
      balance: result.balance,
    });
  } catch (error) {
    console.error('Error creating portfolio transaction:', error);

    if (error instanceof Error && error.message === 'Portfolio not found') {
      return Response.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    return Response.json({ error: 'Failed to create transaction' }, { status: 500 });
  }
}

export async function PATCH(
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
    const { transactionId, type, amount, occurredAt, title, note } = body ?? {};

    if (!transactionId) {
      return Response.json({ error: 'Transaction ID is required' }, { status: 400 });
    }

    if (type && !['DEPOSIT', 'WITHDRAW'].includes(type)) {
      return Response.json({ error: 'Invalid transaction type' }, { status: 400 });
    }

    const numericAmount =
      amount === undefined
        ? undefined
        : typeof amount === 'number'
        ? amount
        : parseFloat(String(amount));

    if (numericAmount !== undefined && (!Number.isFinite(numericAmount) || numericAmount <= 0)) {
      return Response.json({ error: 'Invalid transaction amount' }, { status: 400 });
    }

    const occurredAtDate = occurredAt ? new Date(occurredAt) : undefined;
    if (occurredAtDate && Number.isNaN(occurredAtDate.getTime())) {
      return Response.json({ error: 'Invalid transaction date' }, { status: 400 });
    }

    const sanitizedTitle = typeof title === 'string' && title.trim().length > 0 ? title.trim() : null;
    const sanitizedNote = typeof note === 'string' && note.trim().length > 0 ? note.trim() : null;

    const result = await db.transaction(async (tx) => {
      const portfolio = await tx.query.portfolios.findFirst({
        where: and(eq(portfolios.id, id), eq(portfolios.userId, clerkUser.id)),
      });

      if (!portfolio) {
        throw new Error('Portfolio not found');
      }

      const existingTransaction = await tx.query.portfolioTransactions.findFirst({
        where: and(eq(portfolioTransactions.id, transactionId), eq(portfolioTransactions.portfolioId, id)),
      });

      if (!existingTransaction) {
        throw new Error('Transaction not found');
      }

      const updatedType = (type ?? existingTransaction.type) as 'DEPOSIT' | 'WITHDRAW';
      const existingAmountValue = parseFloat(existingTransaction.amount);

      if (!Number.isFinite(existingAmountValue) || existingAmountValue <= 0) {
        throw new Error('Invalid transaction amount');
      }
      const updatedAmountValue =
        numericAmount !== undefined ? numericAmount : Number.isFinite(existingAmountValue) ? existingAmountValue : 0;

      if (!Number.isFinite(updatedAmountValue) || updatedAmountValue <= 0) {
        throw new Error('Invalid transaction amount');
      }

      const updatedOccurredAt = occurredAtDate ?? new Date(existingTransaction.occurredAt);

      const currentBalance = parseFloat(portfolio.balance) || 0;
      const previousEffect = existingTransaction.type === 'WITHDRAW' ? -existingAmountValue : existingAmountValue;
      const nextEffect = updatedType === 'WITHDRAW' ? -updatedAmountValue : updatedAmountValue;
      const updatedBalance = (currentBalance - previousEffect + nextEffect).toFixed(2);

      const [updatedTransaction] = await tx
        .update(portfolioTransactions)
        .set({
          type: updatedType,
          amount: updatedAmountValue.toFixed(2),
          occurredAt: updatedOccurredAt,
          title: sanitizedTitle,
          note: sanitizedNote,
          updatedAt: new Date(),
        })
        .where(eq(portfolioTransactions.id, transactionId))
        .returning();

      await tx
        .update(portfolios)
        .set({
          balance: updatedBalance,
          updatedAt: new Date(),
        })
        .where(and(eq(portfolios.id, id), eq(portfolios.userId, clerkUser.id)));

      return {
        transaction: updatedTransaction,
        balance: updatedBalance,
      };
    });

    return Response.json({
      success: true,
      transaction: result.transaction,
      balance: result.balance,
    });
  } catch (error) {
    console.error('Error updating portfolio transaction:', error);

    if (error instanceof Error && error.message === 'Portfolio not found') {
      return Response.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    if (error instanceof Error && error.message === 'Transaction not found') {
      return Response.json({ error: 'Transaction not found' }, { status: 404 });
    }

    return Response.json({ error: 'Failed to update transaction' }, { status: 500 });
  }
}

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

    const url = new URL(request.url);
    const transactionId = url.searchParams.get('transactionId');

    if (!transactionId) {
      return Response.json({ error: 'Transaction ID is required' }, { status: 400 });
    }

    const result = await db.transaction(async (tx) => {
      const portfolio = await tx.query.portfolios.findFirst({
        where: and(eq(portfolios.id, id), eq(portfolios.userId, clerkUser.id)),
      });

      if (!portfolio) {
        throw new Error('Portfolio not found');
      }

      const existingTransaction = await tx.query.portfolioTransactions.findFirst({
        where: and(eq(portfolioTransactions.id, transactionId), eq(portfolioTransactions.portfolioId, id)),
      });

      if (!existingTransaction) {
        throw new Error('Transaction not found');
      }

      const amountValue = parseFloat(existingTransaction.amount);

      if (!Number.isFinite(amountValue) || amountValue <= 0) {
        throw new Error('Invalid transaction amount');
      }
      const currentBalance = parseFloat(portfolio.balance) || 0;
      const effect = existingTransaction.type === 'WITHDRAW' ? -amountValue : amountValue;
      const updatedBalance = (currentBalance - effect).toFixed(2);

      await tx
        .delete(portfolioTransactions)
        .where(and(eq(portfolioTransactions.id, transactionId), eq(portfolioTransactions.portfolioId, id)));

      await tx
        .update(portfolios)
        .set({
          balance: updatedBalance,
          updatedAt: new Date(),
        })
        .where(and(eq(portfolios.id, id), eq(portfolios.userId, clerkUser.id)));

      return {
        balance: updatedBalance,
      };
    });

    return Response.json({
      success: true,
      balance: result.balance,
    });
  } catch (error) {
    console.error('Error deleting portfolio transaction:', error);

    if (error instanceof Error && error.message === 'Portfolio not found') {
      return Response.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    if (error instanceof Error && error.message === 'Transaction not found') {
      return Response.json({ error: 'Transaction not found' }, { status: 404 });
    }

    return Response.json({ error: 'Failed to delete transaction' }, { status: 500 });
  }
}
