"use client"

import * as React from "react"
import { useState } from "react"
import { CalendarIcon, ChevronDown, Clock, ImageIcon, Plus, X, Upload } from "lucide-react"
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
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { usePortfolio } from "@/contexts/portfolio-context"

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
  const [activeTab, setActiveTab] = useState("general")
  const [confidenceLevel, setConfidenceLevel] = useState([50])
  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy")
  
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
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden bg-background border-border">
        <DialogHeader className="pb-4">
          <DialogTitle className="text-xl font-semibold text-foreground">Add Trade</DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden">
          <TabsList className="grid w-full grid-cols-3 bg-muted/30">
            <TabsTrigger 
              value="general" 
              className="data-[state=active]:bg-background data-[state=active]:text-foreground"
            >
              General
            </TabsTrigger>
            <TabsTrigger 
              value="orders"
              className="data-[state=active]:bg-background data-[state=active]:text-foreground"
            >
              Orders
            </TabsTrigger>
            <TabsTrigger 
              value="journal"
              className="data-[state=active]:bg-background data-[state=active]:text-foreground"
            >
              Journal
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto mt-6 pr-2" style={{ maxHeight: "calc(90vh - 200px)" }}>
            {/* General Tab */}
            <TabsContent value="general" className="space-y-6 mt-0">
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-foreground">Symbol</Label>
                  <Input
                    placeholder="Symbol"
                    value={formData.symbol}
                    onChange={(e) => setFormData(prev => ({ ...prev, symbol: e.target.value }))}
                    className="mt-2 bg-muted/30 border-muted"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-foreground">Portfolio</Label>
                    <Select value={formData.portfolio} onValueChange={(value: string) => setFormData(prev => ({ ...prev, portfolio: value }))}>
                      <SelectTrigger className="mt-2 bg-muted/30 border-muted">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {portfolios.map(portfolio => (
                          <SelectItem key={portfolio.id} value={portfolio.id}>
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-primary"></div>
                              {portfolio.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-sm font-medium text-foreground">Type</Label>
                    <div className="grid grid-cols-2 mt-2">
                      <Button
                        type="button"
                        variant={tradeType === "buy" ? "default" : "outline"}
                        onClick={() => setTradeType("buy")}
                        className="rounded-r-none"
                      >
                        Buy (long)
                      </Button>
                      <Button
                        type="button"
                        variant={tradeType === "sell" ? "default" : "outline"}
                        onClick={() => setTradeType("sell")}
                        className="rounded-l-none"
                      >
                        Sell (short)
                      </Button>
                    </div>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium text-foreground">Fee</Label>
                  <Input
                    placeholder="Optional"
                    value={formData.fee}
                    onChange={(e) => setFormData(prev => ({ ...prev, fee: e.target.value }))}
                    className="mt-2 bg-muted/30 border-muted"
                  />
                </div>
              </div>
            </TabsContent>

            {/* Orders Tab */}
            <TabsContent value="orders" className="space-y-6 mt-0">
              {/* Entries */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-foreground">Entries</h3>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addEntry}
                    className="text-xs"
                  >
                    +Add
                  </Button>
                </div>

                <div className="grid grid-cols-3 gap-4 text-xs text-muted-foreground">
                  <div>Price</div>
                  <div>Amount</div>
                  <div>Date & Time</div>
                </div>

                {entries.map((entry, index) => (
                  <div key={entry.id} className="grid grid-cols-3 gap-4 items-center">
                    <Input
                      placeholder="0"
                      value={entry.price}
                      onChange={(e) => {
                        const newEntries = [...entries]
                        newEntries[index].price = e.target.value
                        setEntries(newEntries)
                      }}
                      className="bg-muted/30 border-muted"
                    />
                    <Input
                      placeholder="0"
                      value={entry.amount}
                      onChange={(e) => {
                        const newEntries = [...entries]
                        newEntries[index].amount = e.target.value
                        setEntries(newEntries)
                      }}
                      className="bg-muted/30 border-muted"
                    />
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 flex-1 bg-muted/30 border border-muted rounded-md px-3 py-2">
                        <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                        <div className="w-2 h-2 rounded-full bg-green-500"></div>
                        <span className="text-sm text-green-500">24 Aug 2025 - 03:05</span>
                      </div>
                      {entries.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeEntry(entry.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <Separator />

              {/* Stoploss */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium text-foreground">Stoploss</h3>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs text-muted-foreground">
                  <div>Price</div>
                  <div>Date & Time</div>
                </div>

                <div className="grid grid-cols-2 gap-4 items-center">
                  <Input
                    placeholder={stopLoss.price}
                    className="bg-muted/30 border-muted"
                  />
                  <div className="flex items-center gap-2 bg-muted/30 border border-muted rounded-md px-3 py-2">
                    <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <Badge variant="outline" className="text-blue-500 border-blue-500">
                      Pending
                    </Badge>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Targets */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-foreground">Targets</h3>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addTarget}
                    className="text-xs"
                  >
                    +Add
                  </Button>
                </div>

                <div className="grid grid-cols-3 gap-4 text-xs text-muted-foreground">
                  <div>Price</div>
                  <div>Amount</div>
                  <div>Date & Time</div>
                </div>

                {targets.map((target, index) => (
                  <div key={target.id} className="grid grid-cols-3 gap-4 items-center">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">$</span>
                      <Input
                        placeholder="0"
                        className="bg-muted/30 border-muted"
                      />
                    </div>
                    <div className="flex items-center gap-2 bg-muted/30 border border-muted rounded-md px-3 py-2">
                      <span className="text-muted-foreground">{target.amount}</span>
                      <Badge className="bg-blue-600 text-white">PRO</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 flex-1 bg-muted/30 border border-muted rounded-md px-3 py-2">
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <Badge variant="outline" className="text-blue-500 border-blue-500">
                          Pending
                        </Badge>
                      </div>
                      {targets.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeTarget(target.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <Separator />

              {/* Manual Closes */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-medium text-foreground">Manual Closes</h3>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addManualClose}
                    className="text-xs"
                  >
                    +Add
                  </Button>
                </div>

                <div className="grid grid-cols-3 gap-4 text-xs text-muted-foreground">
                  <div>Price</div>
                  <div>Amount</div>
                  <div>Date & Time</div>
                </div>

                {manualCloses.map((close, index) => (
                  <div key={close.id} className="grid grid-cols-3 gap-4 items-center">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">$</span>
                      <Input
                        placeholder="0"
                        className="bg-muted/30 border-muted"
                      />
                    </div>
                    <div className="flex items-center gap-2 bg-muted/30 border border-muted rounded-md px-3 py-2">
                      <span className="text-muted-foreground">{close.amount}</span>
                      <Badge className="bg-blue-600 text-white">PRO</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 flex-1 bg-muted/30 border border-muted rounded-md px-3 py-2">
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <Badge variant="outline" className="text-blue-500 border-blue-500">
                          Pending
                        </Badge>
                      </div>
                      {manualCloses.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeManualClose(close.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* Journal Tab */}
            <TabsContent value="journal" className="space-y-6 mt-0">
              {/* Images */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium text-foreground">Images</Label>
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
                    >
                      Add Image
                    </Button>
                  </div>
                </div>
                
                {formData.images.length > 0 && (
                  <div className="grid grid-cols-3 gap-4">
                    {formData.images.map((image, index) => (
                      <div key={index} className="relative">
                        <img
                          src={URL.createObjectURL(image)}
                          alt={`Upload ${index + 1}`}
                          className="w-full h-20 object-cover rounded-md"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0"
                          onClick={() => removeImage(index)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Strategy */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">Strategy</Label>
                <Textarea
                  placeholder="Strategy"
                  value={formData.strategy}
                  onChange={(e) => setFormData(prev => ({ ...prev, strategy: e.target.value }))}
                  className="min-h-[100px] bg-muted/30 border-muted resize-none"
                />
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground">Notes</Label>
                <Textarea
                  placeholder=""
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  className="min-h-[120px] bg-muted/30 border-muted resize-none"
                />
              </div>

              {/* Confidence Level */}
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-foreground">Confidence Level</Label>
                  <p className="text-xs text-muted-foreground mt-1">Double click on slider to enable or disable it</p>
                </div>
                
                <div className="space-y-4">
                  <Slider
                    value={confidenceLevel}
                    onValueChange={setConfidenceLevel}
                    max={100}
                    min={0}
                    step={1}
                    className="w-full"
                  />
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>Very Low</span>
                    <span>Neutral</span>
                    <span>Very High</span>
                  </div>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>

        {/* Footer */}
        <div className="flex flex-col gap-3 pt-6 border-t">
          <Button 
            onClick={handleSubmit}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
            size="lg"
          >
            Submit
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={resetForm}
            className="text-muted-foreground hover:text-foreground"
          >
            Reset Form
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}