'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Portfolio, PortfolioContextType } from '@/types/portfolio';

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined);

export function usePortfolio() {
  const context = useContext(PortfolioContext);
  if (context === undefined) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return context;
}

// Mock data for demo purposes
const mockPortfolios: Portfolio[] = [
  {
    id: '1',
    name: 'FTMO Challenge',
    description: 'FTMO $100k Challenge Account',
    accountType: 'FTMO',
    balance: 100000,
    currency: 'USD',
    createdAt: new Date('2024-01-15'),
    isActive: true,
  },
  {
    id: '2',
    name: 'Personal Trading',
    description: 'My main trading account',
    accountType: 'PERSONAL',
    balance: 25000,
    currency: 'USD',
    createdAt: new Date('2024-02-01'),
    isActive: true,
  },
];

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [portfolios, setPortfolios] = useState<Portfolio[]>(mockPortfolios);
  const [currentPortfolio, setCurrentPortfolio] = useState<Portfolio | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate loading and set first portfolio as current
    const timer = setTimeout(() => {
      if (portfolios.length > 0 && !currentPortfolio) {
        setCurrentPortfolio(portfolios[0]);
      }
      setIsLoading(false);
    }, 100);

    return () => clearTimeout(timer);
  }, [portfolios, currentPortfolio]);

  const createPortfolio = (portfolioData: Omit<Portfolio, 'id' | 'createdAt'>) => {
    const newPortfolio: Portfolio = {
      ...portfolioData,
      id: Date.now().toString(),
      createdAt: new Date(),
    };
    setPortfolios(prev => [...prev, newPortfolio]);
    
    // Set as current portfolio if it's the first one
    if (portfolios.length === 0) {
      setCurrentPortfolio(newPortfolio);
    }
  };

  const updatePortfolio = (id: string, updates: Partial<Portfolio>) => {
    setPortfolios(prev => 
      prev.map(portfolio => 
        portfolio.id === id ? { ...portfolio, ...updates } : portfolio
      )
    );
    
    // Update current portfolio if it's the one being updated
    if (currentPortfolio?.id === id) {
      setCurrentPortfolio(prev => prev ? { ...prev, ...updates } : null);
    }
  };

  const deletePortfolio = (id: string) => {
    setPortfolios(prev => prev.filter(portfolio => portfolio.id !== id));
    
    // If current portfolio is deleted, switch to first available
    if (currentPortfolio?.id === id) {
      const remaining = portfolios.filter(p => p.id !== id);
      setCurrentPortfolio(remaining.length > 0 ? remaining[0] : null);
    }
  };

  const value: PortfolioContextType = {
    portfolios,
    currentPortfolio,
    setCurrentPortfolio,
    createPortfolio,
    updatePortfolio,
    deletePortfolio,
    isLoading,
  };

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
}