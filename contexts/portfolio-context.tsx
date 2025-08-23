"use client"

import React, { createContext, useContext, useState, ReactNode } from 'react'

export interface Portfolio {
  id: string
  name: string
  balance: number
  equity: number
  margin: number
  freeMargin: number
  marginLevel: number
  profit: number
  profitPercent: number
  status: 'Active' | 'Demo' | 'Inactive'
  broker: string
  leverage: string
}

export const portfolios: Portfolio[] = [
  {
    id: "PORT-001",
    name: "Main Trading Account",
    balance: 25000.00,
    equity: 27450.30,
    margin: 1250.00,
    freeMargin: 26200.30,
    marginLevel: 2196.02,
    profit: 2450.30,
    profitPercent: 9.8,
    status: "Active",
    broker: "IC Markets",
    leverage: "1:500"
  },
  {
    id: "PORT-002", 
    name: "Conservative Account",
    balance: 15000.00,
    equity: 15890.75,
    margin: 450.00,
    freeMargin: 15440.75,
    marginLevel: 3531.28,
    profit: 890.75,
    profitPercent: 5.9,
    status: "Active",
    broker: "OANDA",
    leverage: "1:100"
  },
  {
    id: "PORT-003",
    name: "Demo Practice",
    balance: 100000.00,
    equity: 103250.50,
    margin: 2100.00,
    freeMargin: 101150.50,
    marginLevel: 4916.69,
    profit: 3250.50,
    profitPercent: 3.3,
    status: "Demo",
    broker: "MetaTrader 5",
    leverage: "1:200"
  }
]

interface PortfolioContextType {
  selectedPortfolio: Portfolio
  setSelectedPortfolio: (portfolio: Portfolio) => void
  portfolios: Portfolio[]
}

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined)

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [selectedPortfolio, setSelectedPortfolio] = useState<Portfolio>(portfolios[0])

  return (
    <PortfolioContext.Provider 
      value={{ 
        selectedPortfolio, 
        setSelectedPortfolio, 
        portfolios 
      }}
    >
      {children}
    </PortfolioContext.Provider>
  )
}

export function usePortfolio() {
  const context = useContext(PortfolioContext)
  if (context === undefined) {
    throw new Error('usePortfolio must be used within a PortfolioProvider')
  }
  return context
}