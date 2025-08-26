"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Activity, 
  Target, 
  BarChart3, 
  Plus, 
  Eye,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Award,
  Calendar,
  Clock,
  Sparkles,
  Filter,
  RefreshCw,
  MoreHorizontal,
  ChevronRight,
  Wallet,
  Shield,
  Brain,
  LineChart,
  PieChart,
  Users,
  Globe
} from "lucide-react"
import { AddTradeModal } from "@/components/add-trade-modal"
import { cn } from "@/lib/utils"
import { usePortfolio } from "@/contexts/portfolio-context"

export default function DashboardPage() {
  const [isAddTradeModalOpen, setIsAddTradeModalOpen] = useState(false)
  const { selectedPortfolio } = usePortfolio()
  const [timeRange, setTimeRange] = useState("30d")
  
  // Mock data - in real app, this would come from your database
  const dashboardData = {
    totalPnL: 4231.89,
    pnlChange: 20.1,
    winRate: 68.5,
    winRateChange: 2.3,
    totalTrades: 142,
    tradesChange: 12,
    avgRisk: 1.8,
    riskChange: -0.2,
    equity: selectedPortfolio.equity,
    dailyPnL: 156.78,
    weeklyPnL: 432.50,
    monthlyPnL: 2450.30,
    bestStreak: 8,
    currentStreak: 3,
    profitFactor: 1.85,
    sharpeRatio: 1.42
  }
  return (
    <div className="space-y-8 p-1">
      {/* Enhanced Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-chart-1/20 rounded-2xl blur-lg animate-pulse"></div>
              <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-chart-1 shadow-lg">
                <BarChart3 className="h-7 w-7 text-white" />
              </div>
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-chart-1 bg-clip-text text-transparent">
                Trading Dashboard
              </h1>
              <p className="text-lg text-muted-foreground">
                Welcome back! Here&apos;s your {selectedPortfolio.name} performance overview
              </p>
            </div>
          </div>
          
          {/* Real-time Status Bar */}
          <div className="flex items-center gap-4 mt-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-chart-1/10 border border-chart-1/20">
              <div className="w-2 h-2 rounded-full bg-chart-1 animate-pulse"></div>
              <span className="text-sm font-medium text-chart-1">Markets Open</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Last updated: just now</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Globe className="h-4 w-4" />
              <span>NY Session</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" className="rounded-xl">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" size="sm" className="rounded-xl">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Button>
          <Button 
            onClick={() => setIsAddTradeModalOpen(true)}
            className="bg-gradient-to-r from-primary to-chart-1 hover:from-primary/90 hover:to-chart-1/90 shadow-lg shadow-primary/25 rounded-xl px-6"
          >
            <Plus className="mr-2 h-4 w-4" />
            New Trade
          </Button>
        </div>
      </div>

      {/* Enhanced Key Metrics with Gradients and Animations */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Total P&L Card */}
        <Card className="relative overflow-hidden border-2 border-gradient bg-gradient-to-br from-card to-card/50 hover:shadow-xl hover:shadow-primary/10 transition-all duration-300 group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-chart-1/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <CardHeader className="relative flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total P&L</CardTitle>
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-chart-1/10 to-green-500/10 flex items-center justify-center border border-chart-1/20">
              <DollarSign className="h-5 w-5 text-chart-1" />
            </div>
          </CardHeader>
          <CardContent className="relative">
            <div className="flex items-baseline gap-2">
              <div className="text-3xl font-bold text-chart-1">+${dashboardData.totalPnL.toLocaleString()}</div>
              <div className="flex items-center gap-1 text-sm">
                <ArrowUpRight className="h-4 w-4 text-chart-1" />
                <span className="font-medium text-chart-1">+{dashboardData.pnlChange}%</span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              from last month
            </p>
            <div className="mt-3">
              <Progress value={75} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {/* Win Rate Card */}
        <Card className="relative overflow-hidden border-2 border-gradient bg-gradient-to-br from-card to-card/50 hover:shadow-xl hover:shadow-primary/10 transition-all duration-300 group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-chart-1/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <CardHeader className="relative flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Win Rate</CardTitle>
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/10 to-blue-500/10 flex items-center justify-center border border-primary/20">
              <Target className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="relative">
            <div className="flex items-baseline gap-2">
              <div className="text-3xl font-bold text-primary">{dashboardData.winRate}%</div>
              <div className="flex items-center gap-1 text-sm">
                <ArrowUpRight className="h-4 w-4 text-chart-1" />
                <span className="font-medium text-chart-1">+{dashboardData.winRateChange}%</span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              from last month
            </p>
            <div className="mt-3">
              <Progress value={dashboardData.winRate} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {/* Total Trades Card */}
        <Card className="relative overflow-hidden border-2 border-gradient bg-gradient-to-br from-card to-card/50 hover:shadow-xl hover:shadow-primary/10 transition-all duration-300 group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-chart-1/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <CardHeader className="relative flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Trades</CardTitle>
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 flex items-center justify-center border border-blue-500/20">
              <Activity className="h-5 w-5 text-blue-500" />
            </div>
          </CardHeader>
          <CardContent className="relative">
            <div className="flex items-baseline gap-2">
              <div className="text-3xl font-bold text-foreground">{dashboardData.totalTrades}</div>
              <div className="flex items-center gap-1 text-sm">
                <ArrowUpRight className="h-4 w-4 text-chart-1" />
                <span className="font-medium text-chart-1">+{dashboardData.tradesChange}</span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              from last week
            </p>
            <div className="mt-3 flex gap-1">
              {[...Array(5)].map((_, i) => (
                <div key={i} className={cn(
                  "h-2 flex-1 rounded-full",
                  i < 3 ? "bg-chart-1" : "bg-muted"
                )}></div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Average Risk Card */}
        <Card className="relative overflow-hidden border-2 border-gradient bg-gradient-to-br from-card to-card/50 hover:shadow-xl hover:shadow-primary/10 transition-all duration-300 group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-chart-1/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <CardHeader className="relative flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Average Risk</CardTitle>
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-orange-500/10 to-red-500/10 flex items-center justify-center border border-orange-500/20">
              <Shield className="h-5 w-5 text-orange-500" />
            </div>
          </CardHeader>
          <CardContent className="relative">
            <div className="flex items-baseline gap-2">
              <div className="text-3xl font-bold text-foreground">{dashboardData.avgRisk}%</div>
              <div className="flex items-center gap-1 text-sm">
                <ArrowDownRight className="h-4 w-4 text-chart-1" />
                <span className="font-medium text-chart-1">{dashboardData.riskChange}%</span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              from last month
            </p>
            <div className="mt-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground">Risk Level:</span>
                <Badge variant="outline" className="text-chart-1 border-chart-1/30 bg-chart-1/5">
                  Conservative
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Overview Section */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Enhanced Daily Performance */}
        <Card className="lg:col-span-2 bg-gradient-to-br from-card to-muted/30 border-2 border-border/50 shadow-lg">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/10 to-chart-1/10 flex items-center justify-center border border-primary/20">
                  <LineChart className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">Performance Snapshot</CardTitle>
                  <CardDescription>Real-time trading metrics and insights</CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="rounded-lg">
                  1D
                </Button>
                <Button variant="outline" size="sm" className="rounded-lg">
                  7D
                </Button>
                <Button variant="default" size="sm" className="rounded-lg bg-primary">
                  30D
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Performance Grid */}
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-xl bg-background/50 border border-border/30">
                <div className="text-2xl font-bold text-chart-1">+${dashboardData.dailyPnL}</div>
                <p className="text-sm text-muted-foreground">Today&apos;s P&L</p>
                <div className="flex items-center justify-center gap-1 mt-1">
                  <ArrowUpRight className="h-3 w-3 text-chart-1" />
                  <span className="text-xs text-chart-1">+12.5%</span>
                </div>
              </div>
              <div className="text-center p-4 rounded-xl bg-background/50 border border-border/30">
                <div className="text-2xl font-bold text-primary">+${dashboardData.weeklyPnL}</div>
                <p className="text-sm text-muted-foreground">Weekly P&L</p>
                <div className="flex items-center justify-center gap-1 mt-1">
                  <ArrowUpRight className="h-3 w-3 text-chart-1" />
                  <span className="text-xs text-chart-1">+8.3%</span>
                </div>
              </div>
              <div className="text-center p-4 rounded-xl bg-background/50 border border-border/30">
                <div className="text-2xl font-bold text-chart-1">+${dashboardData.monthlyPnL}</div>
                <p className="text-sm text-muted-foreground">Monthly P&L</p>
                <div className="flex items-center justify-center gap-1 mt-1">
                  <ArrowUpRight className="h-3 w-3 text-chart-1" />
                  <span className="text-xs text-chart-1">+15.7%</span>
                </div>
              </div>
            </div>
            
            {/* Advanced Metrics */}
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-semibold text-sm text-muted-foreground">TRADING METRICS</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Profit Factor</span>
                    <span className="font-semibold text-chart-1">{dashboardData.profitFactor}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Sharpe Ratio</span>
                    <span className="font-semibold text-primary">{dashboardData.sharpeRatio}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Best Streak</span>
                    <div className="flex items-center gap-1">
                      <Award className="h-3 w-3 text-yellow-500" />
                      <span className="font-semibold">{dashboardData.bestStreak} wins</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Current Streak</span>
                    <div className="flex items-center gap-1">
                      <Zap className="h-3 w-3 text-primary" />
                      <span className="font-semibold">{dashboardData.currentStreak} wins</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <h4 className="font-semibold text-sm text-muted-foreground">PORTFOLIO HEALTH</h4>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Account Growth</span>
                      <span className="font-medium">87%</span>
                    </div>
                    <Progress value={87} className="h-2" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Risk Management</span>
                      <span className="font-medium">92%</span>
                    </div>
                    <Progress value={92} className="h-2" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Strategy Execution</span>
                      <span className="font-medium">78%</span>
                    </div>
                    <Progress value={78} className="h-2" />
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Trading Insights */}
        <Card className="bg-gradient-to-br from-card to-muted/30 border-2 border-border/50 shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-purple-500/10 to-pink-500/10 flex items-center justify-center border border-purple-500/20">
                <Brain className="h-5 w-5 text-purple-500" />
              </div>
              <div>
                <CardTitle className="text-lg">AI Insights</CardTitle>
                <CardDescription>Smart trading recommendations</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Insights List */}
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-chart-1/5 border border-chart-1/20">
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-chart-1 mt-2"></div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-chart-1">Strong Performance</p>
                    <p className="text-xs text-muted-foreground">
                      Your win rate increased by 12% this week. Keep following your current strategy.
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="p-3 rounded-xl bg-primary/5 border border-primary/20">
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-primary mt-2"></div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-primary">Risk Optimization</p>
                    <p className="text-xs text-muted-foreground">
                      Consider reducing position size on EUR/USD trades during volatile sessions.
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="p-3 rounded-xl bg-orange-500/5 border border-orange-500/20">
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-orange-500 mt-2"></div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-orange-500">Market Opportunity</p>
                    <p className="text-xs text-muted-foreground">
                      High volatility expected in GBP pairs due to upcoming economic data.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Action Button */}
            <Button className="w-full mt-4 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 rounded-xl">
              <Sparkles className="h-4 w-4 mr-2" />
              View All Insights
            </Button>
          </CardContent>
        </Card>
      </div>
      {/* Enhanced Recent Trades & Market Overview */}
      <div className="grid gap-6 lg:grid-cols-4">
        {/* Recent Trades with Better Design */}
        <Card className="lg:col-span-3 bg-gradient-to-br from-card to-muted/30 border-2 border-border/50 shadow-lg">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500/10 to-cyan-500/10 flex items-center justify-center border border-blue-500/20">
                  <Activity className="h-5 w-5 text-blue-500" />
                </div>
                <div>
                  <CardTitle className="text-lg">Recent Trades</CardTitle>
                  <CardDescription>Your latest trading activity across all instruments</CardDescription>
                </div>
              </div>
              <Button variant="outline" size="sm" className="rounded-xl">
                View All
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { 
                pair: "EUR/USD", 
                type: "Long", 
                pnl: "+$145.30", 
                pnlPercent: "+2.4%",
                status: "closed", 
                time: "2 hours ago",
                entry: "1.0845",
                exit: "1.0867",
                size: "1.5 lots"
              },
              { 
                pair: "GBP/JPY", 
                type: "Short", 
                pnl: "-$67.20", 
                pnlPercent: "-1.1%",
                status: "closed", 
                time: "4 hours ago",
                entry: "184.52",
                exit: "184.89",
                size: "0.8 lots"
              },
              { 
                pair: "BTC/USD", 
                type: "Long", 
                pnl: "+$89.75", 
                pnlPercent: "+0.8%",
                status: "open", 
                time: "6 hours ago",
                entry: "43,250",
                exit: "--",
                size: "0.25 BTC"
              },
              { 
                pair: "AAPL", 
                type: "Long", 
                pnl: "+$234.50", 
                pnlPercent: "+3.2%",
                status: "closed", 
                time: "1 day ago",
                entry: "$185.40",
                exit: "$188.75",
                size: "100 shares"
              },
              { 
                pair: "EUR/GBP", 
                type: "Short", 
                pnl: "-$45.80", 
                pnlPercent: "-0.6%",
                status: "closed", 
                time: "1 day ago",
                entry: "0.8632",
                exit: "0.8645",
                size: "2.0 lots"
              }
            ].map((trade, index) => (
              <div key={index} className="group p-4 rounded-xl border border-border/50 bg-background/50 hover:bg-background/80 hover:border-primary/20 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-lg">{trade.pair}</span>
                        <Badge 
                          variant={trade.type === "Long" ? "default" : "secondary"}
                          className={cn(
                            "text-xs",
                            trade.type === "Long" 
                              ? "bg-chart-1/10 text-chart-1 border-chart-1/30" 
                              : "bg-chart-2/10 text-chart-2 border-chart-2/30"
                          )}
                        >
                          {trade.type}
                        </Badge>
                        <Badge 
                          variant={trade.status === "open" ? "outline" : "secondary"}
                          className={cn(
                            "text-xs",
                            trade.status === "open" 
                              ? "bg-primary/10 text-primary border-primary/30" 
                              : "bg-muted"
                          )}
                        >
                          {trade.status.toUpperCase()}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                        <span>Entry: {trade.entry}</span>
                        <span>Exit: {trade.exit}</span>
                        <span>Size: {trade.size}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className={cn(
                        "text-lg font-bold",
                        trade.pnl.startsWith("+") ? "text-chart-1" : "text-chart-2"
                      )}>
                        {trade.pnl}
                      </div>
                      <div className={cn(
                        "text-sm",
                        trade.pnl.startsWith("+") ? "text-chart-1" : "text-chart-2"
                      )}>
                        {trade.pnlPercent}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">{trade.time}</span>
                      <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Market Summary */}
        <Card className="bg-gradient-to-br from-card to-muted/30 border-2 border-border/50 shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-green-500/10 to-emerald-500/10 flex items-center justify-center border border-green-500/20">
                <PieChart className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <CardTitle className="text-lg">Market Summary</CardTitle>
                <CardDescription>Today&apos;s market overview</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Market Stats */}
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/30">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-chart-1"></div>
                  <span className="text-sm font-medium">Major Pairs</span>
                </div>
                <div className="text-sm font-bold text-chart-1">+0.8%</div>
              </div>
              
              <div className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/30">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                  <span className="text-sm font-medium">Crypto</span>
                </div>
                <div className="text-sm font-bold text-chart-1">+2.4%</div>
              </div>
              
              <div className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/30">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                  <span className="text-sm font-medium">Stocks</span>
                </div>
                <div className="text-sm font-bold text-chart-2">-0.3%</div>
              </div>
              
              <div className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border/30">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  <span className="text-sm font-medium">Commodities</span>
                </div>
                <div className="text-sm font-bold text-chart-1">+1.2%</div>
              </div>
            </div>
            
            {/* Volatility Indicator */}
            <div className="pt-4 border-t border-border/50">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Market Volatility</span>
                <Badge variant="outline" className="text-yellow-600 border-yellow-600/30 bg-yellow-600/5">
                  Medium
                </Badge>
              </div>
              <Progress value={65} className="h-2" />
              <p className="text-xs text-muted-foreground mt-2">
                Moderate volatility expected due to upcoming economic data releases
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
      {/* Enhanced Quick Actions */}
      <Card className="bg-gradient-to-br from-card to-muted/30 border-2 border-border/50 shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/10 to-chart-1/10 flex items-center justify-center border border-primary/20">
              <Zap className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
              <CardDescription>Fast access to essential trading tools</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Button 
              variant="outline" 
              className="h-16 flex-col gap-2 rounded-xl border-2 hover:border-primary/50 hover:bg-primary/5 transition-all duration-200 group"
              onClick={() => setIsAddTradeModalOpen(true)}
            >
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary/10 to-chart-1/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <Plus className="h-4 w-4 text-primary" />
              </div>
              <span className="text-sm font-medium">Add Trade</span>
            </Button>
            
            <Button variant="outline" className="h-16 flex-col gap-2 rounded-xl border-2 hover:border-blue-500/50 hover:bg-blue-500/5 transition-all duration-200 group">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500/10 to-cyan-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <BarChart3 className="h-4 w-4 text-blue-500" />
              </div>
              <span className="text-sm font-medium">Analytics</span>
            </Button>
            
            <Button variant="outline" className="h-16 flex-col gap-2 rounded-xl border-2 hover:border-green-500/50 hover:bg-green-500/5 transition-all duration-200 group">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-green-500/10 to-emerald-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <Target className="h-4 w-4 text-green-500" />
              </div>
              <span className="text-sm font-medium">Set Goals</span>
            </Button>
            
            <Button variant="outline" className="h-16 flex-col gap-2 rounded-xl border-2 hover:border-purple-500/50 hover:bg-purple-500/5 transition-all duration-200 group">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-purple-500/10 to-pink-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <Activity className="h-4 w-4 text-purple-500" />
              </div>
              <span className="text-sm font-medium">Reports</span>
            </Button>
          </div>
          
          {/* Additional Quick Stats */}
          <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-border/50">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">${selectedPortfolio.equity.toLocaleString()}</div>
              <p className="text-sm text-muted-foreground">Account Equity</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-chart-1">8</div>
              <p className="text-sm text-muted-foreground">Open Positions</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-500">3</div>
              <p className="text-sm text-muted-foreground">Pending Orders</p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Add Trade Modal */}
      <AddTradeModal 
        isOpen={isAddTradeModalOpen} 
        onOpenChange={setIsAddTradeModalOpen} 
      />
    </div>
  )
}