import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { Portfolio } from '@/lib/db/schema';

const SELECTED_PORTFOLIO_KEY = 'selectedPortfolioId';

const getStoredPortfolioId = () => {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(SELECTED_PORTFOLIO_KEY);
};

const setStoredPortfolioId = (id: string | null) => {
  if (typeof window === 'undefined') return;
  if (id) {
    window.localStorage.setItem(SELECTED_PORTFOLIO_KEY, id);
  } else {
    window.localStorage.removeItem(SELECTED_PORTFOLIO_KEY);
  }
};

interface PortfolioState {
  // State
  portfolios: Portfolio[];
  activePortfolio: Portfolio | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  setPortfolios: (portfolios: Portfolio[]) => void;
  setActivePortfolio: (portfolio: Portfolio | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  // Async Actions
  fetchPortfolios: () => Promise<void>;
  switchPortfolio: (portfolioId: string) => Promise<void>;
  createPortfolio: (portfolioData: {
    name: string;
    description?: string;
    accountType: 'DEMO' | 'LIVE' | 'FUNDED_ACCOUNT' | 'PERSONAL';
    currency: string;
    color?: string;
    transactions?: Array<{
      type: 'DEPOSIT' | 'WITHDRAW';
      amount: number;
      occurredAt: string | Date;
      title?: string;
      note?: string;
    }>;
  }) => Promise<Portfolio>;
  updatePortfolio: (portfolioId: string, updates: Partial<Portfolio>) => Promise<Portfolio>;
  deletePortfolio: (portfolioId: string) => Promise<void>;
  refreshPortfolios: () => Promise<void>;

  // Utility Actions  
  reset: () => void;
  getPortfolioById: (id: string) => Portfolio | undefined;
  getTotalBalance: () => number;
  getPortfoliosByType: (type: 'DEMO' | 'LIVE' | 'FUNDED_ACCOUNT' | 'PERSONAL') => Portfolio[];
}

const initialState = {
  portfolios: [],
  activePortfolio: null,
  isLoading: true,
  error: null,
};

export const usePortfolioStore = create<PortfolioState>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        // Basic setters
        setPortfolios: (portfolios) => set({ portfolios }),
        setActivePortfolio: (activePortfolio) => set({ activePortfolio }),
        setLoading: (isLoading) => set({ isLoading }),
        setError: (error) => set({ error }),

        // Fetch all portfolios
        fetchPortfolios: async () => {
          set({ isLoading: true, error: null });
          
          try {
            const response = await fetch('/api/portfolio');
            
            if (!response.ok) {
              throw new Error('Failed to fetch portfolios');
            }

            const data = await response.json();
            
            if (data.success) {
              const portfolios = data.portfolios as Portfolio[];
              set({ portfolios });

              const storedId = getStoredPortfolioId();
              const stored = storedId ? portfolios.find(p => p.id === storedId) : null;
              if (storedId && !stored) {
                setStoredPortfolioId(null);
              }

              const active = stored || portfolios.find((p: Portfolio) => p.isActive);
              const portfolioToSet = active || portfolios[0] || null;

              set({ activePortfolio: portfolioToSet });

              setStoredPortfolioId(portfolioToSet ? portfolioToSet.id : null);

              console.log('📊 Portfolios loaded:', portfolios.length);
              console.log('🎯 Active portfolio:', portfolioToSet?.name);
            } else {
              throw new Error(data.error || 'Failed to load portfolios');
            }
          } catch (error) {
            console.error('❌ Error fetching portfolios:', error);
            set({ error: error instanceof Error ? error.message : 'Failed to fetch portfolios' });
          } finally {
            set({ isLoading: false });
          }
        },

        // Switch active portfolio (local state only)
        switchPortfolio: async (portfolioId) => {
          try {
            console.log('🔄 Switching to portfolio ID:', portfolioId);
            
            const { portfolios } = get();
            
            // Update local state - mark all as inactive, then mark target as active
            const updatedPortfolios = portfolios.map(p => ({ 
              ...p, 
              isActive: p.id === portfolioId 
            }));
            
            const newActive = updatedPortfolios.find(p => p.id === portfolioId);
            
            if (newActive) {
              set({ 
                portfolios: updatedPortfolios,
                activePortfolio: { ...newActive, isActive: true },
                error: null
              });

              setStoredPortfolioId(portfolioId);
              
              console.log('✅ Portfolio switched in Zustand to:', newActive.name);
              console.log('📊 Active portfolio updated for dashboard');
            } else {
              throw new Error('Portfolio not found in state');
            }
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Failed to switch portfolio';
            console.error('❌ Error switching portfolio:', errorMessage);
            set({ error: errorMessage });
          }
        },

        // Create new portfolio
        createPortfolio: async (portfolioData) => {
          try {
            type NormalizedTransaction = {
              type: 'DEPOSIT' | 'WITHDRAW';
              amount: number;
              occurredAt: string;
              title?: string;
              note?: string;
            };

            const payload = {
              name: portfolioData.name,
              description: portfolioData.description,
              accountType: portfolioData.accountType,
              currency: portfolioData.currency,
              color: portfolioData.color,
              transactions: (portfolioData.transactions ?? [])
                .map((transaction) => {
                  const amount = typeof transaction.amount === 'number' ? transaction.amount : Number(transaction.amount);
                  const occurredAt = transaction.occurredAt instanceof Date
                    ? transaction.occurredAt
                    : new Date(transaction.occurredAt);

                  if (!Number.isFinite(amount) || amount <= 0 || Number.isNaN(occurredAt.getTime())) {
                    return null;
                  }

                  const normalized: NormalizedTransaction = {
                    type: transaction.type,
                    amount,
                    occurredAt: occurredAt.toISOString(),
                    title: transaction.title,
                    note: transaction.note,
                  };

                  return normalized;
                })
                .filter((transaction): transaction is NormalizedTransaction => transaction !== null),
            };

            const response = await fetch('/api/portfolio', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(payload),
            });

            if (!response.ok) {
              const error = await response.json();
              throw new Error(error.error || 'Failed to create portfolio');
            }

            const data = await response.json();
            
            if (data.success) {
              // Refresh portfolios to get the latest state
              await get().fetchPortfolios();
              console.log('✅ Portfolio created:', data.portfolio.name);
              return data.portfolio;
            } else {
              throw new Error(data.error || 'Failed to create portfolio');
            }
          } catch (error) {
            console.error('❌ Error creating portfolio:', error);
            set({ error: error instanceof Error ? error.message : 'Failed to create portfolio' });
            throw error;
          }
        },

        // Update portfolio
        updatePortfolio: async (portfolioId, updates) => {
          try {
            const response = await fetch(`/api/portfolio/${portfolioId}`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(updates),
            });

            if (!response.ok) {
              const error = await response.json();
              throw new Error(error.error || 'Failed to update portfolio');
            }

            const data = await response.json();
            
            if (data.success) {
              // Refresh portfolios to get the latest state
              await get().fetchPortfolios();
              console.log('✅ Portfolio updated:', data.portfolio.name);
              return data.portfolio;
            } else {
              throw new Error(data.error || 'Failed to update portfolio');
            }
          } catch (error) {
            console.error('❌ Error updating portfolio:', error);
            set({ error: error instanceof Error ? error.message : 'Failed to update portfolio' });
            throw error;
          }
        },

        // Delete portfolio
        deletePortfolio: async (portfolioId) => {
          try {
            const response = await fetch(`/api/portfolio/${portfolioId}`, {
              method: 'DELETE',
            });

            if (!response.ok) {
              const error = await response.json();
              throw new Error(error.error || 'Failed to delete portfolio');
            }

            const storedId = getStoredPortfolioId();

            // Refresh portfolios to get the latest state
            await get().fetchPortfolios();

            if (storedId === portfolioId) {
              const { activePortfolio } = get();
              setStoredPortfolioId(activePortfolio?.id ?? null);
            }

            console.log('✅ Portfolio deleted');
          } catch (error) {
            console.error('❌ Error deleting portfolio:', error);
            set({ error: error instanceof Error ? error.message : 'Failed to delete portfolio' });
            throw error;
          }
        },

        // Refresh portfolios (alias for fetchPortfolios for compatibility)
        refreshPortfolios: async () => {
          await get().fetchPortfolios();
        },

        // Utility functions
        reset: () => set(initialState),
        
        getPortfolioById: (id) => {
          const { portfolios } = get();
          return portfolios.find(p => p.id === id);
        },

        getTotalBalance: () => {
          const { portfolios } = get();
          return portfolios.reduce((total, portfolio) => {
            return total + parseFloat(portfolio.balance);
          }, 0);
        },

        getPortfoliosByType: (type) => {
          const { portfolios } = get();
          return portfolios.filter(p => p.accountType === type);
        },
      }),
      {
        name: 'portfolio-store',
        // Only persist non-sensitive data
        partialize: (state) => ({
          activePortfolio: state.activePortfolio,
          portfolios: state.portfolios,
        }),
      }
    ),
    {
      name: 'portfolio-store',
    }
  )
);

// Selectors for optimized re-renders
export const useActivePortfolio = () => usePortfolioStore(state => state.activePortfolio);
export const usePortfolios = () => usePortfolioStore(state => state.portfolios);
export const usePortfolioLoading = () => usePortfolioStore(state => state.isLoading);
export const usePortfolioError = () => usePortfolioStore(state => state.error);

// Action selectors - using individual selectors to avoid object recreation
export const useFetchPortfolios = () => usePortfolioStore(state => state.fetchPortfolios);
export const useSwitchPortfolio = () => usePortfolioStore(state => state.switchPortfolio);
export const useCreatePortfolio = () => usePortfolioStore(state => state.createPortfolio);
export const useUpdatePortfolio = () => usePortfolioStore(state => state.updatePortfolio);
export const useDeletePortfolio = () => usePortfolioStore(state => state.deletePortfolio);
export const useRefreshPortfolios = () => usePortfolioStore(state => state.refreshPortfolios);
