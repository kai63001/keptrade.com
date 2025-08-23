"use client"

import * as React from "react"
import { useState } from "react"
import { 
  ImageIcon, 
  Plus, 
  X, 
  Upload,
  TrendingUp,
  Target,
  BarChart3,
  Sparkles,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Camera,
  FileImage,
  Zap,
  Shield,
  Brain
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { usePortfolio } from "@/contexts/portfolio-context"
import { cn } from "@/lib/utils"

interface AddTradeModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface TradeEntry {
  id: string
  price: string
  amount: string
  datetime: string
}

interface TradeTarget {
  id: string
  price: string
  amount: string
  datetime: string
  status: 'pending' | 'hit' | 'missed'
}

export function AddTradeModal({ open, onOpenChange }: AddTradeModalProps) {
  const { portfolios, selectedPortfolio } = usePortfolio()
  const [activeTab, setActiveTab] = useState("setup")
  const [confidenceLevel, setConfidenceLevel] = useState([75])
  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy")
  const [advancedMode, setAdvancedMode] = useState(false)
  const [riskRewardRatio, setRiskRewardRatio] = useState([2.5])
  
  // Form state
  const [formData, setFormData] = useState({
    symbol: "",
    portfolio: selectedPortfolio.id,
    fee: "",
    strategy: "",
    notes: "",
    images: [] as File[]
  })

  // Entries, Targets, Manual Closes
  const [entries, setEntries] = useState<TradeEntry[]>([
    { id: "1", price: "", amount: "", datetime: "" }
  ])
  const [targets, setTargets] = useState<TradeTarget[]>([
    { id: "1", price: "", amount: "Ex: 1.00", datetime: "", status: "pending" }
  ])
  const [manualCloses, setManualCloses] = useState<TradeTarget[]>([
    { id: "1", price: "", amount: "Ex: 1.00", datetime: "", status: "pending" }
  ])
  const [stopLoss, setStopLoss] = useState({
    price: "Ex: 1.00",
    datetime: "",
    status: "pending" as const
  })

  const addEntry = () => {
    const newEntry: TradeEntry = {
      id: Date.now().toString(),
      price: "",
      amount: "",
      datetime: ""
    }
    setEntries([...entries, newEntry])
  }

  const addTarget = () => {
    const newTarget: TradeTarget = {
      id: Date.now().toString(),
      price: "",
      amount: "Ex: 1.00",
      datetime: "",
      status: "pending"
    }
    setTargets([...targets, newTarget])
  }

  const addManualClose = () => {
    const newClose: TradeTarget = {
      id: Date.now().toString(),
      price: "",
      amount: "Ex: 1.00", 
      datetime: "",
      status: "pending"
    }
    setManualCloses([...manualCloses, newClose])
  }

  const removeEntry = (id: string) => {
    setEntries(entries.filter(entry => entry.id !== id))
  }

  const removeTarget = (id: string) => {
    setTargets(targets.filter(target => target.id !== id))
  }

  const removeManualClose = (id: string) => {
    setManualCloses(manualCloses.filter(close => close.id !== id))
  }

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    setFormData(prev => ({
      ...prev,
      images: [...prev.images, ...files]
    }))
  }

  const removeImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }))
  }

  const handleSubmit = () => {
    // Handle form submission
    console.log("Submitting trade:", {
      ...formData,
      type: tradeType,
      confidence: confidenceLevel[0],
      entries,
      targets,
      manualCloses,
      stopLoss
    })
    onOpenChange(false)
  }

  const resetForm = () => {
    setFormData({
      symbol: "",
      portfolio: selectedPortfolio.id,
      fee: "",
      strategy: "",
      notes: "",
      images: []
    })
    setEntries([{ id: "1", price: "", amount: "", datetime: "" }])
    setTargets([{ id: "1", price: "", amount: "Ex: 1.00", datetime: "", status: "pending" }])
    setManualCloses([{ id: "1", price: "", amount: "Ex: 1.00", datetime: "", status: "pending" }])
    setStopLoss({ price: "Ex: 1.00", datetime: "", status: "pending" })
    setConfidenceLevel([50])
    setTradeType("buy")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[95vh] overflow-hidden bg-gradient-to-br from-background via-background to-muted/20 border-2 border-primary/10 shadow-2xl">
        {/* Enhanced Header */}
        <DialogHeader className="pb-6 border-b border-gradient-to-r from-transparent via-border to-transparent">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-chart-1/20 rounded-xl blur-lg animate-pulse"></div>
                <div className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-chart-1 shadow-lg">
                  <Zap className="h-6 w-6 text-white" />
                </div>
              </div>
              <div>
                <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-chart-1 bg-clip-text text-transparent">
                  Create New Trade
                </DialogTitle>
                <p className="text-sm text-muted-foreground mt-1">Build your trading strategy with precision</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Brain className="h-4 w-4 text-primary" />
                <span className="text-xs font-medium text-muted-foreground">Advanced Mode</span>
                <Switch 
                  checked={advancedMode} 
                  onCheckedChange={setAdvancedMode}
                  className="data-[state=checked]:bg-primary"
                />
              </div>
            </div>
          </div>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden">
          <TabsList className="grid w-full grid-cols-4 bg-gradient-to-r from-muted/30 to-muted/50 p-1 rounded-xl border border-border/50">
            <TabsTrigger 
              value="setup" 
              className={cn(
                "relative rounded-lg transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-chart-1 data-[state=active]:text-white data-[state=active]:shadow-lg",
                "hover:bg-muted/50"
              )}
            >
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4" />
                <span className="font-medium">Setup</span>
              </div>
            </TabsTrigger>
            <TabsTrigger 
              value="risk"
              className={cn(
                "relative rounded-lg transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-chart-1 data-[state=active]:text-white data-[state=active]:shadow-lg",
                "hover:bg-muted/50"
              )}
            >
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                <span className="font-medium">Risk & Targets</span>
              </div>
            </TabsTrigger>
            <TabsTrigger 
              value="analysis"
              className={cn(
                "relative rounded-lg transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-chart-1 data-[state=active]:text-white data-[state=active]:shadow-lg",
                "hover:bg-muted/50"
              )}
            >
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                <span className="font-medium">Analysis</span>
              </div>
            </TabsTrigger>
            <TabsTrigger 
              value="review"
              className={cn(
                "relative rounded-lg transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-chart-1 data-[state=active]:text-white data-[state=active]:shadow-lg",
                "hover:bg-muted/50"
              )}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                <span className="font-medium">Review</span>
              </div>
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto mt-8 pr-2 space-y-1" style={{ maxHeight: "calc(95vh - 280px)" }}>
            {/* Setup Tab */}
            <TabsContent value="setup" className="space-y-8 mt-0">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column */}
                <div className="space-y-6">
                  {/* Trade Basics Card */}
                  <div className="bg-gradient-to-br from-card to-muted/30 rounded-2xl p-6 border border-border/50 shadow-lg">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/10 to-chart-1/10 flex items-center justify-center border border-primary/20">
                        <TrendingUp className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg text-foreground">Trade Basics</h3>
                        <p className="text-sm text-muted-foreground">Core trade information</p>
                      </div>
                    </div>

                    <div className="space-y-5">
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground flex items-center gap-2">
                          <span>Symbol</span>
                          <Badge variant="outline" className="text-xs">Required</Badge>
                        </Label>
                        <div className="relative">
                          <Input
                            placeholder="e.g., AAPL, TSLA, BTC/USD"
                            value={formData.symbol}
                            onChange={(e) => setFormData(prev => ({ ...prev, symbol: e.target.value }))}
                            className="h-12 text-lg font-medium bg-background/70 border-2 border-border/50 focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all duration-200 rounded-xl"
                          />
                          {formData.symbol && (
                            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                              <CheckCircle2 className="h-5 w-5 text-chart-1" />
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">Trade Direction</Label>
                        <div className="grid grid-cols-2 gap-3">
                          <Button
                            type="button"
                            variant={tradeType === "buy" ? "default" : "outline"}
                            onClick={() => setTradeType("buy")}
                            className={cn(
                              "h-12 rounded-xl transition-all duration-200",
                              tradeType === "buy" 
                                ? "bg-gradient-to-r from-chart-1 to-chart-1/80 hover:from-chart-1/90 hover:to-chart-1/70 shadow-lg shadow-chart-1/25"
                                : "hover:bg-muted/50 border-2"
                            )}
                          >
                            <div className="flex items-center gap-2">
                              <TrendingUp className="h-4 w-4" />
                              <span className="font-medium">Long (Buy)</span>
                            </div>
                          </Button>
                          <Button
                            type="button"
                            variant={tradeType === "sell" ? "default" : "outline"}
                            onClick={() => setTradeType("sell")}
                            className={cn(
                              "h-12 rounded-xl transition-all duration-200",
                              tradeType === "sell" 
                                ? "bg-gradient-to-r from-chart-2 to-chart-2/80 hover:from-chart-2/90 hover:to-chart-2/70 shadow-lg shadow-chart-2/25"
                                : "hover:bg-muted/50 border-2"
                            )}
                          >
                            <div className="flex items-center gap-2">
                              <TrendingUp className="h-4 w-4 rotate-180" />
                              <span className="font-medium">Short (Sell)</span>
                            </div>
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">Entry Price</Label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground font-medium">$</span>
                          <Input
                            placeholder="0.00"
                            value={entries[0]?.price || ""}
                            onChange={(e) => {
                              const newEntries = [...entries]
                              if (newEntries[0]) {
                                newEntries[0].price = e.target.value
                                setEntries(newEntries)
                              }
                            }}
                            className="h-12 pl-8 text-lg font-medium bg-background/70 border-2 border-border/50 focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all duration-200 rounded-xl"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">Position Size</Label>
                        <Input
                          placeholder="Number of shares/units"
                          value={entries[0]?.amount || ""}
                          onChange={(e) => {
                            const newEntries = [...entries]
                            if (newEntries[0]) {
                              newEntries[0].amount = e.target.value
                              setEntries(newEntries)
                            }
                          }}
                          className="h-12 text-lg font-medium bg-background/70 border-2 border-border/50 focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all duration-200 rounded-xl"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-6">
                  {/* Portfolio & Settings Card */}
                  <div className="bg-gradient-to-br from-card to-muted/30 rounded-2xl p-6 border border-border/50 shadow-lg">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/10 to-chart-1/10 flex items-center justify-center border border-primary/20">
                        <Layers className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg text-foreground">Portfolio & Settings</h3>
                        <p className="text-sm text-muted-foreground">Account and execution details</p>
                      </div>
                    </div>

                    <div className="space-y-5">
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">Portfolio</Label>
                        <Select value={formData.portfolio} onValueChange={(value: string) => setFormData(prev => ({ ...prev, portfolio: value }))}>
                          <SelectTrigger className="h-12 bg-background/70 border-2 border-border/50 focus:border-primary/50 rounded-xl">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl border-2">
                            {portfolios.map(portfolio => (
                              <SelectItem key={portfolio.id} value={portfolio.id} className="rounded-lg">
                                <div className="flex items-center gap-3">
                                  <div className="w-3 h-3 rounded-full bg-gradient-to-r from-primary to-chart-1"></div>
                                  <span className="font-medium">{portfolio.name}</span>
                                  <Badge variant={portfolio.status === "Demo" ? "secondary" : "default"} className="text-xs">
                                    {portfolio.status}
                                  </Badge>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">Trading Fee</Label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground font-medium">$</span>
                          <Input
                            placeholder="0.00 (Optional)"
                            value={formData.fee}
                            onChange={(e) => setFormData(prev => ({ ...prev, fee: e.target.value }))}
                            className="h-12 pl-8 bg-background/70 border-2 border-border/50 focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all duration-200 rounded-xl"
                          />
                        </div>
                      </div>

                      {advancedMode && (
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-foreground flex items-center gap-2">
                            <span>Order Type</span>
                            <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/30">
                              Advanced
                            </Badge>
                          </Label>
                          <Select defaultValue="market">
                            <SelectTrigger className="h-12 bg-background/70 border-2 border-border/50 focus:border-primary/50 rounded-xl">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-2">
                              <SelectItem value="market" className="rounded-lg">Market Order</SelectItem>
                              <SelectItem value="limit" className="rounded-lg">Limit Order</SelectItem>
                              <SelectItem value="stop" className="rounded-lg">Stop Order</SelectItem>
                              <SelectItem value="stop-limit" className="rounded-lg">Stop-Limit Order</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Stats Preview */}
                  {(formData.symbol || entries[0]?.price) && (
                    <div className="bg-gradient-to-br from-primary/5 to-chart-1/5 rounded-2xl p-4 border border-primary/20">
                      <div className="flex items-center gap-2 mb-3">
                        <Sparkles className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium text-primary">Trade Preview</span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Symbol</p>
                          <p className="font-semibold">{formData.symbol || "--"}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Direction</p>
                          <p className={cn(
                            "font-semibold",
                            tradeType === "buy" ? "text-chart-1" : "text-chart-2"
                          )}>
                            {tradeType === "buy" ? "Long" : "Short"}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Entry Price</p>
                          <p className="font-semibold">${entries[0]?.price || "0.00"}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Size</p>
                          <p className="font-semibold">{entries[0]?.amount || "0"}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* Risk & Targets Tab */}
            <TabsContent value="risk" className="space-y-8 mt-0">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column - Risk Management */}
                <div className="space-y-6">
                  {/* Stop Loss Card */}
                  <div className="bg-gradient-to-br from-card to-muted/30 rounded-2xl p-6 border border-border/50 shadow-lg">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-chart-2/10 to-red-500/10 flex items-center justify-center border border-chart-2/20">
                        <Shield className="h-5 w-5 text-chart-2" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg text-foreground">Stop Loss</h3>
                        <p className="text-sm text-muted-foreground">Risk management settings</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">Stop Loss Price</Label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground font-medium">$</span>
                          <Input
                            placeholder="0.00"
                            value={stopLoss.price === "Ex: 1.00" ? "" : stopLoss.price}
                            onChange={(e) => setStopLoss(prev => ({ ...prev, price: e.target.value }))}
                            className="h-12 pl-8 text-lg font-medium bg-background/70 border-2 border-chart-2/30 focus:border-chart-2/50 focus:ring-4 focus:ring-chart-2/10 transition-all duration-200 rounded-xl"
                          />
                        </div>
                      </div>
                      
                      {entries[0]?.price && stopLoss.price && stopLoss.price !== "Ex: 1.00" && (
                        <div className="bg-chart-2/5 rounded-xl p-4 border border-chart-2/20">
                          <div className="flex items-center gap-2 mb-2">
                            <AlertTriangle className="h-4 w-4 text-chart-2" />
                            <span className="text-sm font-medium text-chart-2">Risk Analysis</span>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="text-muted-foreground">Risk per Share</p>
                              <p className="font-semibold text-chart-2">
                                ${Math.abs(parseFloat(entries[0].price || "0") - parseFloat(stopLoss.price || "0")).toFixed(2)}
                              </p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Risk %</p>
                              <p className="font-semibold text-chart-2">
                                {(Math.abs(parseFloat(entries[0].price || "0") - parseFloat(stopLoss.price || "0")) / parseFloat(entries[0].price || "1") * 100).toFixed(2)}%
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Risk/Reward Ratio */}
                  <div className="bg-gradient-to-br from-card to-muted/30 rounded-2xl p-6 border border-border/50 shadow-lg">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/10 to-chart-1/10 flex items-center justify-center border border-primary/20">
                        <BarChart3 className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg text-foreground">Risk/Reward Ratio</h3>
                        <p className="text-sm text-muted-foreground">Target: {riskRewardRatio[0]}:1</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Conservative (1:1)</span>
                          <span className="text-primary font-medium">{riskRewardRatio[0]}:1</span>
                          <span className="text-muted-foreground">Aggressive (5:1)</span>
                        </div>
                        <Slider
                          value={riskRewardRatio}
                          onValueChange={setRiskRewardRatio}
                          max={5}
                          min={1}
                          step={0.1}
                          className="w-full"
                        />
                        <div className={cn(
                          "text-center text-lg font-bold",
                          riskRewardRatio[0] >= 3 ? "text-chart-1" : riskRewardRatio[0] >= 2 ? "text-primary" : "text-chart-2"
                        )}>
                          Target Ratio: {riskRewardRatio[0]}:1
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column - Profit Targets */}
                <div className="space-y-6">
                  {/* Profit Targets Card */}
                  <div className="bg-gradient-to-br from-card to-muted/30 rounded-2xl p-6 border border-border/50 shadow-lg">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-chart-1/10 to-green-500/10 flex items-center justify-center border border-chart-1/20">
                          <Target className="h-5 w-5 text-chart-1" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg text-foreground">Profit Targets</h3>
                          <p className="text-sm text-muted-foreground">{targets.length} target{targets.length !== 1 ? 's' : ''} set</p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addTarget}
                        className="rounded-xl border-2 hover:border-chart-1/50 hover:bg-chart-1/5"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Target
                      </Button>
                    </div>

                    <div className="space-y-4">
                      {targets.map((target, index) => (
                        <div key={target.id} className="bg-background/50 rounded-xl p-4 border border-border/30">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-chart-1/20 text-chart-1 flex items-center justify-center text-xs font-bold">
                                {index + 1}
                              </div>
                              <span className="text-sm font-medium">Target {index + 1}</span>
                            </div>
                            {targets.length > 1 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeTarget(target.id)}
                                className="h-8 w-8 p-0 hover:bg-chart-2/10 hover:text-chart-2"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs text-muted-foreground">Target Price</Label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground text-sm">$</span>
                                <Input
                                  placeholder="0.00"
                                  className="h-10 pl-7 bg-background/70 border border-border/50 focus:border-chart-1/50 rounded-lg"
                                />
                              </div>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs text-muted-foreground">Exit %</Label>
                              <Input
                                placeholder="25%"
                                className="h-10 bg-background/70 border border-border/50 focus:border-chart-1/50 rounded-lg"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Manual Closes Card */}
                  <div className="bg-gradient-to-br from-card to-muted/30 rounded-2xl p-6 border border-border/50 shadow-lg">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-orange-500/10 to-yellow-500/10 flex items-center justify-center border border-orange-500/20">
                          <X className="h-5 w-5 text-orange-500" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg text-foreground">Manual Closes</h3>
                          <p className="text-sm text-muted-foreground">{manualCloses.length} close{manualCloses.length !== 1 ? 's' : ''} set</p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addManualClose}
                        className="rounded-xl border-2 hover:border-orange-500/50 hover:bg-orange-500/5"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Close
                      </Button>
                    </div>

                    <div className="space-y-4">
                      {manualCloses.map((close, index) => (
                        <div key={close.id} className="bg-background/50 rounded-xl p-4 border border-border/30">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-orange-500/20 text-orange-500 flex items-center justify-center text-xs font-bold">
                                {index + 1}
                              </div>
                              <span className="text-sm font-medium">Manual Close {index + 1}</span>
                              <Badge variant="outline" className="text-xs bg-orange-500/10 text-orange-500 border-orange-500/30">
                                Manual
                              </Badge>
                            </div>
                            {manualCloses.length > 1 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeManualClose(close.id)}
                                className="h-8 w-8 p-0 hover:bg-chart-2/10 hover:text-chart-2"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs text-muted-foreground">Close Price</Label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground text-sm">$</span>
                                <Input
                                  placeholder="0.00"
                                  value={close.price === "Ex: 1.00" ? "" : close.price}
                                  onChange={(e) => {
                                    const newCloses = [...manualCloses]
                                    newCloses[index].price = e.target.value
                                    setManualCloses(newCloses)
                                  }}
                                  className="h-10 pl-7 bg-background/70 border border-border/50 focus:border-orange-500/50 rounded-lg"
                                />
                              </div>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs text-muted-foreground">Exit %</Label>
                              <Input
                                placeholder="50%"
                                value={close.amount === "Ex: 1.00" ? "" : close.amount}
                                onChange={(e) => {
                                  const newCloses = [...manualCloses]
                                  newCloses[index].amount = e.target.value
                                  setManualCloses(newCloses)
                                }}
                                className="h-10 bg-background/70 border border-border/50 focus:border-orange-500/50 rounded-lg"
                              />
                            </div>
                          </div>
                          
                          <div className="mt-3 p-2 rounded-lg bg-orange-500/5 border border-orange-500/20">
                            <div className="flex items-center gap-2 text-xs text-orange-600">
                              <AlertTriangle className="h-3 w-3" />
                              <span>Manual closes override automatic targets when executed</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Position Sizing Strategy */}
                  {advancedMode && (
                    <div className="bg-gradient-to-br from-card to-muted/30 rounded-2xl p-6 border border-border/50 shadow-lg">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/10 to-chart-1/10 flex items-center justify-center border border-primary/20">
                          <Brain className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg text-foreground">Position Sizing</h3>
                          <p className="text-sm text-muted-foreground">Advanced risk management</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-foreground">Risk Per Trade</Label>
                          <Select defaultValue="2">
                            <SelectTrigger className="h-10 bg-background/70 border border-border/50 rounded-lg">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                              <SelectItem value="1">1% of Portfolio</SelectItem>
                              <SelectItem value="2">2% of Portfolio</SelectItem>
                              <SelectItem value="3">3% of Portfolio</SelectItem>
                              <SelectItem value="5">5% of Portfolio</SelectItem>
                              <SelectItem value="custom">Custom Amount</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div className="bg-primary/5 rounded-xl p-3 border border-primary/20">
                          <div className="text-xs text-primary font-medium mb-2">Calculated Position Size</div>
                          <div className="text-lg font-bold text-primary">Based on 2% risk: 0 shares</div>
                          <div className="text-xs text-muted-foreground mt-1">Set entry and stop loss prices to calculate</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* Analysis Tab */}
            <TabsContent value="analysis" className="space-y-8 mt-0">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column - Strategy & Notes */}
                <div className="space-y-6">
                  {/* Trading Strategy Card */}
                  <div className="bg-gradient-to-br from-card to-muted/30 rounded-2xl p-6 border border-border/50 shadow-lg">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/10 to-chart-1/10 flex items-center justify-center border border-primary/20">
                        <Brain className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg text-foreground">Trading Strategy</h3>
                        <p className="text-sm text-muted-foreground">Document your approach</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">Strategy Description</Label>
                        <Textarea
                          placeholder="Describe your trading strategy, setup, and reasoning...\n\nExample:\n• Technical setup: Breaking above key resistance\n• Fundamental catalyst: Earnings beat expectations\n• Market conditions: Strong bullish trend"
                          value={formData.strategy}
                          onChange={(e) => setFormData(prev => ({ ...prev, strategy: e.target.value }))}
                          className="min-h-[120px] bg-background/70 border-2 border-border/50 focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all duration-200 rounded-xl resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Trade Notes Card */}
                  <div className="bg-gradient-to-br from-card to-muted/30 rounded-2xl p-6 border border-border/50 shadow-lg">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/10 to-chart-1/10 flex items-center justify-center border border-primary/20">
                        <FileImage className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg text-foreground">Trade Notes</h3>
                        <p className="text-sm text-muted-foreground">Additional observations</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">Notes & Observations</Label>
                        <Textarea
                          placeholder="Additional notes, market context, or observations...\n\nExample:\n• Market sentiment: Risk-on environment\n• Volume: Above average on breakout\n• News: No major events expected this week"
                          value={formData.notes}
                          onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                          className="min-h-[120px] bg-background/70 border-2 border-border/50 focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all duration-200 rounded-xl resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Confidence Level Card */}
                  <div className="bg-gradient-to-br from-card to-muted/30 rounded-2xl p-6 border border-border/50 shadow-lg">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/10 to-chart-1/10 flex items-center justify-center border border-primary/20">
                        <Sparkles className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg text-foreground">Confidence Level</h3>
                        <p className="text-sm text-muted-foreground">Rate your conviction: {confidenceLevel[0]}%</p>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="space-y-4">
                        <Slider
                          value={confidenceLevel}
                          onValueChange={setConfidenceLevel}
                          max={100}
                          min={0}
                          step={5}
                          className="w-full"
                        />
                        
                        <div className="flex justify-between text-xs">
                          <span className={cn(
                            "font-medium transition-colors",
                            confidenceLevel[0] <= 25 ? "text-chart-2" : "text-muted-foreground"
                          )}>Very Low</span>
                          <span className={cn(
                            "font-medium transition-colors",
                            confidenceLevel[0] > 25 && confidenceLevel[0] <= 50 ? "text-yellow-500" : "text-muted-foreground"
                          )}>Low</span>
                          <span className={cn(
                            "font-medium transition-colors",
                            confidenceLevel[0] > 50 && confidenceLevel[0] <= 75 ? "text-primary" : "text-muted-foreground"
                          )}>High</span>
                          <span className={cn(
                            "font-medium transition-colors",
                            confidenceLevel[0] > 75 ? "text-chart-1" : "text-muted-foreground"
                          )}>Very High</span>
                        </div>
                        
                        <div className="text-center">
                          <div className={cn(
                            "text-2xl font-bold transition-colors",
                            confidenceLevel[0] <= 25 ? "text-chart-2" :
                            confidenceLevel[0] <= 50 ? "text-yellow-500" :
                            confidenceLevel[0] <= 75 ? "text-primary" : "text-chart-1"
                          )}>
                            {confidenceLevel[0]}%
                          </div>
                          <div className="text-sm text-muted-foreground mt-1">
                            {confidenceLevel[0] <= 25 ? "Very Low Confidence" :
                             confidenceLevel[0] <= 50 ? "Low Confidence" :
                             confidenceLevel[0] <= 75 ? "High Confidence" : "Very High Confidence"}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column - Image Upload & Analysis */}
                <div className="space-y-6">
                  {/* Chart Analysis Card */}
                  <div className="bg-gradient-to-br from-card to-muted/30 rounded-2xl p-6 border border-border/50 shadow-lg">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/10 to-chart-1/10 flex items-center justify-center border border-primary/20">
                          <Camera className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg text-foreground">Chart Analysis</h3>
                          <p className="text-sm text-muted-foreground">
                            {formData.images.length} image{formData.images.length !== 1 ? 's' : ''} attached
                          </p>
                        </div>
                      </div>
                      <div>
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                          id="image-upload"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => document.getElementById('image-upload')?.click()}
                          className="rounded-xl border-2 hover:border-primary/50 hover:bg-primary/5"
                        >
                          <Upload className="h-4 w-4 mr-2" />
                          Upload Charts
                        </Button>
                      </div>
                    </div>
                    
                    {formData.images.length === 0 ? (
                      <div className="border-2 border-dashed border-border/50 rounded-xl p-8 text-center">
                        <div className="flex flex-col items-center gap-4">
                          <div className="h-16 w-16 rounded-full bg-muted/50 flex items-center justify-center">
                            <ImageIcon className="h-8 w-8 text-muted-foreground" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground">Upload Chart Images</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Add screenshots of your chart analysis
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => document.getElementById('image-upload')?.click()}
                            className="rounded-xl"
                          >
                            <Upload className="h-4 w-4 mr-2" />
                            Choose Images
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-4">
                        {formData.images.map((image, index) => (
                          <div key={index} className="relative group">
                            <img
                              src={URL.createObjectURL(image)}
                              alt={`Chart ${index + 1}`}
                              className="w-full h-32 object-cover rounded-xl border border-border/50"
                            />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-xl flex items-center justify-center">
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                className="rounded-lg"
                                onClick={() => removeImage(index)}
                              >
                                <X className="h-4 w-4 mr-1" />
                                Remove
                              </Button>
                            </div>
                            <div className="absolute top-2 left-2">
                              <Badge variant="secondary" className="text-xs">
                                Chart {index + 1}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Market Context */}
                  {advancedMode && (
                    <div className="bg-gradient-to-br from-card to-muted/30 rounded-2xl p-6 border border-border/50 shadow-lg">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/10 to-chart-1/10 flex items-center justify-center border border-primary/20">
                          <BarChart3 className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg text-foreground">Market Context</h3>
                          <p className="text-sm text-muted-foreground">Advanced analysis</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-sm font-medium text-foreground">Market Trend</Label>
                            <Select defaultValue="bullish">
                              <SelectTrigger className="h-10 bg-background/70 border border-border/50 rounded-lg">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="rounded-xl">
                                <SelectItem value="bullish">🔥 Bullish</SelectItem>
                                <SelectItem value="bearish">📉 Bearish</SelectItem>
                                <SelectItem value="sideways">📊 Sideways</SelectItem>
                                <SelectItem value="volatile">⚡ Volatile</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-sm font-medium text-foreground">Time Frame</Label>
                            <Select defaultValue="daily">
                              <SelectTrigger className="h-10 bg-background/70 border border-border/50 rounded-lg">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="rounded-xl">
                                <SelectItem value="1m">1 Minute</SelectItem>
                                <SelectItem value="5m">5 Minutes</SelectItem>
                                <SelectItem value="15m">15 Minutes</SelectItem>
                                <SelectItem value="1h">1 Hour</SelectItem>
                                <SelectItem value="4h">4 Hours</SelectItem>
                                <SelectItem value="daily">Daily</SelectItem>
                                <SelectItem value="weekly">Weekly</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* Review Tab */}
            <TabsContent value="review" className="space-y-8 mt-0">
              <div className="max-w-4xl mx-auto">
                {/* Trade Summary Header */}
                <div className="text-center mb-8">
                  <div className="inline-flex items-center gap-3 mb-4">
                    <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary to-chart-1 flex items-center justify-center">
                      <CheckCircle2 className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-foreground">Trade Summary</h2>
                      <p className="text-muted-foreground">Review your trade details before submission</p>
                    </div>
                  </div>
                </div>

                {/* Trade Overview Card */}
                <div className="bg-gradient-to-br from-card to-muted/30 rounded-2xl p-8 border border-border/50 shadow-lg mb-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Basic Info */}
                    <div className="space-y-4">
                      <h3 className="font-semibold text-lg text-foreground mb-4">Trade Details</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Symbol</span>
                          <span className="font-semibold text-lg">{formData.symbol || "--"}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Direction</span>
                          <Badge 
                            variant="outline" 
                            className={cn(
                              "font-semibold",
                              tradeType === "buy" ? "border-chart-1 text-chart-1" : "border-chart-2 text-chart-2"
                            )}
                          >
                            {tradeType === "buy" ? "LONG" : "SHORT"}
                          </Badge>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Entry Price</span>
                          <span className="font-semibold">${entries[0]?.price || "0.00"}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Position Size</span>
                          <span className="font-semibold">{entries[0]?.amount || "0"}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Portfolio</span>
                          <span className="font-semibold">
                            {portfolios.find(p => p.id === formData.portfolio)?.name || "--"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Risk Management */}
                    <div className="space-y-4">
                      <h3 className="font-semibold text-lg text-foreground mb-4">Risk Management</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Stop Loss</span>
                          <span className="font-semibold text-chart-2">
                            ${stopLoss.price && stopLoss.price !== "Ex: 1.00" ? stopLoss.price : "--"}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">R:R Ratio</span>
                          <span className="font-semibold text-primary">{riskRewardRatio[0]}:1</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Targets</span>
                          <span className="font-semibold">{targets.length}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Manual Closes</span>
                          <span className="font-semibold">{manualCloses.length}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Trading Fee</span>
                          <span className="font-semibold">${formData.fee || "0.00"}</span>
                        </div>
                      </div>
                    </div>

                    {/* Analysis */}
                    <div className="space-y-4">
                      <h3 className="font-semibold text-lg text-foreground mb-4">Analysis</h3>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Confidence</span>
                          <div className="flex items-center gap-2">
                            <div className={cn(
                              "w-12 h-2 rounded-full",
                              confidenceLevel[0] <= 25 ? "bg-chart-2" :
                              confidenceLevel[0] <= 50 ? "bg-yellow-500" :
                              confidenceLevel[0] <= 75 ? "bg-primary" : "bg-chart-1"
                            )}></div>
                            <span className="font-semibold">{confidenceLevel[0]}%</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Strategy Set</span>
                          <span className="font-semibold">
                            {formData.strategy ? "✓ Yes" : "✗ No"}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Notes Added</span>
                          <span className="font-semibold">
                            {formData.notes ? "✓ Yes" : "✗ No"}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Charts</span>
                          <span className="font-semibold">{formData.images.length} uploaded</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Potential Calculations */}
                {entries[0]?.price && entries[0]?.amount && stopLoss.price && stopLoss.price !== "Ex: 1.00" && (
                  <div className="bg-gradient-to-br from-primary/5 to-chart-1/5 rounded-2xl p-6 border border-primary/20 mb-6">
                    <h3 className="font-semibold text-lg text-foreground mb-4 flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-primary" />
                      Calculated Metrics
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="text-center">
                        <p className="text-muted-foreground text-sm">Position Value</p>
                        <p className="font-bold text-lg text-foreground">
                          ${(parseFloat(entries[0].price) * parseFloat(entries[0].amount)).toFixed(2)}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-muted-foreground text-sm">Risk Amount</p>
                        <p className="font-bold text-lg text-chart-2">
                          ${(Math.abs(parseFloat(entries[0].price) - parseFloat(stopLoss.price)) * parseFloat(entries[0].amount)).toFixed(2)}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-muted-foreground text-sm">Risk %</p>
                        <p className="font-bold text-lg text-chart-2">
                          {(Math.abs(parseFloat(entries[0].price) - parseFloat(stopLoss.price)) / parseFloat(entries[0].price) * 100).toFixed(2)}%
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-muted-foreground text-sm">Potential Reward</p>
                        <p className="font-bold text-lg text-chart-1">
                          ${(Math.abs(parseFloat(entries[0].price) - parseFloat(stopLoss.price)) * riskRewardRatio[0] * parseFloat(entries[0].amount)).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          </div>
        </Tabs>

        {/* Enhanced Footer */}
        <div className="border-t border-gradient-to-r from-transparent via-border to-transparent pt-6">
          <div className="flex flex-col gap-4">
            {/* Action Buttons */}
            <div className="flex items-center gap-3">
              <Button 
                onClick={handleSubmit}
                className="flex-1 h-12 bg-gradient-to-r from-primary to-chart-1 hover:from-primary/90 hover:to-chart-1/90 text-white shadow-lg shadow-primary/25 rounded-xl font-semibold transition-all duration-200 transform hover:scale-[1.02]"
                size="lg"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Create Trade</span>
                </div>
              </Button>
              
              <Button
                type="button"
                variant="outline"
                onClick={resetForm}
                className="h-12 px-6 rounded-xl border-2 hover:bg-muted/50 transition-all duration-200"
              >
                <div className="flex items-center gap-2">
                  <X className="h-4 w-4" />
                  <span>Reset</span>
                </div>
              </Button>
            </div>
            
            {/* Progress Indicator */}
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                {["setup", "risk", "analysis", "review"].map((tab, index) => (
                  <React.Fragment key={tab}>
                    <div className={cn(
                      "w-2 h-2 rounded-full transition-all duration-200",
                      activeTab === tab ? "bg-primary" : 
                      ["setup", "risk", "analysis", "review"].indexOf(activeTab) > index ? "bg-chart-1" : "bg-muted"
                    )}></div>
                    {index < 3 && <div className="w-4 h-0.5 bg-muted"></div>}
                  </React.Fragment>
                ))}
              </div>
              <span className="ml-2">
                Step {["setup", "risk", "analysis", "review"].indexOf(activeTab) + 1} of 4
              </span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}