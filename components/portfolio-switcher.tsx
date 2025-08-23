"use client"

import * as React from "react"
import { Check, ChevronDown, Wallet, TrendingUp, TrendingDown, Circle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { usePortfolio } from "@/contexts/portfolio-context"

interface PortfolioSwitcherProps {
  className?: string
}

export function PortfolioSwitcher({ className }: PortfolioSwitcherProps) {
  const { selectedPortfolio, setSelectedPortfolio, portfolios } = usePortfolio()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-between px-3 py-6 h-auto bg-sidebar-accent/50 hover:bg-sidebar-accent transition-all duration-200 border border-transparent hover:border-sidebar-accent-foreground/10",
            className
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
              <Wallet className="h-4 w-4 text-primary" />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight min-w-0">
              <span className="truncate font-semibold text-sidebar-foreground">
                {selectedPortfolio.name}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  ${selectedPortfolio.equity.toLocaleString()}
                </span>
                <div className={cn(
                  "flex items-center text-xs",
                  selectedPortfolio.profit >= 0 ? "text-chart-1" : "text-chart-2"
                )}>
                  {selectedPortfolio.profit >= 0 ? (
                    <TrendingUp className="h-3 w-3 mr-1" />
                  ) : (
                    <TrendingDown className="h-3 w-3 mr-1" />
                  )}
                  {selectedPortfolio.profitPercent >= 0 ? "+" : ""}{selectedPortfolio.profitPercent}%
                </div>
              </div>
            </div>
          </div>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent
        className="w-80 p-2"
        align="start"
        alignOffset={8}
        sideOffset={8}
      >
        <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">
          Switch Portfolio
        </div>
        
        {portfolios.map((portfolio) => (
          <DropdownMenuItem
            key={portfolio.id}
            className="p-3 cursor-pointer focus:bg-accent/50 hover:bg-accent/30 transition-colors duration-150"
            onClick={() => setSelectedPortfolio(portfolio)}
          >
            <div className="flex items-center gap-3 w-full">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
                <Wallet className="h-4 w-4 text-primary" />
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-sm truncate">
                    {portfolio.name}
                  </span>
                  {selectedPortfolio.id === portfolio.id && (
                    <Check className="h-4 w-4 text-primary" />
                  )}
                </div>
                
                <div className="flex items-center gap-2 mb-1">
                  <Badge 
                    variant={portfolio.status === "Demo" ? "secondary" : "default"} 
                    className="text-xs px-1.5 py-0"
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
                    Equity: ${portfolio.equity.toLocaleString()}
                  </span>
                  <div className={cn(
                    "flex items-center font-medium",
                    portfolio.profit >= 0 ? "text-chart-1" : "text-chart-2"
                  )}>
                    {portfolio.profit >= 0 ? (
                      <TrendingUp className="h-3 w-3 mr-1" />
                    ) : (
                      <TrendingDown className="h-3 w-3 mr-1" />
                    )}
                    {portfolio.profit >= 0 ? "+" : ""}${portfolio.profit.toFixed(2)}
                    <span className="ml-1">
                      ({portfolio.profitPercent >= 0 ? "+" : ""}{portfolio.profitPercent}%)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </DropdownMenuItem>
        ))}
        
        <div className="border-t pt-2 mt-2">
          <DropdownMenuItem className="p-3 cursor-pointer focus:bg-accent/50 hover:bg-accent/30 transition-colors duration-150">
            <div className="flex items-center gap-3 w-full text-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted border border-border">
                <Circle className="h-4 w-4 text-muted-foreground" />
              </div>
              <span className="font-medium">Add New Portfolio</span>
            </div>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}