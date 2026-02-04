import { getSymbolByName, SymbolData } from '@/lib/data/symbols';

export interface PnLCalculationResult {
  pnl: number;
  pips: number;
  pipValue: number;
  contractValue: number;
}

export class PnLCalculator {
  /**
   * Calculate PnL for a trade with proper lot size and contract calculations
   */
  static calculatePnL({
    symbol,
    tradeType,
    lotSize,
    entryPrice,
    exitPrice,
    fees = 0
  }: {
    symbol: string;
    tradeType: 'BUY' | 'SELL';
    lotSize: number;
    entryPrice: number;
    exitPrice: number;
    fees?: number;
  }): PnLCalculationResult {
    const symbolData = getSymbolByName(symbol);
    
    if (!symbolData) {
      throw new Error(`Symbol ${symbol} not found in symbol data`);
    }

    return this.calculatePnLWithSymbolData({
      symbolData,
      tradeType,
      lotSize,
      entryPrice,
      exitPrice,
      fees
    });
  }

  /**
   * Calculate PnL using symbol data
   */
  static calculatePnLWithSymbolData({
    symbolData,
    tradeType,
    lotSize,
    entryPrice,
    exitPrice,
    fees = 0
  }: {
    symbolData: SymbolData;
    tradeType: 'BUY' | 'SELL';
    lotSize: number;
    entryPrice: number;
    exitPrice: number;
    fees?: number;
  }): PnLCalculationResult {
    // Calculate contract value (lot size × contract size)
    const contractValue = lotSize * symbolData.contractSize;
    
    // Calculate pip difference
    let pipDifference: number;
    
    if (tradeType === 'BUY') {
      pipDifference = exitPrice - entryPrice;
    } else {
      pipDifference = entryPrice - exitPrice;
    }
    
    // Convert price difference to pips
    const pips = pipDifference / symbolData.pipSize;
    
    // Calculate pip value based on symbol category
    let pipValue: number;
    
    if (symbolData.category === 'forex') {
      pipValue = this.calculateForexPipValue(symbolData, contractValue, (entryPrice + exitPrice) / 2);
    } else if (symbolData.category === 'crypto') {
      pipValue = this.calculateCryptoPipValue(symbolData, contractValue);
    } else if (
      symbolData.category === 'indices' ||
      symbolData.category === 'commodities' ||
      symbolData.category === 'futures'
    ) {
      pipValue = this.calculateIndicesCommoditiesPipValue(symbolData, contractValue);
    } else {
      // Default calculation for custom symbols
      pipValue = contractValue * symbolData.pipSize;
    }
    
    // Calculate total PnL
    const grossPnl = pips * pipValue;
    const netPnl = grossPnl - fees;
    
    return {
      pnl: netPnl,
      pips: pips,
      pipValue: pipValue,
      contractValue: contractValue
    };
  }

  /**
   * Calculate pip value for forex pairs
   */
  private static calculateForexPipValue(
    symbolData: SymbolData, 
    contractValue: number, 
    currentPrice?: number
  ): number {
    const symbol = symbolData.symbol;
    
    // For JPY pairs (XXX/JPY), we need to convert JPY pip value to USD
    if (symbol.endsWith('JPY')) {
      // Pip value in JPY = contract value × pip size
      // For USDJPY: 50,000 USD × 0.01 = 500 JPY per pip
      const pipValueInJPY = contractValue * symbolData.pipSize;
      
      // Convert JPY to USD using the actual exchange rate
      // For USDJPY at 147.714: 500 JPY ÷ 147.714 ≈ $3.38 USD per pip
      if (currentPrice && currentPrice > 0) {
        return pipValueInJPY / currentPrice;
      } else {
        // Fallback to approximate conversion rate
        return pipValueInJPY * 0.0068;
      }
    } else {
      // For non-JPY pairs: pip value = contract value × pip size
      return contractValue * symbolData.pipSize;
    }
  }

  /**
   * Calculate pip value for crypto pairs
   */
  private static calculateCryptoPipValue(symbolData: SymbolData, contractValue: number): number {
    // For crypto, pip value is usually: contract value × pip size
    return contractValue * symbolData.pipSize;
  }

  /**
   * Calculate pip value for indices, commodities, and futures contracts
   */
  private static calculateIndicesCommoditiesPipValue(symbolData: SymbolData, contractValue: number): number {
    return contractValue * symbolData.pipSize;
  }

  /**
   * Format PnL result for display
   */
  static formatPnLResult(result: PnLCalculationResult, currency = 'USD'): string {
    return `${result.pnl >= 0 ? '+' : ''}${result.pnl.toFixed(2)} ${currency} (${result.pips.toFixed(1)} pips)`;
  }

  /**
   * Validate trade parameters
   */
  static validateTradeParams({
    symbol,
    lotSize,
    entryPrice,
    exitPrice
  }: {
    symbol: string;
    lotSize: number;
    entryPrice: number;
    exitPrice: number;
  }): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    const symbolData = getSymbolByName(symbol);

    if (!symbolData) {
      errors.push(`Symbol ${symbol} not found`);
    } else {
      if (lotSize < symbolData.minLot || lotSize > symbolData.maxLot) {
        errors.push(`Lot size must be between ${symbolData.minLot} and ${symbolData.maxLot}`);
      }
    }

    if (entryPrice <= 0) {
      errors.push('Entry price must be greater than 0');
    }

    if (exitPrice <= 0) {
      errors.push('Exit price must be greater than 0');
    }

    if (lotSize <= 0) {
      errors.push('Lot size must be greater than 0');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

/**
 * Compute the net profit or loss for a single trade and return it as a numeric value.
 *
 * @returns The net PnL for the provided trade parameters; returns `0` if the calculation fails.
 */
export function calculateQuickPnL(
  symbol: string,
  tradeType: 'BUY' | 'SELL',
  lotSize: number,
  entryPrice: number,
  exitPrice: number,
  fees = 0
): number {
  try {
    const result = PnLCalculator.calculatePnL({
      symbol,
      tradeType,
      lotSize,
      entryPrice,
      exitPrice,
      fees
    });
    return result.pnl;
  } catch (error) {
    console.error('Error calculating PnL:', error);
    return 0;
  }
}