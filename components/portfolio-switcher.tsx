"use client"

import * as React from "react"
import { Check, ChevronDown, Wallet, TrendingUp, TrendingDown, Circle, Plus, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { usePortfolioCheck } from "@/hooks/use-portfolio-check"
import { CreatePortfolioModal } from "@/components/create-portfolio-modal"
import { useState } from "react"

interface PortfolioSwitcherProps {
  className?: string
}

export function PortfolioSwitcher({ className }: PortfolioSwitcherProps) {
  const { portfolios, isLoading, showCreateModal, closeCreateModal, refreshPortfolios } = usePortfolioCheck()
  const [selectedPortfolio, setSelectedPortfolio] = useState(portfolios[0] || null)
  const [showAddModal, setShowAddModal] = useState(false)

  // Update selected portfolio when portfolios change
  React.useEffect(() => {
    if (portfolios.length > 0 && !selectedPortfolio) {
      const defaultPortfolio = portfolios.find(p => p.isDefault) || portfolios[0]
      setSelectedPortfolio(defaultPortfolio)
    }
  }, [portfolios, selectedPortfolio])

  const handleCreateSuccess = async () => {
    await refreshPortfolios()
    closeCreateModal()
  }

  const handleAddSuccess = async () => {
    await refreshPortfolios()
    setShowAddModal(false)
  }

  if (!selectedPortfolio) {
    return (
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-between px-3 py-6 h-auto bg-sidebar-accent/50 animate-pulse",
            className
          )}
          disabled
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted"></div>
          </div>
        </Button>
    )
  }

  // Loading state
  if (isLoading) {
    return (
      <Button
        variant="ghost"
        className={cn(
          "w-full justify-between px-3 py-6 h-auto bg-sidebar-accent/50 animate-pulse",
          className
        )}
        disabled
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight min-w-0">
            <span className="truncate font-semibold text-muted-foreground">Loading...</span>
          </div>
        </div>
      </Button>
    )
  }

  // No portfolios state
  if (portfolios.length === 0) {
    return (
      <>
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-between px-3 py-6 h-auto bg-sidebar-accent/50 hover:bg-sidebar-accent transition-all duration-200 border border-dashed border-primary/30",
            className
          )}
          onClick={() => setShowAddModal(true)}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
              <AlertCircle className="h-4 w-4 text-primary" />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight min-w-0">
              <span className="truncate font-semibold text-sidebar-foreground">No Portfolios</span>
              <span className="text-xs text-muted-foreground">Click to create your first portfolio</span>
            </div>
          </div>
          <Plus className="h-4 w-4 text-muted-foreground" />
        </Button>
        
        <CreatePortfolioModal
          open={showCreateModal || showAddModal}
          onClose={() => {
            closeCreateModal()
            setShowAddModal(false)
          }}
          onSuccess={showCreateModal ? handleCreateSuccess : handleAddSuccess}
        />
      </>
    )
  }


  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-between px-4 py-6 h-auto bg-accent/50 hover:bg-accent/30 transition-all duration-200 border border-border/30 rounded-xl",
            className
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
              <Wallet className="h-5 w-5 text-primary" />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight min-w-0">
              <span className="truncate font-semibold text-foreground">
                {selectedPortfolio.name}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  ${parseFloat(selectedPortfolio.currentBalance).toLocaleString()}
                </span>
                <div className={cn(
                  "flex items-center text-xs",
                  parseFloat(selectedPortfolio.totalPnl) >= 0 ? "text-chart-1" : "text-chart-2"
                )}>
                  {parseFloat(selectedPortfolio.totalPnl) >= 0 ? (
                    <TrendingUp className="h-3 w-3 mr-1" />
                  ) : (
                    <TrendingDown className="h-3 w-3 mr-1" />
                  )}
                  {parseFloat(selectedPortfolio.totalPnl) >= 0 ? "+" : ""}{parseFloat(selectedPortfolio.totalPnl).toFixed(2)}
                </div>
              </div>
            </div>
          </div>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent
        className="w-80 p-2 bg-card border border-border/50 shadow-xl rounded-xl"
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
            className="p-3 cursor-pointer focus:bg-accent/50 hover:bg-accent/30 transition-colors duration-150 rounded-lg mx-1"
            onClick={() => setSelectedPortfolio(portfolio)}
          >
            <div className="flex items-center gap-3 w-full">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
                <Wallet className="h-5 w-5 text-primary" />
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-sm truncate text-foreground">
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
                    Balance: ${parseFloat(portfolio.currentBalance).toLocaleString()}
                  </span>
                  <div className={cn(
                    "flex items-center font-medium",
                    parseFloat(portfolio.totalPnl) >= 0 ? "text-chart-1" : "text-chart-2"
                  )}>
                    {parseFloat(portfolio.totalPnl) >= 0 ? (
                      <TrendingUp className="h-3 w-3 mr-1" />
                    ) : (
                      <TrendingDown className="h-3 w-3 mr-1" />
                    )}
                    {parseFloat(portfolio.totalPnl) >= 0 ? "+" : ""}${parseFloat(portfolio.totalPnl).toFixed(2)}
                    <span className="ml-1">
                      P&L
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </DropdownMenuItem>
        ))}
        
        <div className="border-t border-border/50 pt-2 mt-2">
          <DropdownMenuItem 
            className="p-3 cursor-pointer focus:bg-accent/50 hover:bg-accent/30 transition-colors duration-150 rounded-lg mx-1"
            onClick={() => setShowAddModal(true)}
          >
            <div className="flex items-center gap-3 w-full text-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted/50 border border-border/50">
                <Plus className="h-5 w-5 text-muted-foreground" />
              </div>
              <span className="font-medium text-foreground">Add New Portfolio</span>
            </div>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>

      {/* Add Portfolio Modal */}
      <CreatePortfolioModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={handleAddSuccess}
      />
    </DropdownMenu>
  )
}