import { currentUser } from '@clerk/nextjs/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import {
  portfolios,
  trades,
  tradeEntries,
  manualCloses as manualClosesTable,
} from '@/lib/db/schema';
import { parseTradeCsv, type ParsedCsvTrade } from '@/lib/trades/csv-import';
import { prepareTradeComputation, TradeValidationError } from '@/lib/trades/calculations';
import { getUserPlanType } from '@/lib/utils/plan-validation';
import { incrementPortfolioBalance } from '@/lib/portfolio-balance';
import { checkRateLimit } from '@/lib/utils/rate-limit';

const MAX_IMPORT_ROWS = 500;

interface ImportSummary {
  imported: number;
  errors: Array<{ rowNumber: number; reason: string }>;
  warnings: Array<{ rowNumber: number; reason: string }>;
}

/**
 * Calculate the total fee charges for a parsed CSV trade.
 *
 * Treats `commission`, `taxes`, and `swap` fields (when present as negative values)
 * as charges, converts them to positive amounts, sums them, and rounds the result
 * to two decimal places.
 *
 * @param trade - Parsed CSV trade record containing optional `commission`, `taxes`, and `swap` fields
 * @returns The sum of the fee charges as a number rounded to two decimals
 */
function computeFeeCharges(trade: ParsedCsvTrade): number {
  const commissionCharge = trade.commission && trade.commission < 0 ? -trade.commission : 0;
  const taxesCharge = trade.taxes && trade.taxes < 0 ? -trade.taxes : 0;
  const swapCharge = trade.swap && trade.swap < 0 ? -trade.swap : 0;
  return Number((commissionCharge + taxesCharge + swapCharge).toFixed(2));
}

/**
 * Import a parsed CSV trade into the database and apply resulting balance changes to the portfolio.
 *
 * Creates the trade record, associated trade entries, and any manual close rows derived from the parsed trade;
 * computes fees, realized and net profit, and increments the portfolio balance by the net profit delta when non-zero.
 *
 * @param trade - The parsed CSV trade data to import
 * @param portfolioId - The ID of the portfolio that will own the imported trade
 * @returns The ID of the created trade
 */
async function importTrade(
  trade: ParsedCsvTrade,
  portfolioId: string,
) {
  const manualCloseReason = trade.comment
    ? `Imported (${trade.source.toUpperCase()}) - ${trade.comment}`
    : `Imported (${trade.source.toUpperCase()})`;

  const manualCloses = trade.closeTime && trade.exitPrice
    ? [{
        price: trade.exitPrice,
        quantity: trade.quantity,
        executionTime: trade.closeTime.toISOString(),
        fees: '0',
        reason: manualCloseReason,
      }]
    : [];

  const totalFeesNumber = computeFeeCharges(trade);
  const totalFeesString = totalFeesNumber.toFixed(2);

  const computation = prepareTradeComputation({
    symbol: trade.symbol,
    type: trade.type,
    quantity: trade.quantity,
    entryPrice: trade.entryPrice,
    executionTime: trade.openTime.toISOString(),
    manualCloses,
    totalFees: totalFeesString,
  });

  let realizedGross = computation.realizedPnlNumber;
  let netProfit = realizedGross - totalFeesNumber;

  if (typeof trade.profit === 'number') {
    netProfit = Number(trade.profit.toFixed(2));
    realizedGross = Number((netProfit + totalFeesNumber).toFixed(2));
    computation.tradeValues.realizedPnl = realizedGross.toFixed(2);
    if (computation.exitEntries.length > 0) {
      computation.exitEntries = computation.exitEntries.map((entry, index) => ({
        ...entry,
        pnl: index === 0 ? netProfit.toFixed(2) : '0',
      }));
    }
  } else {
    computation.tradeValues.realizedPnl = realizedGross.toFixed(2);
  }

  const manualCloseRows = trade.closeTime && trade.exitPrice
    ? computation.manualCloses.map((close, index) => ({
        price: close.price,
        quantity: close.quantity,
        fees: close.fees,
        executionTime: close.executionTime,
        reason: close.reason ?? manualCloseReason,
        notes: close.notes,
        createdAt: close.createdAt,
        pnl: computation.exitEntries[index]?.pnl ?? null,
      }))
    : [];

  const delta = Number(netProfit.toFixed(2));

  const { tradeId } = await db.transaction(async (tx) => {
    const [created] = await tx.insert(trades).values({
      portfolioId,
      symbol: computation.normalizedSymbol,
      type: computation.tradeValues.type,
      initialQuantity: computation.tradeValues.initialQuantity,
      currentQuantity: computation.tradeValues.currentQuantity,
      averageEntryPrice: computation.tradeValues.averageEntryPrice,
      averageExitPrice: computation.tradeValues.averageExitPrice,
      stopLoss: computation.tradeValues.stopLoss,
      status: computation.tradeValues.status,
      realizedPnl: computation.tradeValues.realizedPnl,
      unrealizedPnl: computation.tradeValues.unrealizedPnl,
      totalFees: totalFeesString,
      openTime: computation.tradeExecutionTime,
      closeTime: computation.tradeValues.closeTime,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning({ id: trades.id });

    await tx.insert(tradeEntries).values({
      tradeId: created.id,
      ...computation.initialEntry,
    });

    if (computation.exitEntries.length > 0) {
      await tx.insert(tradeEntries).values(
        computation.exitEntries.map((entry) => ({
          tradeId: created.id,
          ...entry,
        })),
      );
    }

    if (manualCloseRows.length > 0) {
      await tx.insert(manualClosesTable).values(
        manualCloseRows.map((close) => ({
          ...close,
          tradeId: created.id,
        })),
      );
    }

    return { tradeId: created.id };
  });

  if (delta !== 0) {
    await incrementPortfolioBalance(db, portfolioId, delta);
  }

  return tradeId;
}

/**
 * Imports trades from a multipart/form-data CSV payload and creates trades in the authenticated user's portfolio.
 *
 * @param request - HTTP request with a multipart/form-data body containing `file` (CSV) and `portfolioId`.
 * @returns A Response whose JSON body contains either an import summary (`success`, `imported`, `errors`, `warnings`, `source`, `delimiter`) on success or an `error` message with an appropriate HTTP status on failure.
 */
export async function POST(request: Request) {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const withinLimit = checkRateLimit(clerkUser.id, 'trade:import', 5, 5 * 60_000);
    if (!withinLimit) {
      return Response.json({
        error: 'Too many import attempts. Please wait a few minutes and try again.',
      }, { status: 429 });
    }

    const planType = await getUserPlanType();
    if (planType === 'FREE') {
      return Response.json({
        error: 'CSV import requires a Starter plan or higher.',
        upgradeRequired: 'Upgrade to STARTER or PRO to import trades via CSV',
      }, { status: 403 });
    }

    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.includes('multipart/form-data')) {
      return Response.json({ error: 'Expected multipart form data' }, { status: 400 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const portfolioId = formData.get('portfolioId');

    if (!portfolioId || typeof portfolioId !== 'string') {
      return Response.json({ error: 'portfolioId is required' }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return Response.json({ error: 'CSV file is required' }, { status: 400 });
    }

    const portfolio = await db.query.portfolios.findFirst({
      where: and(
        eq(portfolios.id, portfolioId),
        eq(portfolios.userId, clerkUser.id),
      ),
    });

    if (!portfolio) {
      return Response.json({ error: 'Portfolio not found' }, { status: 404 });
    }

    const fileText = await file.text();
    const parsed = parseTradeCsv(fileText);

    if (parsed.trades.length === 0) {
      return Response.json({
        error: 'No valid trades found in CSV',
        warnings: parsed.warnings,
      }, { status: 400 });
    }

    if (parsed.trades.length > MAX_IMPORT_ROWS) {
      return Response.json({
        error: `Import limited to ${MAX_IMPORT_ROWS} trades at a time`,
      }, { status: 400 });
    }

    const summary: ImportSummary = {
      imported: 0,
      errors: [],
      warnings: parsed.warnings,
    };

    for (const trade of parsed.trades) {
      try {
        await importTrade(trade, portfolioId);
        summary.imported += 1;
      } catch (error) {
        const reason = error instanceof TradeValidationError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Unknown error';
        summary.errors.push({ rowNumber: trade.rowNumber, reason });
      }
    }

    return Response.json({
      success: summary.errors.length === 0,
      ...summary,
      source: parsed.source,
      delimiter: parsed.delimiter,
    });
  } catch (error) {
    console.error('Error importing trades via CSV:', error);
    return Response.json({ error: 'Failed to import trades' }, { status: 500 });
  }
}