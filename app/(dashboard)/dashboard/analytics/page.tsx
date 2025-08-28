import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, DollarSign, Target, BarChart3, PieChart, Calendar, Download } from "lucide-react"

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Trading Analytics</h1>
          <p className="text-muted-foreground">
            Deep insights into your forex trading performance
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="rounded-lg">
            <Calendar className="mr-2 h-4 w-4" />
            Date Range
          </Button>
          <Button variant="outline" className="rounded-lg">
            <Download className="mr-2 h-4 w-4" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Performance Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card border border-border rounded-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Profit</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-green-600">+$12,450.89</div>
            <p className="text-xs text-muted-foreground">
              +15.8% from last month
            </p>
            <div className="mt-2">
              <Badge variant="outline" className="text-green-600 border-green-600/20">
                <TrendingUp className="w-3 h-3 mr-1" />
                Profitable
              </Badge>
            </div>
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
              97 wins out of 142 trades
            </p>
            <div className="mt-2">
              <Badge variant="outline" className="text-chart-1">
                Above Target
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Profit Factor</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">2.45</div>
            <p className="text-xs text-muted-foreground">
              Gross profit / Gross loss
            </p>
            <div className="mt-2">
              <Badge variant="outline" className="text-chart-1">
                Excellent
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sharpe Ratio</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1.82</div>
            <p className="text-xs text-muted-foreground">
              Risk-adjusted returns
            </p>
            <div className="mt-2">
              <Badge variant="outline" className="text-chart-1">
                Good
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Performance Breakdown</CardTitle>
            <CardDescription>Detailed trading statistics</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-sm font-medium">Total Trades</div>
                <div className="text-2xl font-bold">142</div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium">Average Trade</div>
                <div className="text-2xl font-bold text-chart-1">+$87.68</div>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-sm font-medium">Winning Trades</div>
                <div className="text-xl font-semibold text-chart-1">97 (68.5%)</div>
                <div className="text-sm text-muted-foreground">Avg: +$189.45</div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium">Losing Trades</div>
                <div className="text-xl font-semibold text-chart-2">45 (31.5%)</div>
                <div className="text-sm text-muted-foreground">Avg: -$78.90</div>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-sm font-medium">Largest Win</div>
                <div className="text-xl font-semibold text-chart-1">+$1,245.67</div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium">Largest Loss</div>
                <div className="text-xl font-semibold text-chart-2">-$234.56</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Currency Pair Performance</CardTitle>
            <CardDescription>Best performing forex pairs</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { pair: "EUR/USD", trades: 28, winRate: 75, pnl: 2450.30, percentage: 19.7 },
              { pair: "GBP/JPY", trades: 22, winRate: 68, pnl: 1890.45, percentage: 15.2 },
              { pair: "USD/CHF", trades: 18, winRate: 72, pnl: 1650.80, percentage: 13.3 },
              { pair: "AUD/USD", trades: 15, winRate: 60, pnl: 1234.20, percentage: 9.9 },
              { pair: "EUR/GBP", trades: 12, winRate: 58, pnl: 980.75, percentage: 7.9 }
            ].map((pair, index) => (
              <div key={pair.pair} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="font-semibold">{pair.pair}</div>
                  <Badge variant="outline">{pair.trades} trades</Badge>
                </div>
                <div className="flex items-center space-x-3 text-right">
                  <div className="text-sm">
                    <div className="font-medium">{pair.winRate}% WR</div>
                    <div className="text-muted-foreground">{pair.percentage}%</div>
                  </div>
                  <div className={`font-semibold ${pair.pnl >= 0 ? "text-chart-1" : "text-chart-2"}`}>
                    +${pair.pnl.toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Risk Analysis */}
      <Card>
        <CardHeader>
          <CardTitle>Risk Analysis</CardTitle>
          <CardDescription>Risk management and drawdown statistics</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="space-y-3">
              <div className="text-sm font-medium">Risk Metrics</div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Max Drawdown</span>
                  <span className="font-semibold text-chart-2">-8.5%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Average Risk</span>
                  <span className="font-semibold">1.8%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Risk of Ruin</span>
                  <span className="font-semibold text-chart-1">0.02%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Recovery Factor</span>
                  <span className="font-semibold">3.42</span>
                </div>
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="text-sm font-medium">Position Sizing</div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Average Position</span>
                  <span className="font-semibold">1.5 lots</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Max Position</span>
                  <span className="font-semibold">3.0 lots</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Min Position</span>
                  <span className="font-semibold">0.5 lots</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Position Score</span>
                  <span className="font-semibold text-chart-1">Good</span>
                </div>
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="text-sm font-medium">Time Analysis</div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Avg Hold Time</span>
                  <span className="font-semibold">4.2 hours</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Best Session</span>
                  <span className="font-semibold">London</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Best Day</span>
                  <span className="font-semibold">Tuesday</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Trade Frequency</span>
                  <span className="font-semibold">2.8/day</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}