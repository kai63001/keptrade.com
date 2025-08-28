"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { 
  TrendingUp, 
  Wallet, 
  Settings, 
  Target, 
  Clock,
  Building2,
  Zap,
  Shield,
  DollarSign,
  Percent,
  CheckCircle2,
  Star,
  Plus,
  Sparkles
} from "lucide-react";
import { COMMON_TIMEZONES, detectTimezoneOffset } from "@/libs/timezone";
import { BorderBeam } from "@/components/magicui/border-beam";
import { Meteors } from "@/components/magicui/meteors";

interface CreatePortfolioModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

// Top-tier brokers with ratings and features
const TOP_BROKERS = [
  {
    id: "binance",
    name: "Binance",
    logo: "🟡",
    rating: 4.8,
    features: ["Low Fees", "High Liquidity", "Futures"],
    popular: true
  },
  {
    id: "bybit",
    name: "Bybit",
    logo: "🟠",
    rating: 4.7,
    features: ["Advanced Trading", "Derivatives", "Copy Trading"],
    popular: true
  },
  {
    id: "okx",
    name: "OKX",
    logo: "🔵",
    rating: 4.6,
    features: ["Spot & Futures", "DeFi", "NFT"],
    popular: false
  },
  {
    id: "kraken",
    name: "Kraken",
    logo: "🟣",
    rating: 4.5,
    features: ["Regulated", "Security", "Staking"],
    popular: false
  },
  {
    id: "coinbase",
    name: "Coinbase Pro",
    logo: "🔷",
    rating: 4.3,
    features: ["US Regulated", "Easy UI", "Insurance"],
    popular: false
  },
  {
    id: "demo",
    name: "Demo Account",
    logo: "📊",
    rating: 5.0,
    features: ["Risk Free", "Practice", "Learning"],
    popular: true
  }
];

const CURRENCIES = [
  { code: "USD", symbol: "$", flag: "🇺🇸" },
  { code: "EUR", symbol: "€", flag: "🇪🇺" },
  { code: "GBP", symbol: "£", flag: "🇬🇧" },
  { code: "JPY", symbol: "¥", flag: "🇯🇵" },
  { code: "AUD", symbol: "A$", flag: "🇦🇺" },
  { code: "CAD", symbol: "C$", flag: "🇨🇦" },
  { code: "CHF", symbol: "Fr", flag: "🇨🇭" },
  { code: "CNY", symbol: "¥", flag: "🇨🇳" },
];

export function CreatePortfolioModal({ open, onClose, onSuccess }: CreatePortfolioModalProps) {
  const { user } = useUser();
  const [isCreating, setIsCreating] = useState(false);
  const [step, setStep] = useState(1);
  const [customBroker, setCustomBroker] = useState("");
  const [showCustomBroker, setShowCustomBroker] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "My Trading Portfolio",
    description: "",
    currency: "USD",
    timezone: detectTimezoneOffset(), // Auto-detect user's timezone
    initialBalance: "10000",
    broker: "demo",
    leverage: 10,
    maxLeverage: 500, // Custom max leverage
    riskPercentage: 2.0,
    maxRisk: 10.0, // Custom max risk
  });

  const selectedBroker = TOP_BROKERS.find(b => b.id === formData.broker) || TOP_BROKERS[0];
  const selectedCurrency = CURRENCIES.find(c => c.code === formData.currency) || CURRENCIES[0];

  const handleBrokerSelect = (brokerId: string) => {
    if (brokerId === "custom") {
      setShowCustomBroker(true);
    } else {
      setFormData({ ...formData, broker: brokerId });
      setShowCustomBroker(false);
    }
  };

  const handleCustomBroker = () => {
    if (customBroker.trim()) {
      setFormData({ ...formData, broker: customBroker.trim() });
      setShowCustomBroker(false);
    }
  };

  const handleNext = () => {
    if (step < 3) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleCreate = async () => {
    if (!user?.id) return;

    try {
      setIsCreating(true);

      const portfolioData = {
        name: formData.name,
        description: formData.description || "Your professional trading portfolio",
        currency: formData.currency,
        timezone: formData.timezone,
        initialBalance: formData.initialBalance,
        currentBalance: formData.initialBalance,
        totalPnl: "0.00",
        totalTrades: 0,
        winRate: "0.00",
        broker: formData.broker,
        leverage: formData.leverage,
        riskPercentage: formData.riskPercentage.toString(),
        status: "Active" as const,
        isDefault: true,
      };

      const response = await fetch('/api/portfolios', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(portfolioData),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create portfolio');
      }
      
      console.log("✅ Portfolio created successfully:", data.portfolio);
      onSuccess();
      onClose();
      setStep(1); // Reset step for next use
    } catch (error) {
      console.error("Error creating portfolio:", error);
    } finally {
      setIsCreating(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {[1, 2, 3].map((stepNumber) => (
        <div key={stepNumber} className="flex items-center">
          <div className={`
            relative flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold transition-all duration-200
            ${
              step >= stepNumber
                ? "bg-primary text-primary-foreground shadow-lg scale-110"
                : "bg-muted text-muted-foreground"
            }
          `}>
            {step > stepNumber ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              stepNumber
            )}
            {step === stepNumber && (
              <div className="absolute inset-0 rounded-full bg-primary/20 animate-pulse" />
            )}
          </div>
          {stepNumber < 3 && (
            <div className={`
              w-12 h-0.5 mx-2 transition-colors duration-200
              ${step > stepNumber ? "bg-primary" : "bg-muted"}
            `} />
          )}
        </div>
      ))}
    </div>
  );

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-chart-1 mb-4">
          <Wallet className="h-8 w-8 text-white" />
        </div>
        <h3 className="text-heading-md mb-2">Portfolio Basics</h3>
        <p className="text-body text-muted-foreground">Let&apos;s start with the fundamental information</p>
      </div>

      {/* Portfolio Name */}
      <div className="space-y-2">
        <Label htmlFor="name" className="flex items-center gap-2 text-label text-foreground/90">
          <Wallet className="h-4 w-4" />
          Portfolio Name
        </Label>
        <Input
          id="name"
          placeholder="Enter a memorable name..."
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className="h-12 text-body bg-background/50 backdrop-blur-sm border-white/10 focus:border-primary/50 transition-smooth focus-ring"
        />
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description" className="text-label text-foreground/90">Description (Optional)</Label>
        <Textarea
          id="description"
          placeholder="Describe your trading strategy, goals, or market focus..."
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={3}
          className="resize-none bg-background/50 backdrop-blur-sm border-white/10 focus:border-primary/50 transition-smooth focus-ring"
        />
      </div>

      {/* Currency & Timezone */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-label text-foreground/90">
            <DollarSign className="h-4 w-4" />
            Currency
          </Label>
          <Select
            value={formData.currency}
            onValueChange={(value) => setFormData({ ...formData, currency: value })}
          >
            <SelectTrigger className="h-12 bg-background/50 backdrop-blur-sm border-white/10 focus:border-primary/50 transition-smooth focus-ring">
              <div className="flex items-center gap-2">
                <span className="text-lg">{selectedCurrency.flag}</span>
                <SelectValue />
              </div>
            </SelectTrigger>
            <SelectContent>
              {CURRENCIES.map((currency) => (
                <SelectItem key={currency.code} value={currency.code}>
                  <div className="flex items-center gap-2">
                    <span>{currency.flag}</span>
                    <span>{currency.code} ({currency.symbol})</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-label text-foreground/90">
            <Clock className="h-4 w-4" />
            Timezone
          </Label>
          <Select
            value={formData.timezone}
            onValueChange={(value) => setFormData({ ...formData, timezone: value })}
          >
            <SelectTrigger className="h-12 bg-background/50 backdrop-blur-sm border-white/10 focus:border-primary/50 transition-smooth focus-ring">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-60">
              {Object.entries(COMMON_TIMEZONES).map(([offset, description]) => (
                <SelectItem key={offset} value={offset}>
                  {`UTC${offset} - ${description}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Initial Balance */}
      <div className="space-y-2">
        <Label htmlFor="balance" className="flex items-center gap-2 text-label text-foreground/90">
          <DollarSign className="h-4 w-4" />
          Initial Balance
        </Label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
            {selectedCurrency.symbol}
          </span>
          <Input
            id="balance"
            type="number"
            placeholder="10000"
            value={formData.initialBalance}
            onChange={(e) => setFormData({ ...formData, initialBalance: e.target.value })}
            className="h-12 pl-8 text-body font-medium bg-background/50 backdrop-blur-sm border-white/10 focus:border-primary/50 transition-smooth focus-ring"
          />
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-chart-2 to-chart-3 mb-4">
          <Building2 className="h-8 w-8 text-white" />
        </div>
        <h3 className="text-heading-md mb-2">Broker Selection</h3>
        <p className="text-body text-muted-foreground">Choose your trading platform</p>
      </div>

      {/* Broker Selection */}
      <div className="space-y-4">
        <Label className="flex items-center gap-2 text-label text-foreground/90">
          <Building2 className="h-4 w-4" />
          Select Broker
        </Label>
        
        {/* Popular Brokers */}
        <div className="space-y-3">
          <div className="text-caption font-medium text-muted-foreground uppercase tracking-wide mb-2">Popular Choices</div>
          <div className="grid gap-3">
            {TOP_BROKERS.filter(broker => broker.popular).map((broker) => (
              <Card 
                key={broker.id}
                className={`cursor-pointer transition-smooth hover:shadow-lg bg-gradient-to-br from-background/50 via-background/30 to-background/50 backdrop-blur-sm border-white/10 focus-ring ${
                  formData.broker === broker.id
                    ? "ring-2 ring-primary/50 border-primary/30 shadow-primary/20"
                    : "hover:border-primary/30 hover:shadow-primary/10"
                }`}
                onClick={() => handleBrokerSelect(broker.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="text-2xl">{broker.logo}</div>
                      <div>
                        <div className="font-semibold flex items-center gap-2">
                          {broker.name}
                          {broker.popular && <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />}
                        </div>
                        <div className="flex items-center gap-2 text-caption text-muted-foreground/70">
                          <span>⭐ {broker.rating}</span>
                          <Separator orientation="vertical" className="h-3" />
                          <span>{broker.features[0]}</span>
                        </div>
                      </div>
                    </div>
                    {formData.broker === broker.id && (
                      <CheckCircle2 className="h-5 w-5 text-primary" />
                    )}
                  </div>
                  <div className="flex gap-1 mt-3">
                    {broker.features.map((feature) => (
                      <Badge key={feature} variant="secondary" className="text-caption bg-white/10 border-white/20">
                        {feature}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Other Brokers */}
        <div className="space-y-3">
          <div className="text-caption font-medium text-muted-foreground uppercase tracking-wide mb-2">Other Options</div>
          <div className="grid gap-2">
            {TOP_BROKERS.filter(broker => !broker.popular).map((broker) => (
              <div 
                key={broker.id}
                className={`flex items-center justify-between p-3 rounded-lg border border-white/10 cursor-pointer transition-smooth hover:bg-white/5 bg-background/30 backdrop-blur-sm focus-ring ${
                  formData.broker === broker.id
                    ? "ring-1 ring-primary/50 bg-primary/10 border-primary/30"
                    : "hover:border-primary/20"
                }`}
                onClick={() => handleBrokerSelect(broker.id)}
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">{broker.logo}</span>
                  <div>
                    <span className="font-medium">{broker.name}</span>
                    <span className="text-caption text-muted-foreground/70 ml-2">⭐ {broker.rating}</span>
                  </div>
                </div>
                {formData.broker === broker.id && (
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Custom Broker */}
        <div className="space-y-3">
          <Separator className="bg-white/10" />
          {!showCustomBroker ? (
            <Button
              variant="outline"
              onClick={() => setShowCustomBroker(true)}
              className="w-full h-10 border-dashed border-border hover:bg-accent"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Custom Broker
            </Button>
          ) : (
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter broker name..."
                  value={customBroker}
                  onChange={(e) => setCustomBroker(e.target.value)}
                  className="h-10 bg-background/50 backdrop-blur-sm border-white/10 focus:border-primary/50 transition-smooth focus-ring"
                />
                <Button onClick={handleCustomBroker} size="sm" className="bg-primary/90 hover:bg-primary transition-smooth focus-ring">
                  Add
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowCustomBroker(false)} 
                  size="sm"
                  className="border-white/20 hover:bg-white/5 transition-smooth focus-ring"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-chart-4 to-chart-5 mb-4">
          <Settings className="h-8 w-8 text-white" />
        </div>
        <h3 className="text-heading-md mb-2">Risk & Leverage</h3>
        <p className="text-body text-muted-foreground">Configure your trading parameters</p>
      </div>

      {/* Leverage Setting */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="flex items-center gap-2 text-label">
            <Zap className="h-4 w-4" />
            Leverage
          </Label>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono">
              {formData.leverage}x
            </Badge>
            <Badge variant={formData.leverage > 50 ? "destructive" : formData.leverage > 10 ? "secondary" : "default"}>
              {formData.leverage > 50 ? "High Risk" : formData.leverage > 10 ? "Medium Risk" : "Low Risk"}
            </Badge>
          </div>
        </div>
        
        <Card className="p-4 bg-gradient-to-r from-background to-accent/20">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="leverage-input" className="text-caption text-muted-foreground">Custom Leverage</Label>
                <Input
                  id="leverage-input"
                  type="number"
                  min="1"
                  max={formData.maxLeverage}
                  value={formData.leverage}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    leverage: Math.min(Math.max(1, parseInt(e.target.value) || 1), formData.maxLeverage)
                  })}
                  className="h-10 text-center font-mono font-bold"
                />
              </div>
              <div>
                <Label htmlFor="max-leverage" className="text-caption text-muted-foreground">Max Allowed</Label>
                <Input
                  id="max-leverage"
                  type="number"
                  min="1"
                  max="1000"
                  value={formData.maxLeverage}
                  onChange={(e) => {
                    const maxLev = Math.max(1, parseInt(e.target.value) || 100);
                    setFormData({ 
                      ...formData, 
                      maxLeverage: maxLev,
                      leverage: Math.min(formData.leverage, maxLev)
                    });
                  }}
                  className="h-10 text-center font-mono"
                />
              </div>
            </div>
            
            {/* Quick Leverage Buttons */}
            <div className="flex flex-wrap gap-2">
              <Label className="text-caption text-muted-foreground w-full mb-1">Quick Select:</Label>
              {[1, 5, 10, 25, 50, 100, 200, 500].filter(lev => lev <= formData.maxLeverage).map((leverage) => (
                <Button
                  key={leverage}
                  variant={formData.leverage === leverage ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFormData({ ...formData, leverage })}
                  className="h-8 px-3 text-caption font-mono"
                >
                  {leverage}x
                </Button>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Risk Per Trade */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="flex items-center gap-2 text-label">
            <Shield className="h-4 w-4" />
            Risk Per Trade
          </Label>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono">
              {formData.riskPercentage}%
            </Badge>
            <Badge variant={formData.riskPercentage > 5 ? "destructive" : formData.riskPercentage > 2 ? "secondary" : "default"}>
              {formData.riskPercentage > 5 ? "Aggressive" : formData.riskPercentage > 2 ? "Moderate" : "Conservative"}
            </Badge>
          </div>
        </div>

        <Card className="p-4 bg-gradient-to-r from-background to-accent/20">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="risk-input" className="text-caption text-muted-foreground">Risk Percentage</Label>
                <div className="relative">
                  <Input
                    id="risk-input"
                    type="number"
                    min="0.1"
                    max={formData.maxRisk}
                    step="0.1"
                    value={formData.riskPercentage}
                    onChange={(e) => setFormData({ 
                      ...formData, 
                      riskPercentage: Math.min(Math.max(0.1, parseFloat(e.target.value) || 0.1), formData.maxRisk)
                    })}
                    className="h-10 text-center font-mono font-bold pr-8"
                  />
                  <Percent className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                </div>
              </div>
              <div>
                <Label htmlFor="max-risk" className="text-caption text-muted-foreground">Max Risk Allowed</Label>
                <div className="relative">
                  <Input
                    id="max-risk"
                    type="number"
                    min="0.1"
                    max="50"
                    step="0.1"
                    value={formData.maxRisk}
                    onChange={(e) => {
                      const maxRisk = Math.max(0.1, parseFloat(e.target.value) || 10);
                      setFormData({ 
                        ...formData, 
                        maxRisk: maxRisk,
                        riskPercentage: Math.min(formData.riskPercentage, maxRisk)
                      });
                    }}
                    className="h-10 text-center font-mono pr-8"
                  />
                  <Percent className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            </div>

            {/* Quick Risk Buttons */}
            <div className="flex flex-wrap gap-2">
              <Label className="text-caption text-muted-foreground w-full mb-1">Quick Select:</Label>
              {[0.5, 1, 2, 3, 5, 10].filter(risk => risk <= formData.maxRisk).map((risk) => (
                <Button
                  key={risk}
                  variant={formData.riskPercentage === risk ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFormData({ ...formData, riskPercentage: risk })}
                  className="h-8 px-3 text-caption font-mono"
                >
                  {risk}%
                </Button>
              ))}
            </div>

            {/* Risk Calculation */}
            <div className="bg-muted/50 rounded-lg p-3 space-y-2">
              <div className="text-caption font-medium text-muted-foreground">Risk Calculation</div>
              <div className="grid grid-cols-2 gap-4 text-label">
                <div>
                  <span className="text-muted-foreground">Risk Amount:</span>
                  <div className="font-mono font-bold">
                    {selectedCurrency.symbol}{((parseFloat(formData.initialBalance) || 0) * formData.riskPercentage / 100).toFixed(2)}
                  </div>
                </div>
                <div>
                  <span className="text-muted-foreground">With {formData.leverage}x Leverage:</span>
                  <div className="font-mono font-bold text-primary">
                    {selectedCurrency.symbol}{((parseFloat(formData.initialBalance) || 0) * formData.riskPercentage / 100 * formData.leverage).toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto bg-card border border-border shadow-lg">
        <DialogHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Create Portfolio
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                Step {step} of 3 - {step === 1 ? "Basic Information" : step === 2 ? "Broker Selection" : "Risk Management"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-6">
          {renderStepIndicator()}
          
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
        </div>

        {/* Navigation Footer */}
        <div className="flex items-center justify-between pt-6 border-t border-white/10 bg-gradient-to-r from-background/50 to-background/30 backdrop-blur-sm rounded-lg p-4 -mx-2 space-component">
          <div className="flex items-center gap-2">
            {step > 1 && (
              <Button variant="outline" onClick={handleBack} className="border-white/20 hover:bg-white/5 transition-smooth focus-ring">
                Back
              </Button>
            )}
          </div>
          
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={onClose} className="hover:bg-white/5 transition-smooth focus-ring">
              Cancel
            </Button>
            
            {step < 3 ? (
              <Button 
                onClick={handleNext}
                disabled={!formData.name.trim() || (step === 2 && !formData.broker)}
                className="min-w-[100px] bg-gradient-to-r from-primary to-chart-1 hover:from-primary/90 hover:to-chart-1/90 shadow-lg hover:shadow-xl transition-smooth focus-ring relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                Next Step
              </Button>
            ) : (
              <Button 
                onClick={handleCreate}
                disabled={isCreating || !formData.name.trim()}
                className="min-w-[120px] bg-gradient-to-r from-primary to-chart-1 hover:from-primary/90 hover:to-chart-1/90 shadow-lg hover:shadow-xl transition-smooth focus-ring relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                {isCreating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Create Portfolio
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}