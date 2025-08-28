import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Filter, Download, TrendingUp, TrendingDown, Eye, Edit, Trash2 } from "lucide-react"
import { Separator } from "@/components/ui/separator"

const trades = [
  {
    id: "T001",
    pair: "EUR/USD",
    type: "Long",
    entry: 1.0850,
    exit: 1.0920,
    size: 1.5,
    pnl: 1050.00,
    status: "Closed",
    date: "2024-08-24",
    time: "09:30",
    risk: 2.1,
    reward: 4.5,
    notes: "Strong bullish momentum after ECB announcement"
  },
  {
    id: "T002", 
    pair: "GBP/JPY",
    type: "Short",
    entry: 194.50,
    exit: 192.80,
    size: 1.0,
    pnl: 1700.00,
    status: "Closed",
    date: "2024-08-23",
    time: "14:15",
    risk: 1.8,
    reward: 3.2,
    notes: "Resistance level rejection"
  },
  {
    id: "T003",
    pair: "USD/CHF", 
    type: "Long",
    entry: 0.8920,
    exit: null,
    size: 2.0,
    pnl: 340.00,
    status: "Open",
    date: "2024-08-24",
    time: "11:45",
    risk: 1.5,
    reward: null,
    notes: "Following USD strength trend"
  },
  {
    id: "T004",
    pair: "AUD/USD",
    type: "Short", 
    entry: 0.6780,
    exit: 0.6650,
    size: 1.8,
    pnl: 2340.00,
    status: "Closed",
    date: "2024-08-22",
    time: "08:20",
    risk: 2.5,
    reward: 5.2,
    notes: "Commodity currency weakness"
  },
  {
    id: "T005",
    pair: "EUR/GBP",
    type: "Long",
    entry: 0.8450,
    exit: 0.8420,
    size: 1.2,
    pnl: -360.00,
    status: "Closed",
    date: "2024-08-21",
    time: "16:30",
    risk: 1.9,
    reward: -1.8,
    notes: "Stop loss hit on Brexit concerns"
  }
]

export default function TradesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Trade Journal</h1>
          <p className="text-muted-foreground">
            Manage and analyze your forex trading history
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="rounded-lg">
            <Filter className="mr-2 h-4 w-4" />
            Filter
          </Button>
          <Button variant="outline" className="rounded-lg">
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
          <Button className="rounded-lg">
            <Plus className="mr-2 h-4 w-4" />
            New Trade
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-card border border-border rounded-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Trades</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{trades.length}</div>
            <p className="text-xs text-muted-foreground">
              +3 from last week
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-1">80%</div>
            <p className="text-xs text-muted-foreground">
              4/5 winning trades
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total P&L</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-1">+$4,770</div>
            <p className="text-xs text-muted-foreground">
              This weeks performance
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Risk</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1.96%</div>
            <p className="text-xs text-muted-foreground">
              Risk per trade
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Trades Table */}
      <Card className="bg-card border border-border rounded-lg">
        <CardHeader>
          <CardTitle>Recent Trades</CardTitle>
          <CardDescription>
            Your complete trading history with detailed analysis
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {trades.map((trade, index) => (
              <div key={trade.id} className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-accent/50">
                <div className="flex items-center space-x-4">
                  <div className="font-mono text-sm text-muted-foreground min-w-[60px]">
                    {trade.id}
                  </div>
                  
                  <div className="min-w-[80px]">
                    <div className="font-semibold">{trade.pair}</div>
                    <div className="text-sm text-muted-foreground">{trade.date}</div>
                  </div>
                  
                  <Badge variant={trade.type === "Long" ? "default" : "secondary"} className="min-w-[60px] justify-center">
                    {trade.type}
                  </Badge>
                  
                  <Badge variant={trade.status === "Open" ? "outline" : "secondary"} className="min-w-[70px] justify-center">
                    {trade.status}
                  </Badge>
                  
                  <div className="min-w-[100px]">
                    <div className="text-sm">Entry: {trade.entry}</div>
                    <div className="text-sm">Exit: {trade.exit || "Open"}</div>
                  </div>
                  
                  <div className="min-w-[80px]">
                    <div className="text-sm">Size: {trade.size}</div>
                    <div className="text-sm">Risk: {trade.risk}%</div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-4">
                  <div className={`text-right min-w-[100px] ${trade.pnl >= 0 ? "text-chart-1" : "text-chart-2"}`}>
                    <div className="font-semibold">
                      {trade.pnl >= 0 ? "+" : ""}${trade.pnl.toFixed(2)}
                    </div>
                    <div className="text-xs">
                      R: {trade.reward?.toFixed(1) || "N/A"}
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-1">
                    <Button variant="ghost" size="sm">
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          <Separator className="my-4" />
          
          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Showing {trades.length} of {trades.length} trades
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" disabled>
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled>
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}