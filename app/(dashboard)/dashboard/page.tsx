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
  LineChart
} from "lucide-react";
import { AddTradeModal } from '@/components/add-trade-modal';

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
  const [isAddTradeOpen, setIsAddTradeOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Trading Dashboard</h1>
            <p className="text-muted-foreground">Welcome back! Here&apos;s your Main Trading Account performance overview</p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" className="h-9">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button variant="outline" size="sm" className="h-9">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button 
              onClick={() => setIsAddTradeOpen(true)}
              className="h-9 bg-primary hover:bg-primary/90"
            >
              Add Trade
            </Button>
          </div>
        </div>

        {/* Account Status Bar */}
        <div className="flex items-center gap-4 p-4 bg-card rounded-lg border">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-sm font-medium">Live Account</span>
          </div>
          <div className="text-sm text-muted-foreground">Account: MT4-7403486</div>
          <div className="text-sm text-muted-foreground">Server: FTMO-Server</div>
          <div className="ml-auto text-sm font-medium">Last Update: Just now</div>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <Card className="border-0 bg-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Account Balance</p>
                <p className="text-2xl font-bold">${dashboardData.accountBalance.toLocaleString()}</p>
              </div>
              <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 bg-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Current Equity</p>
                <p className="text-2xl font-bold">${dashboardData.currentEquity.toLocaleString()}</p>
                <div className="flex items-center gap-1 mt-1">
                  <TrendingUp className="h-3 w-3 text-green-500" />
                  <span className="text-xs text-green-500">+4.23%</span>
                </div>
              </div>
              <div className="h-12 w-12 bg-green-500/10 rounded-lg flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-green-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 bg-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Daily P&L</p>
                <p className="text-2xl font-bold text-green-500">+${dashboardData.dailyPnL.toLocaleString()}</p>
                <div className="flex items-center gap-1 mt-1">
                  <span className="text-xs text-green-500">+{dashboardData.dailyPnLPercent}%</span>
                </div>
              </div>
              <div className="h-12 w-12 bg-green-500/10 rounded-lg flex items-center justify-center">
                <BarChart3 className="h-6 w-6 text-green-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 bg-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Win Rate</p>
                <p className="text-2xl font-bold">{dashboardData.winRate}%</p>
                <div className="w-full bg-muted rounded-full h-1.5 mt-2">
                  <div 
                    className="bg-primary h-1.5 rounded-full transition-all duration-300" 
                    style={{width: `${dashboardData.winRate}%`}}
                  ></div>
                </div>
              </div>
              <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center">
                <Target className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Performance Chart */}
        <Card className="lg:col-span-2 border-0 bg-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl">Account Performance</CardTitle>
                <CardDescription>Your trading performance over time</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm">1D</Button>
                <Button variant="outline" size="sm">1W</Button>
                <Button variant="default" size="sm">1M</Button>
                <Button variant="outline" size="sm">3M</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-80 bg-muted/20 rounded-lg flex items-center justify-center">
              <div className="text-center">
                <LineChart className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Chart visualization would be here</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Trading Statistics */}
        <Card className="border-0 bg-card">
          <CardHeader>
            <CardTitle className="text-xl">Trading Stats</CardTitle>
            <CardDescription>Key performance metrics</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Trades</span>
                <span className="font-semibold">{dashboardData.totalTrades}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Profit Factor</span>
                <span className="font-semibold text-green-500">{dashboardData.profitFactor}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Max Drawdown</span>
                <span className="font-semibold text-red-500">{dashboardData.maxDrawdown}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Current Drawdown</span>
                <span className="font-semibold">{dashboardData.currentDrawdown}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Risk/Reward</span>
                <span className="font-semibold text-primary">{dashboardData.riskReward}</span>
              </div>
            </div>

            <div className="pt-4 border-t">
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
      <Card className="mt-6 border-0 bg-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl">Recent Trades</CardTitle>
              <CardDescription>Your latest trading activity</CardDescription>
            </div>
            <Button variant="outline" size="sm">
              View All
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentTrades.map((trade, index) => (
              <div key={index} className="flex items-center justify-between p-4 bg-muted/20 rounded-lg">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <Activity className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold">{trade.pair}</p>
                    <p className="text-sm text-muted-foreground">{trade.type} • {trade.time}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-semibold ${
                    trade.pnl.startsWith('+') ? 'text-green-500' : 'text-red-500'
                  }`}>
                    {trade.pnl}
                  </p>
                  <Badge 
                    variant={trade.status === 'open' ? 'default' : 'secondary'}
                    className="text-xs"
                  >
                    {trade.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <AddTradeModal 
         open={isAddTradeOpen} 
         onClose={() => setIsAddTradeOpen(false)} 
         onSuccess={() => {
           setIsAddTradeOpen(false);
           // Add any success handling here
         }} 
       />
    </div>
  );
}