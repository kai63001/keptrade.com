"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

import { Wallet, TrendingUp, TrendingDown, DollarSign, PieChart, Plus, Settings, Eye, AlertCircle, RefreshCw } from "lucide-react"
import { usePortfolio } from "@/contexts/portfolio-context"

// Mock positions data - this would come from API in real implementation
const mockPositions = [
  {
    symbol: "EUR/USD",
    type: "Buy",
    volume: 1.5,
    openPrice: 1.0850,
    currentPrice: 1.0892,
    swap: -2.50,
    profit: 630.00,
    profitPips: 42
  },
  {
    symbol: "GBP/JPY",
    type: "Sell", 
    volume: 1.0,
    openPrice: 194.50,
    currentPrice: 193.80,
    swap: 5.20,
    profit: 700.00,
    profitPips: 70
  },
  {
    symbol: "USD/CHF",
    type: "Buy",
    volume: 2.0,
    openPrice: 0.8920,
    currentPrice: 0.8935,
    swap: 1.80,
    profit: 300.00,
    profitPips: 15
  }
]



export default function PortfolioPage() {
  const { portfolios, isLoading, error, refreshPortfolios } = usePortfolio()

  // Calculate totals from real portfolio data
  const totalEquity = portfolios.reduce((sum, p) => sum + p.equity, 0)
  const totalProfit = portfolios.reduce((sum, p) => sum + p.profit, 0)
  const totalBalance = portfolios.reduce((sum, p) => sum + p.balance, 0)
  const totalFreeMargin = portfolios.reduce((sum, p) => sum + p.freeMargin, 0)
  const overallProfitPercent = totalBalance > 0 ? (totalProfit / totalBalance) * 100 : 0

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-96 mt-2" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-32" />
                <Skeleton className="h-3 w-24 mt-2" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Portfolio Management</h1>
            <p className="text-muted-foreground">
              Monitor your trading accounts and portfolio performance
            </p>
          </div>
          <Button onClick={refreshPortfolios} variant="outline" className="rounded-lg">
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </div>
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-4 w-4" />
              <span>Error loading portfolios: {error}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Portfolio Management</h1>
          <p className="text-muted-foreground">
            Monitor your trading accounts and portfolio performance
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            className="rounded-lg"
            onClick={refreshPortfolios}
            disabled={isLoading}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="outline" className="rounded-lg">
            <Settings className="mr-2 h-4 w-4" />
            Settings
          </Button>
          <Button className="rounded-lg">
            <Plus className="mr-2 h-4 w-4" />
            Add Account
          </Button>
        </div>
      </div>

      {/* Portfolio Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card border border-border rounded-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Equity</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">${totalEquity.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Across {portfolios.length} account{portfolios.length !== 1 ? 's' : ''}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Profit</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {totalProfit >= 0 ? '+' : ''}${totalProfit.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              {overallProfitPercent >= 0 ? '+' : ''}{overallProfitPercent.toFixed(1)}% overall return
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Positions</CardTitle>
            <PieChart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mockPositions.length}</div>
            <p className="text-xs text-muted-foreground">
              Total floating P&L: +${mockPositions.reduce((sum, p) => sum + p.profit, 0).toLocaleString()}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Free Margin</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalFreeMargin.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Available for trading
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Portfolio Accounts */}
      <Card className="bg-card border border-border rounded-lg">
        <CardHeader>
          <CardTitle>Trading Accounts</CardTitle>
          <CardDescription>
            Your connected trading accounts and their performance
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {portfolios.length === 0 ? (
            <div className="text-center py-8">
              <Wallet className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-muted-foreground mb-2">No Portfolios Found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Connect your first trading account to get started
              </p>
              <Button className="rounded-lg">
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Account
              </Button>
            </div>
          ) : (
            portfolios.map((portfolio) => (
            <Card key={portfolio.id} className="bg-card border border-border rounded-lg">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div>
                      <CardTitle className="text-lg">{portfolio.name}</CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-1">
                        <span>{portfolio.broker}</span>
                        <Badge variant="outline" className="text-xs">
                          {portfolio.leverage}
                        </Badge>
                        <Badge variant={portfolio.status === "Demo" ? "secondary" : "default"} className="text-xs">
                          {portfolio.status}
                        </Badge>
                      </CardDescription>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`text-xl font-semibold ${portfolio.profit >= 0 ? "text-green-600" : "text-red-600"}`}>
                      {portfolio.profit >= 0 ? "+" : ""}${portfolio.profit.toFixed(2)}
                    </div>
                    <div className={`text-sm ${portfolio.profitPercent >= 0 ? "text-chart-1" : "text-chart-2"}`}>
                      {portfolio.profitPercent >= 0 ? "+" : ""}{portfolio.profitPercent}%
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                  <div>
                    <div className="text-muted-foreground">Balance</div>
                    <div className="font-semibold">${portfolio.balance.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Equity</div>
                    <div className="font-semibold">${portfolio.equity.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Margin</div>
                    <div className="font-semibold">${portfolio.margin.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Free Margin</div>
                    <div className="font-semibold">${portfolio.freeMargin.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Margin Level</div>
                    <div className="font-semibold">{portfolio.marginLevel.toFixed(2)}%</div>
                  </div>
                </div>
                <div className="flex justify-end mt-4 space-x-2">
                  <Button variant="outline" size="sm" className="rounded-lg">
                    <Eye className="mr-2 h-4 w-4" />
                    View Details
                  </Button>
                  <Button variant="outline" size="sm" className="rounded-lg">
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
          )}
        </CardContent>
      </Card>

      {/* Open Positions */}
      <Card className="bg-card border border-border rounded-lg">
        <CardHeader>
          <CardTitle>Open Positions</CardTitle>
          <CardDescription>
            Currently active trades across all accounts
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {mockPositions.map((position, index) => (
              <div key={index} className="flex items-center justify-between p-4 border border-border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="font-semibold min-w-[80px]">{position.symbol}</div>
                  <Badge variant={position.type === "Buy" ? "default" : "secondary"}>
                    {position.type}
                  </Badge>
                  <div className="text-sm text-muted-foreground">
                    Volume: {position.volume}
                  </div>
                </div>
                
                <div className="flex items-center space-x-6 text-sm">
                  <div>
                    <div className="text-muted-foreground">Open Price</div>
                    <div className="font-semibold">{position.openPrice}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Current Price</div>
                    <div className="font-semibold">{position.currentPrice}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Swap</div>
                    <div className={`font-semibold ${position.swap >= 0 ? "text-chart-1" : "text-chart-2"}`}>
                      ${position.swap.toFixed(2)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`font-semibold ${position.profit >= 0 ? "text-chart-1" : "text-chart-2"}`}>
                      {position.profit >= 0 ? "+" : ""}${position.profit.toFixed(2)}
                    </div>
                    <div className={`text-sm ${position.profitPips >= 0 ? "text-chart-1" : "text-chart-2"}`}>
                      {position.profitPips >= 0 ? "+" : ""}{position.profitPips} pips
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}