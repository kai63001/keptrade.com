import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { Trade } from '@/lib/db/schema';

interface TradesState {
  // State
  trades: Trade[];
  isLoading: boolean;
  error: string | null;

  // Actions
  setTrades: (trades: Trade[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  // Async Actions
  fetchTrades: (portfolioId: string) => Promise<void>;
  refreshTrades: (portfolioId: string) => Promise<void>;

  // Utility Actions  
  reset: () => void;
  getTradeById: (id: string) => Trade | undefined;
  getTradesBySymbol: (symbol: string) => Trade[];
  getOpenTrades: () => Trade[];
  getClosedTrades: () => Trade[];
}

const initialState = {
  trades: [],
  isLoading: false,
  error: null,
};

export const useTradesStore = create<TradesState>()(
  devtools(
    (set, get) => ({
      ...initialState,

      // Basic setters
      setTrades: (trades) => set({ trades }),
      setLoading: (isLoading) => set({ isLoading }),
      setError: (error) => set({ error }),

      // Fetch trades for a specific portfolio
      fetchTrades: async (portfolioId: string) => {
        set({ isLoading: true, error: null });
        
        try {
          const response = await fetch(`/api/trades?portfolioId=${portfolioId}`);
          
          if (!response.ok) {
            throw new Error('Failed to fetch trades');
          }

          const data = await response.json();
          
          if (data.success) {
            set({ trades: data.trades });
            console.log('📈 Trades loaded:', data.trades.length);
          } else {
            throw new Error(data.error || 'Failed to load trades');
          }
        } catch (error) {
          console.error('❌ Error fetching trades:', error);
          set({ error: error instanceof Error ? error.message : 'Failed to fetch trades' });
        } finally {
          set({ isLoading: false });
        }
      },

      // Refresh trades (alias for fetchTrades for compatibility)
      refreshTrades: async (portfolioId: string) => {
        await get().fetchTrades(portfolioId);
      },

      // Utility functions
      reset: () => set(initialState),
      
      getTradeById: (id: string) => {
        const { trades } = get();
        return trades.find(t => t.id === id);
      },

      getTradesBySymbol: (symbol: string) => {
        const { trades } = get();
        return trades.filter(t => t.symbol.toLowerCase() === symbol.toLowerCase());
      },

      getOpenTrades: () => {
        const { trades } = get();
        return trades.filter(t => t.status === 'PENDING');
      },

      getClosedTrades: () => {
        const { trades } = get();
        return trades.filter(t => t.status === 'COMPLETED' || t.status === 'CANCELLED');
      },
    }),
    {
      name: 'trades-store',
    }
  )
);

// Selectors for optimized re-renders
export const useTrades = () => useTradesStore(state => state.trades);
export const useTradesLoading = () => useTradesStore(state => state.isLoading);
export const useTradesError = () => useTradesStore(state => state.error);

// Action selectors - using individual selectors to avoid object recreation
export const useFetchTrades = () => useTradesStore(state => state.fetchTrades);
export const useRefreshTrades = () => useTradesStore(state => state.refreshTrades);