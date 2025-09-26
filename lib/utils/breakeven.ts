export type BreakevenType = 'amount' | 'percent';

export interface BreakevenSettings {
  type: BreakevenType;
  from: number;
  to: number;
}

export interface RawBreakevenPreferences {
  breakevenType?: string | null;
  breakevenFrom?: string | number | null;
  breakevenTo?: string | number | null;
}

export interface BreakevenTradeContext {
  initialQuantity?: string | number | null;
  averageEntryPrice?: string | number | null;
}

export const BREAKEVEN_TYPES: BreakevenType[] = ['amount', 'percent'];

export const DEFAULT_BREAKEVEN_SETTINGS: BreakevenSettings = {
  type: 'amount',
  from: -10,
  to: 10,
};

const toNumberOrNull = (value: unknown): number | null => {
  if (value === null || value === undefined) {
    return null;
  }

  const parsed = typeof value === 'string' ? Number.parseFloat(value) : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const isValidBreakevenType = (value: unknown): value is BreakevenType => {
  return value === 'amount' || value === 'percent';
};

export const normalizeBreakevenSettings = (raw?: RawBreakevenPreferences | null): BreakevenSettings => {
  const type: BreakevenType = raw?.breakevenType === 'percent' ? 'percent' : 'amount';
  const from = toNumberOrNull(raw?.breakevenFrom);
  const to = toNumberOrNull(raw?.breakevenTo);

  let normalizedFrom = from ?? DEFAULT_BREAKEVEN_SETTINGS.from;
  let normalizedTo = to ?? DEFAULT_BREAKEVEN_SETTINGS.to;

  if (normalizedFrom > normalizedTo) {
    [normalizedFrom, normalizedTo] = [normalizedTo, normalizedFrom];
  }

  return {
    type,
    from: normalizedFrom,
    to: normalizedTo,
  };
};

const computeTradeExposure = (context?: BreakevenTradeContext | null): number | null => {
  if (!context) {
    return null;
  }

  const quantity = toNumberOrNull(context.initialQuantity);
  const entryPrice = toNumberOrNull(context.averageEntryPrice);

  if (!quantity || !entryPrice) {
    return null;
  }

  const exposure = Math.abs(quantity * entryPrice);
  return exposure > 0 ? exposure : null;
};

export const isBreakevenTrade = (
  netPnl: number,
  context: BreakevenTradeContext | null,
  settings: BreakevenSettings
): boolean => {
  if (!Number.isFinite(netPnl)) {
    return false;
  }

  if (settings.type === 'percent') {
    const exposure = computeTradeExposure(context);

    if (exposure) {
      const percentChange = (netPnl / exposure) * 100;
      return percentChange >= settings.from && percentChange <= settings.to;
    }
    // Fall back to amount-based check if exposure cannot be derived
  }

  return netPnl >= settings.from && netPnl <= settings.to;
};
