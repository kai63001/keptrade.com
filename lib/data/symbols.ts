export interface SymbolData {
  symbol: string;
  name: string;
  category: 'forex' | 'crypto' | 'stocks' | 'indices' | 'commodities' | 'futures' | 'custom';
  contractSize: number;
  minLot: number;
  maxLot: number;
  leverage: number[];
  pipSize: number;
  spread?: number;
  swapLong?: number;
  swapShort?: number;
}

// Forex pairs with standard contract sizes (100,000 units of base currency)
export const FOREX_SYMBOLS: SymbolData[] = [
  // Major pairs
  { symbol: 'EURUSD', name: 'Euro vs US Dollar', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.0001, spread: 0.8 },
  { symbol: 'GBPUSD', name: 'British Pound vs US Dollar', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.0001, spread: 1.2 },
  { symbol: 'USDJPY', name: 'US Dollar vs Japanese Yen', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.01, spread: 0.8 },
  { symbol: 'USDCHF', name: 'US Dollar vs Swiss Franc', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.0001, spread: 1.0 },
  { symbol: 'AUDUSD', name: 'Australian Dollar vs US Dollar', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.0001, spread: 1.4 },
  { symbol: 'USDCAD', name: 'US Dollar vs Canadian Dollar', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.0001, spread: 1.2 },
  { symbol: 'NZDUSD', name: 'New Zealand Dollar vs US Dollar', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.0001, spread: 1.8 },
  
  // Minor pairs
  { symbol: 'EURGBP', name: 'Euro vs British Pound', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.0001, spread: 1.1 },
  { symbol: 'EURJPY', name: 'Euro vs Japanese Yen', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.01, spread: 1.2 },
  { symbol: 'GBPJPY', name: 'British Pound vs Japanese Yen', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.01, spread: 2.1 },
  { symbol: 'EURCHF', name: 'Euro vs Swiss Franc', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.0001, spread: 1.8 },
  { symbol: 'EURAUD', name: 'Euro vs Australian Dollar', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.0001, spread: 2.4 },
  { symbol: 'GBPCHF', name: 'British Pound vs Swiss Franc', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.0001, spread: 2.8 },
  { symbol: 'AUDCAD', name: 'Australian Dollar vs Canadian Dollar', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.0001, spread: 2.1 },
  { symbol: 'AUDCHF', name: 'Australian Dollar vs Swiss Franc', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.0001, spread: 2.5 },
  { symbol: 'AUDJPY', name: 'Australian Dollar vs Japanese Yen', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.01, spread: 1.9 },
  { symbol: 'CADJPY', name: 'Canadian Dollar vs Japanese Yen', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.01, spread: 2.2 },
  { symbol: 'CHFJPY', name: 'Swiss Franc vs Japanese Yen', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.01, spread: 2.4 },
  { symbol: 'NZDJPY', name: 'New Zealand Dollar vs Japanese Yen', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100, 200, 400, 500], pipSize: 0.01, spread: 2.8 },

  // Exotic pairs
  { symbol: 'USDTRY', name: 'US Dollar vs Turkish Lira', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 50, leverage: [1, 5, 10, 20, 30, 50], pipSize: 0.0001, spread: 15.0 },
  { symbol: 'USDZAR', name: 'US Dollar vs South African Rand', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 50, leverage: [1, 5, 10, 20, 30, 50], pipSize: 0.0001, spread: 35.0 },
  { symbol: 'USDMXN', name: 'US Dollar vs Mexican Peso', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 50, leverage: [1, 5, 10, 20, 30, 50], pipSize: 0.0001, spread: 85.0 },
  { symbol: 'USDSEK', name: 'US Dollar vs Swedish Krona', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100], pipSize: 0.0001, spread: 12.0 },
  { symbol: 'USDNOK', name: 'US Dollar vs Norwegian Krone', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100], pipSize: 0.0001, spread: 18.0 },
  { symbol: 'USDPLN', name: 'US Dollar vs Polish Zloty', category: 'forex', contractSize: 100000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 30, 50, 100], pipSize: 0.0001, spread: 22.0 },
];

// Cryptocurrency pairs
export const CRYPTO_SYMBOLS: SymbolData[] = [
  // Major crypto pairs
  { symbol: 'BTCUSDT', name: 'Bitcoin vs Tether', category: 'crypto', contractSize: 1, minLot: 0.001, maxLot: 100, leverage: [1, 2, 5, 10, 20, 25, 50, 75, 100, 125], pipSize: 0.01, spread: 0.1 },
  { symbol: 'ETHUSDT', name: 'Ethereum vs Tether', category: 'crypto', contractSize: 1, minLot: 0.01, maxLot: 1000, leverage: [1, 2, 5, 10, 20, 25, 50, 75, 100], pipSize: 0.01, spread: 0.05 },
  { symbol: 'BNBUSDT', name: 'Binance Coin vs Tether', category: 'crypto', contractSize: 1, minLot: 0.01, maxLot: 1000, leverage: [1, 2, 5, 10, 20, 25, 50, 75], pipSize: 0.01, spread: 0.1 },
  { symbol: 'ADAUSDT', name: 'Cardano vs Tether', category: 'crypto', contractSize: 1, minLot: 1, maxLot: 100000, leverage: [1, 2, 5, 10, 20, 25, 50, 75], pipSize: 0.0001, spread: 0.001 },
  { symbol: 'XRPUSDT', name: 'Ripple vs Tether', category: 'crypto', contractSize: 1, minLot: 1, maxLot: 100000, leverage: [1, 2, 5, 10, 20, 25, 50, 75], pipSize: 0.0001, spread: 0.001 },
  { symbol: 'SOLUSDT', name: 'Solana vs Tether', category: 'crypto', contractSize: 1, minLot: 0.1, maxLot: 10000, leverage: [1, 2, 5, 10, 20, 25, 50, 75], pipSize: 0.01, spread: 0.02 },
  { symbol: 'DOTUSDT', name: 'Polkadot vs Tether', category: 'crypto', contractSize: 1, minLot: 0.1, maxLot: 10000, leverage: [1, 2, 5, 10, 20, 25, 50, 75], pipSize: 0.001, spread: 0.01 },
  { symbol: 'AVAXUSDT', name: 'Avalanche vs Tether', category: 'crypto', contractSize: 1, minLot: 0.1, maxLot: 10000, leverage: [1, 2, 5, 10, 20, 25, 50], pipSize: 0.01, spread: 0.02 },
  { symbol: 'MATICUSDT', name: 'Polygon vs Tether', category: 'crypto', contractSize: 1, minLot: 1, maxLot: 100000, leverage: [1, 2, 5, 10, 20, 25, 50], pipSize: 0.0001, spread: 0.001 },
  { symbol: 'LINKUSDT', name: 'Chainlink vs Tether', category: 'crypto', contractSize: 1, minLot: 0.1, maxLot: 10000, leverage: [1, 2, 5, 10, 20, 25, 50], pipSize: 0.001, spread: 0.01 },
  { symbol: 'LTCUSDT', name: 'Litecoin vs Tether', category: 'crypto', contractSize: 1, minLot: 0.01, maxLot: 1000, leverage: [1, 2, 5, 10, 20, 25, 50], pipSize: 0.01, spread: 0.05 },
  { symbol: 'BCHUSDT', name: 'Bitcoin Cash vs Tether', category: 'crypto', contractSize: 1, minLot: 0.01, maxLot: 1000, leverage: [1, 2, 5, 10, 20, 25, 50], pipSize: 0.01, spread: 0.1 },
  { symbol: 'UNIUSDT', name: 'Uniswap vs Tether', category: 'crypto', contractSize: 1, minLot: 0.1, maxLot: 10000, leverage: [1, 2, 5, 10, 20, 25], pipSize: 0.001, spread: 0.02 },
  { symbol: 'ATOMUSDT', name: 'Cosmos vs Tether', category: 'crypto', contractSize: 1, minLot: 0.1, maxLot: 10000, leverage: [1, 2, 5, 10, 20, 25], pipSize: 0.001, spread: 0.02 },
  { symbol: 'VETUSDT', name: 'VeChain vs Tether', category: 'crypto', contractSize: 1, minLot: 10, maxLot: 1000000, leverage: [1, 2, 5, 10, 20, 25], pipSize: 0.00001, spread: 0.0001 },
  
  // DeFi tokens
  { symbol: 'AAVEUSDT', name: 'Aave vs Tether', category: 'crypto', contractSize: 1, minLot: 0.01, maxLot: 1000, leverage: [1, 2, 5, 10, 20], pipSize: 0.01, spread: 0.1 },
  { symbol: 'COMPUSDT', name: 'Compound vs Tether', category: 'crypto', contractSize: 1, minLot: 0.01, maxLot: 1000, leverage: [1, 2, 5, 10, 20], pipSize: 0.01, spread: 0.2 },
  { symbol: 'MKRUSDT', name: 'Maker vs Tether', category: 'crypto', contractSize: 1, minLot: 0.001, maxLot: 100, leverage: [1, 2, 5, 10, 20], pipSize: 0.1, spread: 1.0 },
  
  // Meme coins
  { symbol: 'DOGEUSDT', name: 'Dogecoin vs Tether', category: 'crypto', contractSize: 1, minLot: 10, maxLot: 1000000, leverage: [1, 2, 5, 10, 20, 25], pipSize: 0.00001, spread: 0.0001 },
  { symbol: 'SHIBUSDT', name: 'Shiba Inu vs Tether', category: 'crypto', contractSize: 1, minLot: 100000, maxLot: 100000000, leverage: [1, 2, 5, 10, 20], pipSize: 0.000000001, spread: 0.000000001 },
];

// Stock indices
export const INDICES_SYMBOLS: SymbolData[] = [
  { symbol: 'SPX500', name: 'S&P 500 Index', category: 'indices', contractSize: 1, minLot: 0.1, maxLot: 100, leverage: [1, 5, 10, 20, 50, 100], pipSize: 0.01, spread: 0.4 },
  { symbol: 'NAS100', name: 'NASDAQ 100 Index', category: 'indices', contractSize: 1, minLot: 0.1, maxLot: 100, leverage: [1, 5, 10, 20, 50, 100], pipSize: 0.01, spread: 1.0 },
  { symbol: 'DJ30', name: 'Dow Jones 30 Index', category: 'indices', contractSize: 1, minLot: 0.1, maxLot: 100, leverage: [1, 5, 10, 20, 50, 100], pipSize: 0.01, spread: 2.0 },
  { symbol: 'UK100', name: 'FTSE 100 Index', category: 'indices', contractSize: 1, minLot: 0.1, maxLot: 100, leverage: [1, 5, 10, 20, 50], pipSize: 0.01, spread: 1.5 },
  { symbol: 'GER40', name: 'DAX 40 Index', category: 'indices', contractSize: 1, minLot: 0.1, maxLot: 100, leverage: [1, 5, 10, 20, 50], pipSize: 0.01, spread: 1.0 },
  { symbol: 'FR40', name: 'CAC 40 Index', category: 'indices', contractSize: 1, minLot: 0.1, maxLot: 100, leverage: [1, 5, 10, 20, 50], pipSize: 0.01, spread: 1.8 },
  { symbol: 'JP225', name: 'Nikkei 225 Index', category: 'indices', contractSize: 1, minLot: 0.1, maxLot: 100, leverage: [1, 5, 10, 20, 50], pipSize: 1, spread: 6.0 },
  { symbol: 'AUS200', name: 'ASX 200 Index', category: 'indices', contractSize: 1, minLot: 0.1, maxLot: 100, leverage: [1, 5, 10, 20], pipSize: 0.01, spread: 3.0 },
];

// Commodities
export const COMMODITIES_SYMBOLS: SymbolData[] = [
  { symbol: 'XAUUSD', name: 'Gold vs US Dollar', category: 'commodities', contractSize: 100, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 50, 100, 200], pipSize: 0.01, spread: 0.35 },
  { symbol: 'XAGUSD', name: 'Silver vs US Dollar', category: 'commodities', contractSize: 5000, minLot: 0.01, maxLot: 100, leverage: [1, 10, 20, 50, 100], pipSize: 0.001, spread: 0.025 },
  { symbol: 'XPDUSD', name: 'Palladium vs US Dollar', category: 'commodities', contractSize: 100, minLot: 0.01, maxLot: 50, leverage: [1, 10, 20, 50], pipSize: 0.01, spread: 3.0 },
  { symbol: 'XPTUSD', name: 'Platinum vs US Dollar', category: 'commodities', contractSize: 100, minLot: 0.01, maxLot: 50, leverage: [1, 10, 20, 50], pipSize: 0.01, spread: 2.8 },
  { symbol: 'USOIL', name: 'US Crude Oil', category: 'commodities', contractSize: 1000, minLot: 0.01, maxLot: 500, leverage: [1, 10, 20, 33], pipSize: 0.01, spread: 0.05 },
  { symbol: 'UKOIL', name: 'UK Brent Oil', category: 'commodities', contractSize: 1000, minLot: 0.01, maxLot: 500, leverage: [1, 10, 20, 33], pipSize: 0.01, spread: 0.05 },
];

// Futures contracts (tick sizes map to pipSize for PnL calculations)
export const FUTURES_SYMBOLS: SymbolData[] = [
  { symbol: 'ES', name: 'E-mini S&P 500 Futures', category: 'futures', contractSize: 50, minLot: 1, maxLot: 50, leverage: [1, 5, 10, 20, 50], pipSize: 0.25, spread: 0.25 },
  { symbol: 'MES', name: 'Micro E-mini S&P 500 Futures', category: 'futures', contractSize: 5, minLot: 1, maxLot: 100, leverage: [1, 5, 10, 20, 50], pipSize: 0.25, spread: 0.25 },
  { symbol: 'NQ', name: 'E-mini Nasdaq 100 Futures', category: 'futures', contractSize: 20, minLot: 1, maxLot: 50, leverage: [1, 5, 10, 20, 50], pipSize: 0.25, spread: 0.5 },
  { symbol: 'MNQ', name: 'Micro E-mini Nasdaq Futures', category: 'futures', contractSize: 2, minLot: 1, maxLot: 100, leverage: [1, 5, 10, 20, 50], pipSize: 0.25, spread: 0.5 },
  { symbol: 'YM', name: 'E-mini Dow Jones Futures', category: 'futures', contractSize: 5, minLot: 1, maxLot: 50, leverage: [1, 5, 10, 20, 50], pipSize: 1, spread: 1 },
  { symbol: 'MYM', name: 'Micro E-mini Dow Jones Futures', category: 'futures', contractSize: 0.5, minLot: 1, maxLot: 100, leverage: [1, 5, 10, 20, 50], pipSize: 1, spread: 1 },
  { symbol: 'RTY', name: 'E-mini Russell 2000 Futures', category: 'futures', contractSize: 50, minLot: 1, maxLot: 50, leverage: [1, 5, 10, 20, 50], pipSize: 0.1, spread: 0.3 },
  { symbol: 'M2K', name: 'Micro E-mini Russell 2000 Futures', category: 'futures', contractSize: 5, minLot: 1, maxLot: 100, leverage: [1, 5, 10, 20, 50], pipSize: 0.1, spread: 0.3 },
  { symbol: '6E', name: 'Euro FX Futures', category: 'futures', contractSize: 125000, minLot: 1, maxLot: 50, leverage: [1, 5, 10, 20, 50], pipSize: 0.00005, spread: 0.0001 },
  { symbol: '6B', name: 'British Pound Futures', category: 'futures', contractSize: 62500, minLot: 1, maxLot: 50, leverage: [1, 5, 10, 20, 50], pipSize: 0.0001, spread: 0.0002 },
  { symbol: '6J', name: 'Japanese Yen Futures', category: 'futures', contractSize: 12500000, minLot: 1, maxLot: 50, leverage: [1, 5, 10, 20, 50], pipSize: 0.0000005, spread: 0.000001 },
  { symbol: 'CL', name: 'Crude Oil Futures (NYMEX)', category: 'futures', contractSize: 1000, minLot: 1, maxLot: 100, leverage: [1, 5, 10, 20, 33], pipSize: 0.01, spread: 0.05 },
  { symbol: 'GC', name: 'Gold Futures (COMEX)', category: 'futures', contractSize: 100, minLot: 1, maxLot: 100, leverage: [1, 5, 10, 20, 50], pipSize: 0.1, spread: 0.1 },
  { symbol: 'SI', name: 'Silver Futures (COMEX)', category: 'futures', contractSize: 5000, minLot: 1, maxLot: 100, leverage: [1, 5, 10, 20, 50], pipSize: 0.005, spread: 0.01 },
  { symbol: 'ZB', name: '30-Year Treasury Bond Futures', category: 'futures', contractSize: 1000, minLot: 1, maxLot: 50, leverage: [1, 5, 10, 20, 50], pipSize: 0.03125, spread: 0.03125 },
  { symbol: 'ZN', name: '10-Year Treasury Note Futures', category: 'futures', contractSize: 1000, minLot: 1, maxLot: 50, leverage: [1, 5, 10, 20, 50], pipSize: 0.015625, spread: 0.015625 },
  { symbol: 'ZW', name: 'Wheat Futures (CBOT)', category: 'futures', contractSize: 50, minLot: 1, maxLot: 100, leverage: [1, 5, 10, 20, 50], pipSize: 0.25, spread: 0.5 },
  { symbol: 'ZS', name: 'Soybean Futures (CBOT)', category: 'futures', contractSize: 50, minLot: 1, maxLot: 100, leverage: [1, 5, 10, 20, 50], pipSize: 0.25, spread: 0.5 },
  { symbol: 'HE', name: 'Lean Hog Futures (CME)', category: 'futures', contractSize: 400, minLot: 1, maxLot: 50, leverage: [1, 5, 10, 20, 50], pipSize: 0.025, spread: 0.05 },
];

// All symbols combined
export const ALL_SYMBOLS: SymbolData[] = [
  ...FOREX_SYMBOLS,
  ...CRYPTO_SYMBOLS,
  ...INDICES_SYMBOLS,
  ...FUTURES_SYMBOLS,
  ...COMMODITIES_SYMBOLS,
];

// Helper functions
export const getSymbolByName = (symbol: string): SymbolData | undefined => {
  return ALL_SYMBOLS.find(s => s.symbol.toLowerCase() === symbol.toLowerCase());
};

export const getSymbolsByCategory = (category: SymbolData['category']): SymbolData[] => {
  return ALL_SYMBOLS.filter(s => s.category === category);
};

export const searchSymbols = (query: string): SymbolData[] => {
  const lowercaseQuery = query.toLowerCase();
  return ALL_SYMBOLS.filter(s => 
    s.symbol.toLowerCase().includes(lowercaseQuery) || 
    s.name.toLowerCase().includes(lowercaseQuery)
  );
};

export const formatContractSize = (contractSize: number): string => {
  if (contractSize >= 1000000) {
    return `${contractSize / 1000000}M`;
  } else if (contractSize >= 1000) {
    return `${contractSize / 1000}K`;
  }
  return contractSize.toString();
};
