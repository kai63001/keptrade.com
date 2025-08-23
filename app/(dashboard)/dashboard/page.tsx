"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, DollarSign, Activity, Target, BarChart3, Plus, Eye } from "lucide-react"
import { AddTradeModal } from "@/components/add-trade-modal"

export default function DashboardPage() {
  const [isAddTradeModalOpen, setIsAddTradeModalOpen] = useState(false)
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard Overview</h1>
          <p className="text-muted-foreground">
            Track your forex trading performance and portfolio growth
          </p>
        </div>
        <Button onClick={() => setIsAddTradeModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Trade
        </Button>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total P&L</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-1">+$4,231.89</div>
            <p className="text-xs text-muted-foreground">
              +20.1% from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">68.5%</div>
            <p className="text-xs text-muted-foreground">
              +2.3% from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Trades</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">142</div>
            <p className="text-xs text-muted-foreground">
              +12 from last week
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Risk</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1.8%</div>
            <p className="text-xs text-muted-foreground">
              -0.2% from last month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Recent Trades</CardTitle>
            <CardDescription>
              Your latest forex trading activity
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { pair: "EUR/USD", type: "Long", pnl: "+$145.30", status: "closed", time: "2 hours ago" },
              { pair: "GBP/JPY", type: "Short", pnl: "-$67.20", status: "closed", time: "4 hours ago" },
              { pair: "USD/CHF", type: "Long", pnl: "+$89.75", status: "open", time: "6 hours ago" },
              { pair: "AUD/USD", type: "Short", pnl: "+$234.50", status: "closed", time: "1 day ago" },
              { pair: "EUR/GBP", type: "Long", pnl: "-$45.80", status: "closed", time: "1 day ago" }
            ].map((trade, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="font-semibold">{trade.pair}</div>
                  <Badge variant={trade.type === "Long" ? "default" : "secondary"}>
                    {trade.type}
                  </Badge>
                  <Badge variant={trade.status === "open" ? "outline" : "secondary"}>
                    {trade.status}
                  </Badge>
                </div>
                <div className="flex items-center space-x-3">
                  <div className={`font-semibold ${trade.pnl.startsWith("+") ? "text-chart-1" : "text-chart-2"}`}>
                    {trade.pnl}
                  </div>
                  <div className="text-sm text-muted-foreground">{trade.time}</div>
                  <Button variant="ghost" size="sm">
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Monthly Performance</CardTitle>
            <CardDescription>
              Your trading performance this month
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-4 w-4 text-chart-1" />
                  <span className="text-sm">Winning Trades</span>
                </div>
                <div className="text-sm font-semibold text-chart-1">38</div>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <TrendingDown className="h-4 w-4 text-chart-2" />
                  <span className="text-sm">Losing Trades</span>
                </div>
                <div className="text-sm font-semibold text-chart-2">17</div>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Largest Win</span>
                </div>
                <div className="text-sm font-semibold text-chart-1">+$456.78</div>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Largest Loss</span>
                </div>
                <div className="text-sm font-semibold text-chart-2">-$123.45</div>
              </div>
              
              <div className="flex items-center justify-between pt-2 border-t">
                <div className="flex items-center space-x-2">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">Net Profit</span>
                </div>
                <div className="text-lg font-bold text-chart-1">+$2,450.30</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Frequently used trading journal features
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-4">
            <Button variant="outline" className="justify-start" onClick={() => setIsAddTradeModalOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Trade
            </Button>
            <Button variant="outline" className="justify-start">
              <BarChart3 className="mr-2 h-4 w-4" />
              View Analytics
            </Button>
            <Button variant="outline" className="justify-start">
              <Target className="mr-2 h-4 w-4" />
              Set Goals
            </Button>
            <Button variant="outline" className="justify-start">
              <Activity className="mr-2 h-4 w-4" />
              Performance Report
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Add Trade Modal */}
      <AddTradeModal 
        open={isAddTradeModalOpen} 
        onOpenChange={setIsAddTradeModalOpen} 
      />
    </div>
  )
}