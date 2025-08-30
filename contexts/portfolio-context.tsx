"use client"

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useUser } from '@clerk/nextjs'
import { useRouter, usePathname } from 'next/navigation'
import { type Portfolio as DBPortfolio } from '@/libs/db/schema'

// Extended Portfolio interface for UI display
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
  // Additional fields from database
  currency?: string
  totalTrades?: number
  winRate?: number
  riskPercentage?: number
  isDefault?: boolean
}

// Transform database portfolio to UI portfolio
function transformPortfolio(dbPortfolio: DBPortfolio): Portfolio {
  const currentBalance = parseFloat(dbPortfolio.currentBalance || '0')
  const totalPnl = parseFloat(dbPortfolio.totalPnl || '0')
  const initialBalance = parseFloat(dbPortfolio.initialBalance || '0')
  
  // Calculate derived values
  const equity = currentBalance + totalPnl
  const margin = equity * 0.05 // Assume 5% margin usage
  const freeMargin = equity - margin
  const marginLevel = margin > 0 ? (equity / margin) * 100 : 0
  const profitPercent = initialBalance > 0 ? (totalPnl / initialBalance) * 100 : 0
  
  return {
    id: dbPortfolio.id.toString(),
    name: dbPortfolio.name,
    balance: currentBalance,
    equity,
    margin,
    freeMargin,
    marginLevel,
    profit: totalPnl,
    profitPercent,
    status: dbPortfolio.status as 'Active' | 'Demo' | 'Inactive',
    broker: dbPortfolio.broker || 'Unknown',
    leverage: `1:${dbPortfolio.leverage || 1}`,
    currency: dbPortfolio.currency,
    totalTrades: dbPortfolio.totalTrades || 0,
    winRate: parseFloat(dbPortfolio.winRate || '0'),
    riskPercentage: parseFloat(dbPortfolio.riskPercentage || '2'),
    isDefault: dbPortfolio.isDefault
  }
}

interface PortfolioContextType {
  selectedPortfolio: Portfolio | null
  setSelectedPortfolio: (portfolio: Portfolio) => void
  portfolios: Portfolio[]
  isLoading: boolean
  error: string | null
  refreshPortfolios: () => Promise<void>
}

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined)

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const { user } = useUser()
  const router = useRouter()
  const pathname = usePathname()
  const [selectedPortfolio, setSelectedPortfolio] = useState<Portfolio | null>(null)
  const [portfolios, setPortfolios] = useState<Portfolio[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPortfolios = async () => {
    if (!user?.id) {
      setIsLoading(false)
      return
    }

    try {
      setIsLoading(true)
      setError(null)
      
      const response = await fetch('/api/portfolios/my')
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch portfolios')
      }
      
      const transformedPortfolios = data.portfolios.map(transformPortfolio)
      setPortfolios(transformedPortfolios)
      
      // If no portfolios found, redirect to create portfolio page
      if (transformedPortfolios.length === 0) {
        // Only redirect if not already on the create portfolio page
        if (!pathname.includes('/create-portfolio')) {
          console.log('🎯 No portfolios found - redirecting to create portfolio page')
          router.push('/dashboard/create-portfolio')
          return
        }
      }
      
      // Set default portfolio or first portfolio as selected
      const defaultPortfolio = transformedPortfolios.find((p: Portfolio) => p.isDefault) || transformedPortfolios[0]
      if (defaultPortfolio && !selectedPortfolio) {
        setSelectedPortfolio(defaultPortfolio)
      }
    } catch (err) {
      console.error('Error fetching portfolios:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch portfolios')
    } finally {
      setIsLoading(false)
    }
  }

  const refreshPortfolios = async () => {
    await fetchPortfolios()
  }

  useEffect(() => {
    if (user?.id) {
      fetchPortfolios()
    }
  }, [user?.id])

  return (
    <PortfolioContext.Provider 
      value={{ 
        selectedPortfolio, 
        setSelectedPortfolio, 
        portfolios,
        isLoading,
        error,
        refreshPortfolios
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