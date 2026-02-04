import { PnLCalculator } from '@/lib/utils/pnl-calculator';

export class TradeValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TradeValidationError';
  }
}

export interface StopLossInput {
  price?: string | null;
  isHit?: boolean | null;
  hitTime?: string | Date | null;
}

export interface TakeProfitInput {
  price: string;
  quantity: string;
  isHit?: boolean | null;
  hitTime?: string | Date | null;
  actualPrice?: string | null;
}

export interface ManualCloseInput {
  price: string;
  quantity: string;
  fees?: string | null;
  executionTime?: string | Date | null;
  reason?: string | null;
  notes?: string | null;
}

export interface TradeComputationInput {
  symbol: string;
  type: 'BUY' | 'SELL';
  quantity: string;
  entryPrice: string;
  executionTime?: string | Date | null;
  stopLoss?: StopLossInput | null;
  takeProfits?: TakeProfitInput[];
  manualCloses?: ManualCloseInput[];
  totalFees?: string | null;
}

export interface NormalizedTakeProfit {
  level: number;
  price: string;
  quantity: string;
  isHit: boolean;
  hitTime: Date | null;
  actualPrice: string | null;
  createdAt: Date;
}

export interface NormalizedManualClose {
  price: string;
  quantity: string;
  fees: string;
  executionTime: Date;
  reason: string | null;
  notes: string | null;
  createdAt: Date;
}

export interface NormalizedTradeEntry {
  type: 'ENTRY' | 'EXIT';
  quantity: string;
  price: string;
  fees: string;
  pnl?: string | null;
  executionTime: Date;
  notes: string | null;
  createdAt: Date;
}

export interface TradeComputationResult {
  normalizedSymbol: string;
  parsedQuantity: number;
  parsedEntryPrice: number;
  parsedStopLoss: number | null;
  tradeExecutionTime: Date;
  tradeValues: {
    type: 'BUY' | 'SELL';
    initialQuantity: string;
    currentQuantity: string;
    averageEntryPrice: string;
    averageExitPrice: string | null;
    stopLoss: string | null;
    status: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'CANCELLED';
    realizedPnl: string;
    unrealizedPnl: string;
    closeTime: Date | null;
  };
  realizedPnlNumber: number;
  takeProfitLevels: NormalizedTakeProfit[];
  manualCloses: NormalizedManualClose[];
  exitEntries: NormalizedTradeEntry[];
  initialEntry: NormalizedTradeEntry;
}

function parseDate(value: string | Date | null | undefined, errorMessage: string): Date {
  const parsed = value instanceof Date ? value : value ? new Date(value) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) {
    throw new TradeValidationError(errorMessage);
  }
  return parsed;
}

/**
 * Normalize a trade input and compute derived trade state, realized/unrealized P&L, and normalized entries.
 *
 * @param input - TradeComputationInput containing symbol, type, quantity, entry price and optional stop loss, take profits, manual closes, execution time, and total fees
 * @returns A TradeComputationResult with parsed numeric fields, normalized symbol, tradeValues summary (status, quantities, average prices, P&L, close time), realizedPnlNumber, arrays of normalized take profit levels and manual closes, exit entries, and the initial entry record
 * @throws {TradeValidationError} When input validation fails, for example:
 * - 'Invalid total fees'
 * - 'Symbol is required'
 * - 'Invalid trade type'
 * - 'Invalid quantity'
 * - 'Invalid entry price'
 * - 'Invalid execution time'
 * - 'Invalid stop loss'
 * - 'Invalid stop loss hit time'
 * - 'Invalid take profit hit time'
 * - 'Invalid take profit actual price'
 * - 'Invalid manual close fees'
 * - 'Invalid manual close execution time'
 */
export function prepareTradeComputation(input: TradeComputationInput): TradeComputationResult {
  const normalizedSymbol = input.symbol.trim().toUpperCase();
  
  // Parse total fees
  const totalFees = input.totalFees ? Number.parseFloat(input.totalFees) : 0;
  if (!Number.isFinite(totalFees) || totalFees < 0) {
    throw new TradeValidationError('Invalid total fees');
  }

  if (!normalizedSymbol) {
    throw new TradeValidationError('Symbol is required');
  }

  const tradeType = input.type;
  if (tradeType !== 'BUY' && tradeType !== 'SELL') {
    throw new TradeValidationError('Invalid trade type');
  }

  const parsedQuantity = Number.parseFloat(input.quantity);
  if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
    throw new TradeValidationError('Invalid quantity');
  }

  const parsedEntryPrice = Number.parseFloat(input.entryPrice);
  if (!Number.isFinite(parsedEntryPrice) || parsedEntryPrice <= 0) {
    throw new TradeValidationError('Invalid entry price');
  }

  let tradeExecutionTime: Date;
  if (input.executionTime) {
    tradeExecutionTime = parseDate(input.executionTime, 'Invalid execution time');
  } else {
    tradeExecutionTime = new Date();
  }

  let parsedStopLoss: number | null = null;
  let stopLossIsHit = false;
  let stopLossHitTime: Date | null = null;

  if (input.stopLoss?.price) {
    parsedStopLoss = Number.parseFloat(input.stopLoss.price);
    if (!Number.isFinite(parsedStopLoss) || parsedStopLoss <= 0) {
      throw new TradeValidationError('Invalid stop loss');
    }

    if (input.stopLoss.isHit && input.stopLoss.hitTime) {
      stopLossHitTime = parseDate(input.stopLoss.hitTime, 'Invalid stop loss hit time');
      stopLossIsHit = true;
    }
  }

  const processedTakeProfits = (input.takeProfits ?? [])
    .filter((tp) => {
      if (!tp.price || !tp.quantity) return false;
      const priceValue = Number.parseFloat(tp.price);
      const quantityValue = Number.parseFloat(tp.quantity);
      return Number.isFinite(priceValue) && priceValue > 0 && Number.isFinite(quantityValue) && quantityValue > 0;
    })
    .map((tp, index) => {
      const priceValue = Number.parseFloat(tp.price);
      const quantityValue = Number.parseFloat(tp.quantity);
      const isHit = Boolean(tp.isHit && tp.hitTime);
      const hitTime = isHit ? parseDate(tp.hitTime!, 'Invalid take profit hit time') : null;
      const actualPriceValue = tp.actualPrice ? Number.parseFloat(tp.actualPrice) : priceValue;

      if (isHit && !Number.isFinite(actualPriceValue)) {
        throw new TradeValidationError('Invalid take profit actual price');
      }

      return {
        level: index + 1,
        price: priceValue.toString(),
        quantity: quantityValue.toString(),
        isHit,
        hitTime,
        actualPrice: isHit ? actualPriceValue.toString() : null,
        createdAt: new Date(),
        priceValue,
        quantityValue,
        actualPriceValue: isHit ? actualPriceValue : null,
      };
    });

  const processedManualCloses = (input.manualCloses ?? [])
    .filter((close) => {
      if (!close.price || !close.quantity || !close.executionTime) return false;
      const priceValue = Number.parseFloat(close.price);
      const quantityValue = Number.parseFloat(close.quantity);
      return Number.isFinite(priceValue) && priceValue > 0 && Number.isFinite(quantityValue) && quantityValue > 0;
    })
    .map((close) => {
      const priceValue = Number.parseFloat(close.price);
      const quantityValue = Number.parseFloat(close.quantity);
      const feesValue = close.fees ? Number.parseFloat(close.fees) : 0;
      if (!Number.isFinite(feesValue) || feesValue < 0) {
        throw new TradeValidationError('Invalid manual close fees');
      }

      const executionTime = parseDate(close.executionTime!, 'Invalid manual close execution time');

      return {
        price: priceValue.toString(),
        quantity: quantityValue.toString(),
        fees: feesValue.toString(),
        executionTime,
        reason: close.reason?.trim() || null,
        notes: close.notes?.trim() || null,
        createdAt: new Date(),
        priceValue,
        quantityValue,
        feesValue,
      };
    });

  let totalClosedQuantity = 0;
  let totalClosedValue = 0;
  let latestCloseTime: Date | null = null;

  const hitTakeProfits = processedTakeProfits.filter((tp) => tp.isHit && tp.hitTime);
  for (const tp of hitTakeProfits) {
    const exitPrice = tp.actualPriceValue ?? tp.priceValue;
    totalClosedQuantity += tp.quantityValue;
    totalClosedValue += tp.quantityValue * exitPrice;

    if (!latestCloseTime || (tp.hitTime && tp.hitTime > latestCloseTime)) {
      latestCloseTime = tp.hitTime;
    }
  }

  for (const mc of processedManualCloses) {
    totalClosedQuantity += mc.quantityValue;
    totalClosedValue += mc.quantityValue * mc.priceValue;
    if (!latestCloseTime || mc.executionTime > latestCloseTime) {
      latestCloseTime = mc.executionTime;
    }
  }

  const isStopLossHit = stopLossIsHit && stopLossHitTime;

  let tradeStatus: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'CANCELLED' = 'PENDING';
  let realizedPnl = 0;
  const unrealizedPnl = 0;
  let currentQuantity = parsedQuantity;
  let closeTime: Date | null = null;
  let averageExitPrice: number | null = null;

  // Calculate remaining quantity after manual closes and take profits
  const remainingQuantity = Math.max(parsedQuantity - totalClosedQuantity, 0);
  
  if (isStopLossHit && parsedStopLoss !== null) {
    tradeStatus = 'CANCELLED';
    closeTime = stopLossHitTime;
    currentQuantity = 0;

    // Calculate P&L from manual closes/take profits first
    let manualClosePnl = 0;
    if (totalClosedQuantity > 0) {
      const avgManualExitPrice = totalClosedValue / totalClosedQuantity;
      try {
        const pnlResult = PnLCalculator.calculatePnL({
          symbol: normalizedSymbol,
          tradeType,
          lotSize: totalClosedQuantity,
          entryPrice: parsedEntryPrice,
          exitPrice: avgManualExitPrice,
          fees: 0, // Manual closes and take profits have their own fees handled separately
        });
        manualClosePnl = pnlResult.pnl;
      } catch (error) {
        console.warn(`PnL calculation failed for ${normalizedSymbol}, using simple calculation:`, error);
        manualClosePnl = (avgManualExitPrice - parsedEntryPrice) * totalClosedQuantity * (tradeType === 'BUY' ? 1 : -1);
      }
    }

    // Calculate P&L from stop loss on remaining quantity
    let stopLossPnl = 0;
    if (remainingQuantity > 0) {
      try {
        const pnlResult = PnLCalculator.calculatePnL({
          symbol: normalizedSymbol,
          tradeType,
          lotSize: remainingQuantity,  // Use remaining quantity, not full quantity
          entryPrice: parsedEntryPrice,
          exitPrice: parsedStopLoss,
          fees: 0, // Stop loss doesn't have additional fees
        });
        stopLossPnl = pnlResult.pnl;
      } catch (error) {
        console.warn(`PnL calculation failed for ${normalizedSymbol}, using simple calculation:`, error);
        stopLossPnl = (parsedStopLoss - parsedEntryPrice) * remainingQuantity * (tradeType === 'BUY' ? 1 : -1);
      }
    }
    
    realizedPnl = manualClosePnl + stopLossPnl;
    averageExitPrice = totalClosedQuantity > 0 
      ? ((totalClosedValue + (remainingQuantity * parsedStopLoss)) / parsedQuantity)
      : parsedStopLoss;
  } else if (totalClosedQuantity > 0) {
    currentQuantity = Math.max(parsedQuantity - totalClosedQuantity, 0);
    averageExitPrice = totalClosedValue / totalClosedQuantity;

    try {
      const pnlResult = PnLCalculator.calculatePnL({
        symbol: normalizedSymbol,
        tradeType,
        lotSize: totalClosedQuantity,
        entryPrice: parsedEntryPrice,
        exitPrice: averageExitPrice,
        fees: 0, // Manual closes and take profits have their own fees handled separately
      });
      realizedPnl = pnlResult.pnl;
    } catch (error) {
      console.warn(`PnL calculation failed for ${normalizedSymbol}, using simple calculation:`, error);
      realizedPnl = (averageExitPrice - parsedEntryPrice) * totalClosedQuantity * (tradeType === 'BUY' ? 1 : -1);
    }

    if (currentQuantity === 0) {
      tradeStatus = 'COMPLETED';
      closeTime = latestCloseTime;
    } else {
      tradeStatus = 'PARTIAL';
    }
  }

  const exitEntries: NormalizedTradeEntry[] = [];

  if (hitTakeProfits.length > 0) {
    for (const tp of hitTakeProfits) {
      const exitPrice = tp.actualPriceValue ?? tp.priceValue;
      let exitPnl: number;
      try {
        const pnlResult = PnLCalculator.calculatePnL({
          symbol: normalizedSymbol,
          tradeType,
          lotSize: tp.quantityValue,
          entryPrice: parsedEntryPrice,
          exitPrice,
          fees: 0, // Take profits don't have additional fees
        });
        exitPnl = pnlResult.pnl;
      } catch (error) {
        console.warn(`PnL calculation failed for ${normalizedSymbol}, using simple calculation:`, error);
        exitPnl = (exitPrice - parsedEntryPrice) * tp.quantityValue * (tradeType === 'BUY' ? 1 : -1);
      }

      exitEntries.push({
        type: 'EXIT',
        quantity: tp.quantityValue.toString(),
        price: exitPrice.toString(),
        fees: '0',
        pnl: exitPnl.toString(),
        executionTime: tp.hitTime ?? new Date(),
        notes: 'Take profit hit',
        createdAt: new Date(),
      });
    }
  }

  if (processedManualCloses.length > 0) {
    for (const mc of processedManualCloses) {
      let exitPnl: number;
      try {
        const pnlResult = PnLCalculator.calculatePnL({
          symbol: normalizedSymbol,
          tradeType,
          lotSize: mc.quantityValue,
          entryPrice: parsedEntryPrice,
          exitPrice: mc.priceValue,
          fees: mc.feesValue,
        });
        exitPnl = pnlResult.pnl;
      } catch (error) {
        console.warn(`PnL calculation failed for ${normalizedSymbol}, using simple calculation:`, error);
        exitPnl = (mc.priceValue - parsedEntryPrice) * mc.quantityValue * (tradeType === 'BUY' ? 1 : -1);
      }

      exitEntries.push({
        type: 'EXIT',
        quantity: mc.quantityValue.toString(),
        price: mc.priceValue.toString(),
        fees: mc.feesValue.toString(),
        pnl: exitPnl.toString(),
        executionTime: mc.executionTime,
        notes: mc.reason || 'Manual close',
        createdAt: new Date(),
      });
    }
  }

  if (isStopLossHit && parsedStopLoss !== null && stopLossHitTime) {
    // Calculate remaining quantity after manual closes and take profits
    const remainingForSL = Math.max(parsedQuantity - totalClosedQuantity, 0);
    
    let stopLossPnl: number;
    if (remainingForSL > 0) {
      try {
        const pnlResult = PnLCalculator.calculatePnL({
          symbol: normalizedSymbol,
          tradeType,
          lotSize: remainingForSL,  // Use remaining quantity, not full quantity
          entryPrice: parsedEntryPrice,
          exitPrice: parsedStopLoss,
          fees: 0, // Stop loss doesn't have additional fees
        });
        stopLossPnl = pnlResult.pnl;
      } catch (error) {
        console.warn(`PnL calculation failed for ${normalizedSymbol}, using simple calculation:`, error);
        stopLossPnl = (parsedStopLoss - parsedEntryPrice) * remainingForSL * (tradeType === 'BUY' ? 1 : -1);
      }
    } else {
      stopLossPnl = 0; // No remaining quantity to close
    }

    exitEntries.push({
      type: 'EXIT',
      quantity: remainingForSL.toString(),  // Show actual remaining quantity
      price: parsedStopLoss.toString(),
      fees: '0',
      pnl: stopLossPnl.toString(),
      executionTime: stopLossHitTime,
      notes: 'Stop loss hit',
      createdAt: new Date(),
    });
  }

  const takeProfitLevels: NormalizedTakeProfit[] = processedTakeProfits.map((tp) => ({
    level: tp.level,
    price: tp.price,
    quantity: tp.quantity,
    isHit: tp.isHit,
    hitTime: tp.hitTime,
    actualPrice: tp.actualPrice,
    createdAt: tp.createdAt,
  }));

  const manualCloses: NormalizedManualClose[] = processedManualCloses.map((mc) => ({
    price: mc.price,
    quantity: mc.quantity,
    fees: mc.fees,
    executionTime: mc.executionTime,
    reason: mc.reason,
    notes: mc.notes,
    createdAt: mc.createdAt,
  }));

  const initialEntry: NormalizedTradeEntry = {
    type: 'ENTRY',
    quantity: parsedQuantity.toString(),
    price: parsedEntryPrice.toString(),
    fees: '0',
    pnl: null,
    executionTime: tradeExecutionTime,
    notes: null,
    createdAt: new Date(),
  };

  return {
    normalizedSymbol,
    parsedQuantity,
    parsedEntryPrice,
    parsedStopLoss,
    tradeExecutionTime,
    tradeValues: {
      type: tradeType,
      initialQuantity: parsedQuantity.toString(),
      currentQuantity: currentQuantity.toString(),
      averageEntryPrice: parsedEntryPrice.toString(),
      averageExitPrice: averageExitPrice !== null ? averageExitPrice.toString() : null,
      stopLoss: parsedStopLoss !== null ? parsedStopLoss.toString() : null,
      status: tradeStatus,
      realizedPnl: realizedPnl.toString(),
      unrealizedPnl: unrealizedPnl.toString(),
      closeTime,
    },
    realizedPnlNumber: realizedPnl,
    takeProfitLevels,
    manualCloses,
    exitEntries,
    initialEntry,
  };
}