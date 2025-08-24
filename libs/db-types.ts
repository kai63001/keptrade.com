// Database types for the trading journal application
export interface User {
  id: number;
  clerk_id: string;
  email: string;
  name?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Portfolio {
  id: number;
  user_id: number;
  name: string;
  description?: string;
  currency: string;
  initial_balance: number;
  current_balance: number;
  status: string;
  created_at: Date;
  updated_at: Date;
  trade_count?: number;
  total_pnl?: number;
}

export interface Trade {
  id: number;
  portfolio_id: number;
  symbol: string;
  trade_type: 'buy' | 'sell';
  entry_price: number;
  exit_price?: number;
  quantity: number;
  pnl?: number;
  fee: number;
  status: 'open' | 'closed' | 'cancelled';
  entry_date: Date;
  exit_date?: Date;
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

// Database connection status
export interface DatabaseStatus {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  latency?: string;
  error?: string;
  database?: {
    health: number;
    server_time: string;
    pg_version: string;
  };
}

// API Response wrapper
export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  success: boolean;
  message?: string;
}

// Trading journal specific types
export interface TradeStatistics {
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  win_rate: number;
  total_pnl: number;
  average_win: number;
  average_loss: number;
  profit_factor: number;
  largest_win: number;
  largest_loss: number;
}

export interface PortfolioSummary extends Portfolio {
  statistics: TradeStatistics;
  recent_trades: Trade[];
}

// Database utility functions
export const dbUtils = {
  // Format currency values
  formatCurrency(amount: number, currency = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  },

  // Calculate PnL for a trade
  calculatePnL(trade: Partial<Trade>): number {
    if (!trade.entry_price || !trade.exit_price || !trade.quantity) {
      return 0;
    }

    const multiplier = trade.trade_type === 'buy' ? 1 : -1;
    const priceDiff = (trade.exit_price - trade.entry_price) * multiplier;
    return (priceDiff * trade.quantity) - (trade.fee || 0);
  },

  // Calculate win rate
  calculateWinRate(trades: Trade[]): number {
    const closedTrades = trades.filter(t => t.status === 'closed' && t.pnl !== null);
    if (closedTrades.length === 0) return 0;
    
    const winningTrades = closedTrades.filter(t => (t.pnl || 0) > 0);
    return (winningTrades.length / closedTrades.length) * 100;
  },

  // Get trade statistics
  getTradeStatistics(trades: Trade[]): TradeStatistics {
    const closedTrades = trades.filter(t => t.status === 'closed' && t.pnl !== null);
    
    if (closedTrades.length === 0) {
      return {
        total_trades: 0,
        winning_trades: 0,
        losing_trades: 0,
        win_rate: 0,
        total_pnl: 0,
        average_win: 0,
        average_loss: 0,
        profit_factor: 0,
        largest_win: 0,
        largest_loss: 0,
      };
    }

    const winningTrades = closedTrades.filter(t => (t.pnl || 0) > 0);
    const losingTrades = closedTrades.filter(t => (t.pnl || 0) < 0);
    
    const totalPnl = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
    const totalWins = winningTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
    const totalLosses = Math.abs(losingTrades.reduce((sum, t) => sum + (t.pnl || 0), 0));
    
    const averageWin = winningTrades.length > 0 ? totalWins / winningTrades.length : 0;
    const averageLoss = losingTrades.length > 0 ? totalLosses / losingTrades.length : 0;
    
    const profitFactor = totalLosses > 0 ? totalWins / totalLosses : totalWins > 0 ? Infinity : 0;
    
    const largestWin = winningTrades.length > 0 ? Math.max(...winningTrades.map(t => t.pnl || 0)) : 0;
    const largestLoss = losingTrades.length > 0 ? Math.min(...losingTrades.map(t => t.pnl || 0)) : 0;

    return {
      total_trades: closedTrades.length,
      winning_trades: winningTrades.length,
      losing_trades: losingTrades.length,
      win_rate: this.calculateWinRate(trades),
      total_pnl: totalPnl,
      average_win: averageWin,
      average_loss: averageLoss,
      profit_factor: profitFactor,
      largest_win: largestWin,
      largest_loss: largestLoss,
    };
  },

  // Format percentage
  formatPercentage(value: number, decimals = 2): string {
    return `${value.toFixed(decimals)}%`;
  },

  // Generate portfolio report
  generatePortfolioReport(portfolio: Portfolio, trades: Trade[]): PortfolioSummary {
    const statistics = this.getTradeStatistics(trades);
    const recentTrades = trades
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 10);

    return {
      ...portfolio,
      statistics,
      recent_trades: recentTrades,
    };
  }
};

// Export common database errors
export const DatabaseErrors = {
  CONNECTION_FAILED: 'Database connection failed',
  QUERY_FAILED: 'Database query failed',
  INVALID_DATA: 'Invalid data provided',
  NOT_FOUND: 'Record not found',
  DUPLICATE_ENTRY: 'Duplicate entry',
  FOREIGN_KEY_CONSTRAINT: 'Foreign key constraint violation',
} as const;

// Export validation helpers
export const validators = {
  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  isValidCurrency(currency: string): boolean {
    const validCurrencies = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'NZD'];
    return validCurrencies.includes(currency.toUpperCase());
  },

  isValidTradeType(type: string): type is 'buy' | 'sell' {
    return type === 'buy' || type === 'sell';
  },

  isValidTradeStatus(status: string): status is 'open' | 'closed' | 'cancelled' {
    return ['open', 'closed', 'cancelled'].includes(status);
  },

  isPositiveNumber(value: number): boolean {
    return typeof value === 'number' && value > 0 && !isNaN(value);
  },
};