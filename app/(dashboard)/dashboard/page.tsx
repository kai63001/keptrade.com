"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  BarChart3, 
  Activity,
  Calendar,
  Target,
  Award,
  Settings,
  Download,
  RefreshCw,
  ChevronRight,
  LineChart,
  Sparkles,
  Zap
} from "lucide-react";
import { AddTradeModal } from '@/components/add-trade-modal';
import { BorderBeam } from "@/components/magicui/border-beam";
import { Particles } from "@/components/magicui/particles";
import { Meteors } from "@/components/magicui/meteors";

// Mock data for the dashboard
const dashboardData = {
  accountBalance: 100000,
  currentEquity: 104231.89,
  dailyPnL: 1245.30,
  dailyPnLPercent: 1.2,
  totalTrades: 142,
  winRate: 68.5,
  profitFactor: 1.85,
  maxDrawdown: -2.4,
  currentDrawdown: -0.8,
  riskReward: 1.65
};

const recentTrades = [
  { pair: "EUR/USD", type: "Long", pnl: "+$145.30", status: "closed", time: "2h ago" },
  { pair: "GBP/JPY", type: "Short", pnl: "-$67.20", status: "closed", time: "4h ago" },
  { pair: "USD/CAD", type: "Long", pnl: "+$89.75", status: "open", time: "6h ago" },
  { pair: "AUD/USD", type: "Short", pnl: "+$234.50", status: "closed", time: "1d ago" }
];

export default function DashboardPage() {
  const [isAddTradeModalOpen, setIsAddTradeModalOpen] = useState(false);

  return (
    <div className="relative min-h-screen">
      {/* Removed background effects for minimalist design */}
      
      <div className="space-y-6 relative z-10 p-6">
        {/* Header Section - Minimalist */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-semibold text-foreground tracking-tight">
              Trading Dashboard
            </h1>
            <p className="text-muted-foreground mt-1">
              Monitor your trading performance
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" className="rounded-lg">
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button variant="outline" className="rounded-lg">
              <Download className="h-4 w-4" />
            </Button>
            <Button 
              onClick={() => setIsAddTradeModalOpen(true)}
              className="rounded-lg bg-primary hover:bg-primary/90"
            >
              <Target className="h-4 w-4 mr-2" />
              Add Trade
            </Button>
          </div>
        </div>

        {/* Account Status Bar - Simplified */}
        <div className="bg-card border border-border rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 bg-green-500 rounded-full"></div>
              <span className="font-medium">Main Trading Account</span>
              <Badge variant="secondary" className="bg-green-500/10 text-green-600 border-green-500/20 rounded-lg">
                Live
              </Badge>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span>Last updated: 2 min ago</span>
              <Button variant="ghost" size="sm" className="rounded-lg">
                <Settings className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
        {/* Key Metrics Cards - Minimalist */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <Card className="bg-card border border-border rounded-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Account Balance</p>
                <p className="text-2xl font-semibold">${dashboardData.accountBalance.toLocaleString()}</p>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp className="h-3 w-3 text-green-500" />
                  <span className="text-xs text-green-600">+2.1%</span>
                </div>
              </div>
              <DollarSign className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border rounded-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Current Equity</p>
                <p className="text-2xl font-semibold">${dashboardData.currentEquity.toLocaleString()}</p>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp className="h-3 w-3 text-green-500" />
                  <span className="text-xs text-green-600">+5.2%</span>
                </div>
              </div>
              <TrendingUp className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border rounded-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Daily P&L</p>
                <p className="text-2xl font-semibold text-green-600">+${dashboardData.dailyPnL.toLocaleString()}</p>
                <div className="flex items-center gap-1 mt-2">
                  <TrendingUp className="h-3 w-3 text-green-500" />
                  <span className="text-xs text-green-600">+12.5%</span>
                </div>
              </div>
              <Activity className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border rounded-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Win Rate</p>
                <p className="text-2xl font-semibold">{dashboardData.winRate}%</p>
                <div className="mt-3">
                  <Progress value={dashboardData.winRate} className="h-1" />
                </div>
              </div>
              <Award className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

        {/* Main Content Grid */}
        <div className="grid gap-4 lg:grid-cols-3 mb-8">
          {/* Performance Chart */}
          <Card className="lg:col-span-2 bg-card border border-border rounded-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold">Performance Overview</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">Your trading performance over time</p>
                </div>
                <Badge variant="secondary" className="text-xs">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  +15.2%
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="equity" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="equity">Equity Curve</TabsTrigger>
                  <TabsTrigger value="pnl">P&L Chart</TabsTrigger>
                  <TabsTrigger value="drawdown">Drawdown</TabsTrigger>
                </TabsList>
                <TabsContent value="equity" className="mt-4">
                  <div className="h-[300px] w-full bg-muted/10 rounded-md flex items-center justify-center border border-border/50">
                    <div className="text-center">
                      <LineChart className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-muted-foreground text-sm">Equity curve chart</p>
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="pnl" className="mt-4">
                  <div className="h-[300px] w-full bg-muted/10 rounded-md flex items-center justify-center border border-border/50">
                    <div className="text-center">
                      <BarChart3 className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-muted-foreground text-sm">P&L chart</p>
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="drawdown" className="mt-4">
                  <div className="h-[300px] w-full bg-muted/10 rounded-md flex items-center justify-center border border-border/50">
                    <div className="text-center">
                      <TrendingDown className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-muted-foreground text-sm">Drawdown analysis</p>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Trading Statistics */}
          <Card className="bg-card border border-border rounded-lg">
            <CardHeader>
              <div className="flex items-center gap-3">
                <BarChart3 className="h-5 w-5 text-muted-foreground" />
                <div>
                  <CardTitle className="text-lg font-semibold">Trading Statistics</CardTitle>
                  <p className="text-sm text-muted-foreground">Key metrics for this month</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="bg-muted/20 border border-border/50 rounded-md p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Total Trades</span>
                    <span className="text-lg font-semibold">{dashboardData.totalTrades}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-primary" />
                    <span className="text-xs text-muted-foreground">+15 this week</span>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-muted/20 border border-border/50 rounded-md p-3">
                    <div className="text-center">
                      <div className="text-lg font-semibold text-green-600">89</div>
                      <div className="text-xs text-muted-foreground">Winning</div>
                    </div>
                  </div>
                  <div className="bg-muted/20 border border-border/50 rounded-md p-3">
                    <div className="text-center">
                      <div className="text-lg font-semibold text-red-600">38</div>
                      <div className="text-xs text-muted-foreground">Losing</div>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm">Profit Factor</span>
                    <span className="text-sm font-semibold text-green-500">{dashboardData.profitFactor}</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm">Max Drawdown</span>
                    <span className="text-sm font-semibold text-red-500">{dashboardData.maxDrawdown}%</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm">Current Drawdown</span>
                    <span className="text-sm font-semibold">{dashboardData.currentDrawdown}%</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm">Risk/Reward</span>
                    <span className="text-sm font-semibold text-primary">{dashboardData.riskReward}</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-muted/20 border border-border/50 rounded-md p-4">
                <h4 className="font-semibold mb-3">Risk Management</h4>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted-foreground">Daily Loss Limit</span>
                      <span>$2,000</span>
                    </div>
                    <Progress value={15} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted-foreground">Max Drawdown</span>
                      <span>$5,000</span>
                    </div>
                    <Progress value={32} className="h-2" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Trades */}
        <Card className="bg-card border border-border rounded-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Activity className="h-5 w-5 text-muted-foreground" />
                <div>
                  <CardTitle className="text-lg font-semibold">Recent Trades</CardTitle>
                  <p className="text-sm text-muted-foreground">Your latest trading activity</p>
                </div>
              </div>
              <Button variant="outline" size="sm">
                View All
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentTrades.map((trade, index) => (
                <div key={index} className="flex items-center justify-between p-3 rounded-md bg-muted/20 border border-border/50">
                  <div className="flex items-center gap-3">
                    <div className={`h-8 w-8 rounded-md flex items-center justify-center ${
                      trade.type === 'Long' 
                        ? 'bg-green-500/20' 
                        : 'bg-red-500/20'
                    }`}>
                      {trade.type === 'Long' ? (
                        <TrendingUp className="h-4 w-4 text-green-500" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{trade.pair}</p>
                        <Badge 
                          variant={trade.type === 'Long' ? 'default' : 'destructive'} 
                          className="text-xs"
                        >
                          {trade.type}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{trade.status} • {trade.time}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-medium ${
                      trade.pnl.startsWith('+') ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {trade.pnl}
                    </p>
                    <Badge 
                      variant="outline" 
                      className={`text-xs ${
                        trade.status === 'open' ? 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20' :
                        'bg-muted/10 text-muted-foreground border-muted/20'
                      }`}
                    >
                      {trade.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <AddTradeModal 
        open={isAddTradeModalOpen} 
        onClose={() => setIsAddTradeModalOpen(false)} 
        onSuccess={() => {
          setIsAddTradeModalOpen(false);
          // Add any success handling here
        }} 
      />
    </div>
  );
}