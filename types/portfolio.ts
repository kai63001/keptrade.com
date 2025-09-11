export interface Portfolio {
  id: string;
  name: string;
  description?: string;
  accountType: 'FTMO' | 'FUNDED_ACCOUNT' | 'PERSONAL' | 'PROP_FIRM' | 'DEMO' | 'LIVE';
  balance: number;
  currency: 'USD' | 'EUR' | 'GBP' | 'THB';
  createdAt: Date;
  isActive: boolean;
}

export interface PortfolioContextType {
  portfolios: Portfolio[];
  currentPortfolio: Portfolio | null;
  setCurrentPortfolio: (portfolio: Portfolio) => void;
  createPortfolio: (portfolio: Omit<Portfolio, 'id' | 'createdAt'>) => void;
  updatePortfolio: (id: string, updates: Partial<Portfolio>) => void;
  deletePortfolio: (id: string) => void;
  isLoading: boolean;
}