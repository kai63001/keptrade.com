"use client"

import * as React from "react"
import { Check, ChevronDown, Wallet, TrendingUp, TrendingDown, Circle, Plus, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { usePortfolio } from "@/contexts/portfolio-context"
import { useRouter } from "next/navigation"

interface PortfolioSwitcherProps {
  className?: string
}

export function PortfolioSwitcher({ className }: PortfolioSwitcherProps) {
  const { selectedPortfolio, setSelectedPortfolio, portfolios, isLoading, error } = usePortfolio()
  const router = useRouter()

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
        <Circle className="h-4 w-4 animate-spin" />
        Loading portfolios...
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 text-sm text-destructive">
        <AlertCircle className="h-4 w-4" />
        Error: {error}
      </div>
    )
  }

  if (!selectedPortfolio || portfolios.length === 0) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
        <AlertCircle className="h-4 w-4" />
        No portfolios found
      </div>
    )
  }


  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-between px-3 py-4 h-auto bg-card border border-border rounded-lg hover:bg-accent/50",
            className
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
              <Wallet className="h-4 w-4 text-primary" />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight min-w-0">
              <span className="truncate font-medium text-foreground">
                {selectedPortfolio.name}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  ${selectedPortfolio.balance.toLocaleString()}
                </span>
                <div className={cn(
                  "flex items-center text-xs",
                  selectedPortfolio.profit >= 0 ? "text-green-600" : "text-red-600"
                )}>
                  {selectedPortfolio.profit >= 0 ? (
                    <TrendingUp className="h-3 w-3 mr-1" />
                  ) : (
                    <TrendingDown className="h-3 w-3 mr-1" />
                  )}
                  {selectedPortfolio.profit >= 0 ? "+" : ""}${selectedPortfolio.profit.toFixed(2)}
                </div>
              </div>
            </div>
          </div>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent
        className="w-80 p-2 bg-background border border-border shadow-lg rounded-lg"
        align="start"
        alignOffset={8}
        sideOffset={8}
      >
        <div className="px-3 py-2 text-sm font-medium text-muted-foreground">
          Switch Portfolio
        </div>
        
        {portfolios.map((portfolio) => (
          <DropdownMenuItem
            key={portfolio.id}
            className="p-3 cursor-pointer focus:bg-accent hover:bg-accent/50 rounded-md mx-1"
            onClick={() => setSelectedPortfolio(portfolio)}
          >
            <div className="flex items-center gap-3 w-full">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
                <Wallet className="h-4 w-4 text-primary" />
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-sm truncate text-foreground">
                    {portfolio.name}
                  </span>
                  {selectedPortfolio.id === portfolio.id && (
                    <Check className="h-4 w-4 text-primary" />
                  )}
                </div>
                
                <div className="flex items-center gap-2 mb-1">
                  <Badge 
                    variant={portfolio.status === "Demo" ? "secondary" : "default"} 
                    className="text-xs px-2 py-0.5"
                  >
                    <Circle className="h-2 w-2 mr-1 fill-current" />
                    {portfolio.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {portfolio.broker}
                  </span>
                </div>
                
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    Balance: ${portfolio.balance.toLocaleString()}
                  </span>
                  <div className={cn(
                    "flex items-center font-medium",
                    portfolio.profit >= 0 ? "text-green-600" : "text-red-600"
                  )}>
                    {portfolio.profit >= 0 ? (
                      <TrendingUp className="h-3 w-3 mr-1" />
                    ) : (
                      <TrendingDown className="h-3 w-3 mr-1" />
                    )}
                    {portfolio.profit >= 0 ? "+" : ""}${portfolio.profit.toFixed(2)}
                    <span className="ml-1">
                      P&L
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </DropdownMenuItem>
        ))}
        
        <DropdownMenuSeparator className="my-2" />
        
        <DropdownMenuItem
          className="p-3 cursor-pointer focus:bg-accent hover:bg-accent/50 rounded-md mx-1"
          onClick={() => router.push('/dashboard/create-portfolio')}
        >
          <div className="flex items-center gap-3 w-full">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
              <Plus className="h-4 w-4 text-primary" />
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-sm text-foreground">
                  Add Portfolio
                </span>
              </div>
              
              <div className="text-xs text-muted-foreground">
                Create a new trading portfolio
              </div>
            </div>
          </div>
        </DropdownMenuItem>
        
      </DropdownMenuContent>
    </DropdownMenu>
  )
}