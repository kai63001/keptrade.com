"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Wallet, TrendingUp, Shield, Sparkles, Star, CheckCircle } from "lucide-react";
import Link from "next/link";

// Detect user's timezone offset
function detectTimezoneOffset(): string {
  const offset = new Date().getTimezoneOffset();
  const hours = Math.floor(Math.abs(offset) / 60);
  const minutes = Math.abs(offset) % 60;
  const sign = offset <= 0 ? '+' : '-';
  return `UTC${sign}${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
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

export default function CreatePortfolioPage() {
  const { user } = useUser();
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [step, setStep] = useState(1);
  const [customBroker, setCustomBroker] = useState("");
  const [showCustomBroker, setShowCustomBroker] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "My Trading Portfolio",
    description: "",
    currency: "USD",
    timezone: detectTimezoneOffset(),
    initialBalance: "10000",
    broker: "demo",
    leverage: 10,
    maxLeverage: 500,
    riskPercentage: 2.0,
    maxRisk: 10.0,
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
      
      // Redirect to dashboard after successful creation
      router.push('/dashboard');
    } catch (error) {
      console.error("Error creating portfolio:", error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="min-h-screen">
      <div className="container max-w-4xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
        </div>

        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-primary to-chart-1 bg-clip-text text-transparent">
            Create Your First Portfolio
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Set up your trading portfolio to start tracking your performance and managing your trades professionally.
          </p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center space-x-4">
            {[1, 2, 3].map((stepNumber) => (
              <div key={stepNumber} className="flex items-center">
                <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                  step >= stepNumber 
                    ? 'bg-primary border-primary text-primary-foreground' 
                    : 'border-muted-foreground text-muted-foreground'
                }`}>
                  {step > stepNumber ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : (
                    stepNumber
                  )}
                </div>
                {stepNumber < 3 && (
                  <div className={`w-12 h-0.5 mx-2 ${
                    step > stepNumber ? 'bg-primary' : 'bg-muted-foreground/30'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <Card className="max-w-2xl mx-auto">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">
              {step === 1 && "Portfolio Details"}
              {step === 2 && "Broker Selection"}
              {step === 3 && "Risk Management"}
            </CardTitle>
            <CardDescription>
              {step === 1 && "Let's start with the fundamental information"}
              {step === 2 && "Choose your preferred trading broker"}
              {step === 3 && "Configure your risk parameters"}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Step 1: Portfolio Details */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name" className="flex items-center gap-2">
                    <Wallet className="h-4 w-4" />
                    Portfolio Name
                  </Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="My Trading Portfolio"
                    className="text-base"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe your trading strategy or goals..."
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Base Currency</Label>
                    <Select value={formData.currency} onValueChange={(value) => setFormData({ ...formData, currency: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CURRENCIES.map((currency) => (
                          <SelectItem key={currency.code} value={currency.code}>
                            <div className="flex items-center gap-2">
                              <span>{currency.flag}</span>
                              <span>{currency.code}</span>
                              <span className="text-muted-foreground">({currency.symbol})</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="initialBalance">Initial Balance</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                        {selectedCurrency.symbol}
                      </span>
                      <Input
                        id="initialBalance"
                        type="number"
                        value={formData.initialBalance}
                        onChange={(e) => setFormData({ ...formData, initialBalance: e.target.value })}
                        className="pl-8"
                        min="0"
                        step="100"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Broker Selection */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Popular Brokers</div>
                  <div className="grid gap-3">
                    {TOP_BROKERS.filter(broker => broker.popular).map((broker) => (
                      <Card 
                        key={broker.id}
                        className={`cursor-pointer transition-all hover:shadow-md ${
                          formData.broker === broker.id 
                            ? 'ring-2 ring-primary bg-primary/5' 
                            : 'hover:bg-accent/50'
                        }`}
                        onClick={() => handleBrokerSelect(broker.id)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="text-2xl">{broker.logo}</div>
                              <div>
                                <div className="font-semibold">{broker.name}</div>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <div className="flex items-center gap-1">
                                    <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                                    <span>{broker.rating}</span>
                                  </div>
                                  <span>•</span>
                                  <div className="flex gap-1">
                                    {broker.features.slice(0, 2).map((feature, idx) => (
                                      <Badge key={idx} variant="secondary" className="text-xs">
                                        {feature}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                            {formData.broker === broker.id && (
                              <CheckCircle className="h-5 w-5 text-primary" />
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <div className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Other Options</div>
                  <div className="grid gap-2">
                    {TOP_BROKERS.filter(broker => !broker.popular).map((broker) => (
                      <div 
                        key={broker.id}
                        className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all hover:bg-accent/50 ${
                          formData.broker === broker.id ? 'ring-2 ring-primary bg-primary/5' : ''
                        }`}
                        onClick={() => handleBrokerSelect(broker.id)}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-lg">{broker.logo}</span>
                          <div>
                            <div className="font-medium">{broker.name}</div>
                            <div className="text-sm text-muted-foreground flex items-center gap-1">
                              <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                              <span>{broker.rating}</span>
                            </div>
                          </div>
                        </div>
                        {formData.broker === broker.id && (
                          <CheckCircle className="h-4 w-4 text-primary" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Risk Management */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-3">
                    <Label className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4" />
                      Maximum Leverage: {formData.leverage}:1
                    </Label>
                    <Slider
                      value={[formData.leverage]}
                      onValueChange={(value) => setFormData({ ...formData, leverage: value[0] })}
                      max={formData.maxLeverage}
                      min={1}
                      step={1}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>1:1 (Conservative)</span>
                      <span>{formData.maxLeverage}:1 (Aggressive)</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label className="flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      Risk Per Trade: {formData.riskPercentage}%
                    </Label>
                    <Slider
                      value={[formData.riskPercentage]}
                      onValueChange={(value) => setFormData({ ...formData, riskPercentage: value[0] })}
                      max={formData.maxRisk}
                      min={0.1}
                      step={0.1}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>0.1% (Very Conservative)</span>
                      <span>{formData.maxRisk}% (High Risk)</span>
                    </div>
                  </div>
                </div>

                <Card className="bg-muted/30 border-primary/20">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                        <Shield className="h-4 w-4 text-primary" />
                      </div>
                      <div className="space-y-1">
                        <div className="font-medium text-sm">Risk Management Summary</div>
                        <div className="text-sm text-muted-foreground">
                          With {formData.riskPercentage}% risk per trade and {formData.leverage}:1 leverage, 
                          you&apos;ll risk ${((parseFloat(formData.initialBalance) * formData.riskPercentage) / 100).toFixed(2)} 
                          per trade on your ${parseFloat(formData.initialBalance).toLocaleString()} portfolio.
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between pt-6">
              <Button 
                variant="outline" 
                onClick={handleBack}
                disabled={step === 1}
                className="min-w-[100px]"
              >
                Back
              </Button>
              
              {step < 3 ? (
                <Button 
                  onClick={handleNext}
                  disabled={!formData.name.trim() || (step === 2 && !formData.broker)}
                  className="min-w-[100px] bg-gradient-to-r from-primary to-chart-1 hover:from-primary/90 hover:to-chart-1/90"
                >
                  Next Step
                </Button>
              ) : (
                <Button 
                  onClick={handleCreate}
                  disabled={isCreating || !formData.name.trim()}
                  className="min-w-[120px] bg-gradient-to-r from-primary to-chart-1 hover:from-primary/90 hover:to-chart-1/90"
                >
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
          </CardContent>
        </Card>
      </div>
    </div>
  );
}