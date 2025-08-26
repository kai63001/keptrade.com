"use client"

import React, { useState, useCallback } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  Shield,
  FileText,
  Camera,
  X,
  Plus,
  Minus,
  ClipboardList,
  Eye,
  CheckCircle2,
  Settings
} from "lucide-react"

interface TradeEntry {
  id: string
  price: string
  quantity: string
  executedAt: string
}

interface ManualClose {
  id: string
  price: string
  quantity: string
  closedAt: string
  reason: string
}

interface Target {
  id: string
  price: string
  percentage: string
}

interface AddTradeModalProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
}

const portfolios = [
  { id: "main", name: "Main Portfolio", status: "Active" },
  { id: "crypto", name: "Crypto Portfolio", status: "Active" },
  { id: "swing", name: "Swing Trading", status: "Active" }
]

export const AddTradeModal: React.FC<AddTradeModalProps> = ({ isOpen, onOpenChange }) => {
  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy")
  const [isAdvancedMode, setIsAdvancedMode] = useState(false)
  
  const [formData, setFormData] = useState({
    symbol: "",
    portfolio: "main",
    entryPrice: "",
    quantity: "",
    stopLoss: "",
    fee: "",
    notes: "",
    images: [] as File[],
    strategy: "",
    orderType: "market"
  })
  
  const [targets, setTargets] = useState<Target[]>([{ id: "1", price: "", percentage: "" }])
  const [entries, setEntries] = useState<TradeEntry[]>([])
  const [manualCloses, setManualCloses] = useState<ManualClose[]>([])

  const resetForm = useCallback(() => {
    setFormData({
      symbol: "",
      portfolio: "main",
      entryPrice: "",
      quantity: "",
      stopLoss: "",
      fee: "",
      notes: "",
      images: [],
      strategy: "",
      orderType: "market"
    })
    setTargets([{ id: "1", price: "", percentage: "" }])
    setEntries([])
    setManualCloses([])
    setIsAdvancedMode(false)
    setTradeType("buy")
  }, [])

  const addTarget = () => {
    const newTarget: Target = {
      id: Date.now().toString(),
      price: "",
      percentage: ""
    }
    setTargets(prev => [...prev, newTarget])
  }

  const removeTarget = (id: string) => {
    setTargets(prev => prev.filter(target => target.id !== id))
  }

  const updateTarget = (id: string, field: keyof Target, value: string) => {
    setTargets(prev => prev.map(target => 
      target.id === id ? { ...target, [field]: value } : target
    ))
  }

  const addEntry = () => {
    const newEntry: TradeEntry = {
      id: Date.now().toString(),
      price: "",
      quantity: "",
      executedAt: ""
    }
    setEntries(prev => [...prev, newEntry])
  }

  const removeEntry = (id: string) => {
    setEntries(prev => prev.filter(entry => entry.id !== id))
  }

  const updateEntry = (id: string, field: keyof TradeEntry, value: string) => {
    setEntries(prev => prev.map(entry => 
      entry.id === id ? { ...entry, [field]: value } : entry
    ))
  }

  const addManualClose = () => {
    const newClose: ManualClose = {
      id: Date.now().toString(),
      price: "",
      quantity: "",
      closedAt: "",
      reason: ""
    }
    setManualCloses(prev => [...prev, newClose])
  }

  const removeManualClose = (id: string) => {
    setManualCloses(prev => prev.filter(close => close.id !== id))
  }

  const updateManualClose = (id: string, field: keyof ManualClose, value: string) => {
    setManualCloses(prev => prev.map(close => 
      close.id === id ? { ...close, [field]: value } : close
    ))
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    setFormData(prev => ({ ...prev, images: [...prev.images, ...files] }))
  }

  const removeImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }))
  }

  const calculatePositionValue = () => {
    const price = parseFloat(formData.entryPrice) || 0
    const quantity = parseFloat(formData.quantity) || 0
    return price * quantity
  }

  const calculateRiskReward = () => {
    const entryPrice = parseFloat(formData.entryPrice) || 0
    const stopLoss = parseFloat(formData.stopLoss) || 0
    const firstTarget = parseFloat(targets[0]?.price) || 0
    
    if (!entryPrice || !stopLoss || !firstTarget) return 0
    
    const risk = Math.abs(entryPrice - stopLoss)
    const reward = Math.abs(firstTarget - entryPrice)
    
    return risk > 0 ? reward / risk : 0
  }

  const handleSubmit = () => {
    console.log("Trade Data:", {
      type: tradeType,
      formData,
      targets,
      entries,
      manualCloses
    })
    resetForm()
    onOpenChange(false)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[95vh] overflow-hidden">
        <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <DialogTitle className="text-2xl font-bold">Add New Trade</DialogTitle>
          <div className="flex items-center space-x-2">
            <Label htmlFor="advanced-mode" className="text-sm font-medium">
              Advanced Mode
            </Label>
            <Switch
              id="advanced-mode"
              checked={isAdvancedMode}
              onCheckedChange={setIsAdvancedMode}
            />
          </div>
        </DialogHeader>

        <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-6">
          <Tabs defaultValue="setup" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="setup" className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Setup
              </TabsTrigger>
              <TabsTrigger value="risk" className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Risk & Targets
              </TabsTrigger>
              <TabsTrigger value="analysis" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Analysis
              </TabsTrigger>
              <TabsTrigger value="review" className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                Review
              </TabsTrigger>
            </TabsList>

            <div className="overflow-y-auto pr-2 mt-4" style={{ maxHeight: "calc(95vh - 200px)" }}>
              {/* Setup Tab */}
              <TabsContent value="setup" className="space-y-6 mt-0">
                {/* Trade Direction */}
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant={tradeType === "buy" ? "default" : "outline"}
                    onClick={() => setTradeType("buy")}
                    className={cn(
                      "h-14 text-base font-medium transition-all",
                      tradeType === "buy" 
                        ? "bg-green-600 hover:bg-green-700 text-white" 
                        : "hover:bg-green-50 hover:text-green-700 hover:border-green-300"
                    )}
                  >
                    <TrendingUp className="h-5 w-5 mr-2" />
                    Long (Buy)
                  </Button>
                  <Button
                    type="button"
                    variant={tradeType === "sell" ? "default" : "outline"}
                    onClick={() => setTradeType("sell")}
                    className={cn(
                      "h-14 text-base font-medium transition-all",
                      tradeType === "sell" 
                        ? "bg-red-600 hover:bg-red-700 text-white" 
                        : "hover:bg-red-50 hover:text-red-700 hover:border-red-300"
                    )}
                  >
                    <TrendingDown className="h-5 w-5 mr-2" />
                    Short (Sell)
                  </Button>
                </div>

                {/* Trade Basics */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <DollarSign className="h-5 w-5" />
                      Trade Basics
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="symbol" className="text-sm font-medium">
                          Symbol <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="symbol"
                          placeholder="e.g., AAPL, TSLA, BTC"
                          value={formData.symbol}
                          onChange={(e) => setFormData(prev => ({ ...prev, symbol: e.target.value.toUpperCase() }))}
                          className="h-11"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="portfolio" className="text-sm font-medium">Portfolio</Label>
                        <Select value={formData.portfolio} onValueChange={(value) => setFormData(prev => ({ ...prev, portfolio: value }))}>
                          <SelectTrigger className="h-11">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {portfolios.map(portfolio => (
                              <SelectItem key={portfolio.id} value={portfolio.id}>
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-primary"></div>
                                  {portfolio.name}
                                  <Badge variant="secondary" className="ml-auto text-xs">
                                    {portfolio.status}
                                  </Badge>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="entryPrice" className="text-sm font-medium">
                          Entry Price <span className="text-red-500">*</span>
                        </Label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">$</span>
                          <Input
                            id="entryPrice"
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            value={formData.entryPrice}
                            onChange={(e) => setFormData(prev => ({ ...prev, entryPrice: e.target.value }))}
                            className="h-11 pl-8"
                          />
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="quantity" className="text-sm font-medium">
                          Quantity <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="quantity"
                          type="number"
                          step="0.01"
                          placeholder="0"
                          value={formData.quantity}
                          onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value }))}
                          className="h-11"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="fee" className="text-sm font-medium">Trading Fee</Label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">$</span>
                          <Input
                            id="fee"
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            value={formData.fee}
                            onChange={(e) => setFormData(prev => ({ ...prev, fee: e.target.value }))}
                            className="h-11 pl-8"
                          />
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="strategy" className="text-sm font-medium">Strategy</Label>
                        <Input
                          id="strategy"
                          placeholder="e.g., Breakout, Swing"
                          value={formData.strategy}
                          onChange={(e) => setFormData(prev => ({ ...prev, strategy: e.target.value }))}
                          className="h-11"
                        />
                      </div>
                    </div>
                    
                    {isAdvancedMode && (
                      <div className="space-y-2">
                        <Label htmlFor="orderType" className="text-sm font-medium">Order Type</Label>
                        <Select value={formData.orderType} onValueChange={(value) => setFormData(prev => ({ ...prev, orderType: value }))}>
                          <SelectTrigger className="h-11">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="market">Market Order</SelectItem>
                            <SelectItem value="limit">Limit Order</SelectItem>
                            <SelectItem value="stop">Stop Order</SelectItem>
                            <SelectItem value="stop-limit">Stop-Limit Order</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </CardContent>
                </Card>
                
                {/* Multiple Entries */}
                {isAdvancedMode && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <ClipboardList className="h-5 w-5" />
                        Trade Entries
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {entries.map((entry, index) => (
                        <div key={entry.id} className="flex items-center gap-3 p-4 border rounded-lg">
                          <div className="flex-1 grid grid-cols-3 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs text-muted-foreground">Entry Price</Label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground text-sm">$</span>
                                <Input
                                  type="number"
                                  step="0.01"
                                  placeholder="0.00"
                                  value={entry.price}
                                  onChange={(e) => updateEntry(entry.id, "price", e.target.value)}
                                  className="h-10 pl-8"
                                />
                              </div>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs text-muted-foreground">Quantity</Label>
                              <Input
                                type="number"
                                step="0.01"
                                placeholder="0"
                                value={entry.quantity}
                                onChange={(e) => updateEntry(entry.id, "quantity", e.target.value)}
                                className="h-10"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs text-muted-foreground">Executed At</Label>
                              <Input
                                type="datetime-local"
                                value={entry.executedAt}
                                onChange={(e) => updateEntry(entry.id, "executedAt", e.target.value)}
                                className="h-10"
                              />
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeEntry(entry.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        onClick={addEntry}
                        className="w-full"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Entry
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {/* Quick Stats Preview */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Quick Stats Preview</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                      <div>
                        <p className="text-sm text-muted-foreground">Position Value</p>
                        <p className="text-lg font-semibold">
                          ${calculatePositionValue().toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Direction</p>
                        <p className={cn(
                          "text-lg font-semibold",
                          tradeType === "buy" ? "text-green-600" : "text-red-600"
                        )}>
                          {tradeType === "buy" ? "Long" : "Short"}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Shares</p>
                        <p className="text-lg font-semibold">{formData.quantity || "—"}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Entry Price</p>
                        <p className="text-lg font-semibold">
                          {formData.entryPrice ? `$${parseFloat(formData.entryPrice).toFixed(2)}` : "—"}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Risk & Targets Tab */}
              <TabsContent value="risk" className="space-y-6 mt-0">
                {/* Stop Loss */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Shield className="h-5 w-5" />
                      Stop Loss
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="stopLoss" className="text-sm font-medium">
                        Stop Loss Price <span className="text-red-500">*</span>
                      </Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">$</span>
                        <Input
                          id="stopLoss"
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={formData.stopLoss}
                          onChange={(e) => setFormData(prev => ({ ...prev, stopLoss: e.target.value }))}
                          className="h-11 pl-8"
                        />
                      </div>
                    </div>
                    
                    {/* Risk Analysis */}
                    {formData.entryPrice && formData.stopLoss && (
                      <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                        <h4 className="font-medium text-red-800 mb-2">Risk Analysis</h4>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-red-600">Risk per Share:</span>
                            <span className="font-medium ml-2">
                              ${Math.abs(parseFloat(formData.entryPrice) - parseFloat(formData.stopLoss)).toFixed(2)}
                            </span>
                          </div>
                          <div>
                            <span className="text-red-600">Risk Percentage:</span>
                            <span className="font-medium ml-2">
                              {((Math.abs(parseFloat(formData.entryPrice) - parseFloat(formData.stopLoss)) / parseFloat(formData.entryPrice)) * 100).toFixed(2)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Profit Targets */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Target className="h-5 w-5" />
                      Profit Targets
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {targets.map((target, index) => (
                      <div key={target.id} className="flex items-center gap-3 p-4 border rounded-lg">
                        <div className="flex-1 grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Target Price</Label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground text-sm">$</span>
                              <Input
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                value={target.price}
                                onChange={(e) => updateTarget(target.id, "price", e.target.value)}
                                className="h-10 pl-8"
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Percentage (%)</Label>
                            <Input
                              type="number"
                              step="0.1"
                              placeholder="0"
                              value={target.percentage}
                              onChange={(e) => updateTarget(target.id, "percentage", e.target.value)}
                              className="h-10"
                            />
                          </div>
                        </div>
                        {targets.length > 1 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeTarget(target.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addTarget}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Target
                    </Button>
                    
                    {/* R:R Ratio Display */}
                    {formData.entryPrice && formData.stopLoss && targets[0]?.price && (
                      <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <h4 className="font-medium text-blue-800 mb-2">Risk:Reward Analysis</h4>
                        <div className="text-sm">
                          <span className="text-blue-600">R:R Ratio:</span>
                          <span className="font-medium ml-2 text-lg">
                            1:{calculateRiskReward().toFixed(2)}
                          </span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Manual Closes */}
                {isAdvancedMode && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <X className="h-5 w-5" />
                        Manual Closes
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {manualCloses.map((close, index) => (
                        <div key={close.id} className="flex items-center gap-3 p-4 border rounded-lg">
                          <div className="flex-1 grid grid-cols-4 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs text-muted-foreground">Close Price</Label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground text-sm">$</span>
                                <Input
                                  type="number"
                                  step="0.01"
                                  placeholder="0.00"
                                  value={close.price}
                                  onChange={(e) => updateManualClose(close.id, "price", e.target.value)}
                                  className="h-10 pl-8"
                                />
                              </div>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs text-muted-foreground">Quantity</Label>
                              <Input
                                type="number"
                                step="0.01"
                                placeholder="0"
                                value={close.quantity}
                                onChange={(e) => updateManualClose(close.id, "quantity", e.target.value)}
                                className="h-10"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs text-muted-foreground">Closed At</Label>
                              <Input
                                type="datetime-local"
                                value={close.closedAt}
                                onChange={(e) => updateManualClose(close.id, "closedAt", e.target.value)}
                                className="h-10"
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs text-muted-foreground">Reason</Label>
                              <Input
                                placeholder="e.g., Profit taking"
                                value={close.reason}
                                onChange={(e) => updateManualClose(close.id, "reason", e.target.value)}
                                className="h-10"
                              />
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeManualClose(close.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        onClick={addManualClose}
                        className="w-full"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Manual Close
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* Analysis Tab */}
              <TabsContent value="analysis" className="space-y-6 mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      Trade Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="notes" className="text-sm font-medium">Notes & Strategy</Label>
                      <Textarea
                        id="notes"
                        placeholder="Describe your trade thesis, technical analysis, or strategy..."
                        value={formData.notes}
                        onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                        className="min-h-[100px] resize-none"
                      />
                    </div>

                    {/* Image Upload */}
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Charts & Screenshots</Label>
                      <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center hover:border-muted-foreground/50 transition-colors">
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                          id="image-upload"
                        />
                        <label htmlFor="image-upload" className="cursor-pointer">
                          <Camera className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                          <p className="text-sm text-muted-foreground">Click to upload charts or screenshots</p>
                        </label>
                      </div>
                      
                      {formData.images.length > 0 && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          {formData.images.map((image, index) => (
                            <div key={index} className="relative group">
                              <img
                                src={URL.createObjectURL(image)}
                                alt={`Upload ${index + 1}`}
                                className="w-full h-20 object-cover rounded-lg"
                              />
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => removeImage(index)}
                                className="absolute -top-2 -right-2 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Review Tab */}
              <TabsContent value="review" className="space-y-6 mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Eye className="h-5 w-5" />
                      Trade Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <h4 className="font-medium text-sm text-muted-foreground">TRADE DETAILS</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm">Symbol:</span>
                            <span className="font-medium">{formData.symbol || "—"}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm">Direction:</span>
                            <span className={cn(
                              "font-medium",
                              tradeType === "buy" ? "text-green-600" : "text-red-600"
                            )}>
                              {tradeType === "buy" ? "Long" : "Short"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm">Entry Price:</span>
                            <span className="font-medium">
                              {formData.entryPrice ? `$${parseFloat(formData.entryPrice).toFixed(2)}` : "—"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm">Quantity:</span>
                            <span className="font-medium">{formData.quantity || "—"}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm">Stop Loss:</span>
                            <span className="font-medium">
                              {formData.stopLoss ? `$${parseFloat(formData.stopLoss).toFixed(2)}` : "—"}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        <h4 className="font-medium text-sm text-muted-foreground">RISK METRICS</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm">Position Value:</span>
                            <span className="font-medium">
                              {formData.entryPrice && formData.quantity ? 
                                `$${calculatePositionValue().toFixed(2)}` : "—"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm">Risk per Share:</span>
                            <span className="font-medium text-red-600">
                              {formData.entryPrice && formData.stopLoss ? 
                                `$${Math.abs(parseFloat(formData.entryPrice) - parseFloat(formData.stopLoss)).toFixed(2)}` : "—"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm">Risk Percentage:</span>
                            <span className="font-medium text-red-600">
                              {formData.entryPrice && formData.stopLoss ? 
                                `${((Math.abs(parseFloat(formData.entryPrice) - parseFloat(formData.stopLoss)) / parseFloat(formData.entryPrice)) * 100).toFixed(2)}%` : "—"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm">R:R Ratio:</span>
                            <span className="font-medium text-blue-600">
                              {calculateRiskReward() > 0 ? `1:${calculateRiskReward().toFixed(2)}` : "—"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm">Trading Fee:</span>
                            <span className="font-medium">
                              {formData.fee ? `$${parseFloat(formData.fee).toFixed(2)}` : "$0.00"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {targets.length > 0 && targets[0].price && (
                      <div className="pt-4 border-t">
                        <h4 className="font-medium text-sm text-muted-foreground mb-3">PROFIT TARGETS</h4>
                        <div className="space-y-2">
                          {targets.map((target, index) => (
                            <div key={target.id} className="flex justify-between text-sm">
                              <span>Target {index + 1}:</span>
                              <span className="font-medium">
                                {target.price ? `$${parseFloat(target.price).toFixed(2)}` : "—"} 
                                ({target.percentage || "—"}%)
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </div>
          </Tabs>

          {/* Form Actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={resetForm}
              className="mt-2 sm:mt-0"
            >
              Reset Form
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="mt-2 sm:mt-0"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!formData.symbol || !formData.entryPrice || !formData.quantity}
              className="bg-primary hover:bg-primary/90"
            >
              Add Trade
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}