'use client';

import { useEffect } from 'react';
import { useUser } from '@clerk/nextjs';
import { usePortfolioStore } from '@/store/portfolio-store';

interface PortfolioProviderProps {
  children: React.ReactNode;
}

/**
 * Portfolio Provider component that initializes the Zustand store
 * This component should be used high up in the component tree
 */
export function PortfolioProvider({ children }: PortfolioProviderProps) {
  const { isLoaded, user } = useUser();
  const fetchPortfolios = usePortfolioStore(state => state.fetchPortfolios);
  const reset = usePortfolioStore(state => state.reset);

  useEffect(() => {
    if (isLoaded && user) {
      // Initialize portfolios when user is loaded
      fetchPortfolios();
    } else if (isLoaded && !user) {
      // Reset store when user logs out
      reset();
    }
  }, [isLoaded, user?.id]); // Use user.id to prevent function reference changes

  return <>{children}</>;
}