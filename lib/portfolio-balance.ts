import { db } from '@/lib/db';
import { portfolios } from '@/lib/db/schema';
import { eq, sql as drizzleSql } from 'drizzle-orm';

export type BalanceExecutor = Pick<typeof db, 'update'>;

export async function incrementPortfolioBalance(
  client: BalanceExecutor,
  portfolioId: string,
  delta: number
) {
  if (!Number.isFinite(delta) || delta === 0) {
    return;
  }

  await client
    .update(portfolios)
    .set({
      balance: drizzleSql`${portfolios.balance} + ${delta}`,
      updatedAt: new Date(),
    })
    .where(eq(portfolios.id, portfolioId));
}
