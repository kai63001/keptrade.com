"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { usePortfolio } from "@/contexts/portfolio-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Wallet, TrendingUp, Shield, Sparkles, Star, CheckCircle, Clock, Target, AlertTriangle, BarChart3, Plus, X } from "lucide-react";
import Link from "next/link";

// Detect user's timezone with proper formatting
function detectTimezone(): string {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const offset = new Date().getTimezoneOffset();
  const hours = Math.floor(Math.abs(offset) / 60);
  const minutes = Math.abs(offset) % 60;
  const sign = offset <= 0 ? '+' : '-';
  return `${sign}${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

// Trader types with descriptions
const TRADER_TYPES = [
  {
    id: "day_trade",
    name: "Day Trading",
    description: "Buy and sell within the same trading day",
    icon: "⚡",
    color: "bg-orange-100 text-orange-800 border-orange-200"
  },
  {
    id: "swing_trade",
    name: "Swing Trading",
    description: "Hold positions for days to weeks",
    icon: "📈",
    color: "bg-blue-100 text-blue-800 border-blue-200"
  },
  {
    id: "position_trade",
    name: "Position Trading",
    description: "Long-term positions for weeks to months",
    icon: "🎯",
    color: "bg-green-100 text-green-800 border-green-200"
  },
  {
    id: "scalping",
    name: "Scalping",
    description: "Very short-term trades for quick profits",
    icon: "⚡",
    color: "bg-red-100 text-red-800 border-red-200"
  },
  {
    id: "algorithmic",
    name: "Algorithmic",
    description: "Automated trading strategies",
    icon: "🤖",
    color: "bg-purple-100 text-purple-800 border-purple-200"
  }
];

// Top-tier brokers with ratings and features
const TOP_BROKERS = [
  {
    id: "binance",
    name: "Binance",
    logo: "🟡",
    rating: 4.8,
    type: "Crypto",
    features: ["Low Fees", "High Liquidity", "Futures"],
    popular: true
  },
  {
    id: "bybit",
    name: "Bybit",
    logo: "🟠",
    rating: 4.7,
    type: "Crypto",
    features: ["Advanced Trading", "Derivatives", "Copy Trading"],
    popular: true
  },
  {
    id: "okx",
    name: "OKX",
    logo: "🔵",
    rating: 4.6,
    type: "Crypto",
    features: ["Spot & Futures", "DeFi", "NFT"],
    popular: false
  },
  {
    id: "kraken",
    name: "Kraken",
    logo: "🟣",
    rating: 4.5,
    type: "Crypto",
    features: ["Regulated", "Security", "Staking"],
    popular: false
  },
  {
    id: "coinbase",
    name: "Coinbase Pro",
    logo: "🔷",
    rating: 4.3,
    type: "Crypto",
    features: ["US Regulated", "Easy UI", "Insurance"],
    popular: false
  },
  {
    id: "metatrader4",
    name: "MetaTrader 4",
    logo: "📈",
    rating: 4.6,
    type: "Forex",
    features: ["Expert Advisors", "Technical Analysis", "Mobile Trading"],
    popular: true
  },
  {
    id: "metatrader5",
    name: "MetaTrader 5",
    logo: "📊",
    rating: 4.7,
    type: "Forex",
    features: ["Multi-Asset", "Advanced Charts", "Copy Trading"],
    popular: true
  },
  {
    id: "fxpro",
    name: "FxPro",
    logo: "💼",
    rating: 4.4,
    type: "Forex",
    features: ["Regulated", "Low Spreads", "Multiple Platforms"],
    popular: false
  },
  {
    id: "ig",
    name: "IG Markets",
    logo: "🏛️",
    rating: 4.5,
    type: "Forex",
    features: ["CFDs", "Spread Betting", "Research Tools"],
    popular: false
  },
  {
    id: "demo",
    name: "Demo Account",
    logo: "🎯",
    rating: 5.0,
    type: "Demo",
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
  const { refreshPortfolios } = usePortfolio();
  const [isCreating, setIsCreating] = useState(false);
  const [step, setStep] = useState(1);
  const [customBroker, setCustomBroker] = useState("");
  const [showCustomBroker, setShowCustomBroker] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "My Trading Portfolio",
    description: "",
    currency: "USD",
    timezone: detectTimezone(),
    initialBalance: "10000",
    broker: "demo",
    leverage: 0, // 0 = no leverage
    riskPercentage: 2.0,
    traderTypes: [] as string[],
    // Risk parameters (optional)
    profitTargetPerDay: "",
    maxLossPerDay: "",
    maxEntriesPerDay: "",
    enableProfitTarget: false,
    enableMaxLoss: false,
    enableMaxEntries: false,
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
      setCustomBroker(""); // Clear the input field
      setShowCustomBroker(false);
    }
  };

  const handleTraderTypeToggle = (typeId: string) => {
    const currentTypes = formData.traderTypes;
    if (currentTypes.includes(typeId)) {
      setFormData({
        ...formData,
        traderTypes: currentTypes.filter(t => t !== typeId)
      });
    } else {
      setFormData({
        ...formData,
        traderTypes: [...currentTypes, typeId]
      });
    }
  };

  const handleNext = () => {
    if (step < 4) setStep(step + 1);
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
        traderTypes: JSON.stringify(formData.traderTypes),
        profitTargetPerDay: formData.enableProfitTarget && formData.profitTargetPerDay ? formData.profitTargetPerDay : null,
        maxLossPerDay: formData.enableMaxLoss && formData.maxLossPerDay ? formData.maxLossPerDay : null,
        maxEntriesPerDay: formData.enableMaxEntries && formData.maxEntriesPerDay ? parseInt(formData.maxEntriesPerDay) : null,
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
      
      // Refresh portfolios list to include the new portfolio
      await refreshPortfolios();
      
      // Redirect to dashboard after successful creation
      router.push('/dashboard');
    } catch (error) {
      console.error("Error creating portfolio:", error);
    } finally {
      setIsCreating(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {[1, 2, 3, 4].map((stepNum) => (
        <div key={stepNum} className="flex items-center">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
            stepNum === step 
              ? "bg-primary text-primary-foreground" 
              : stepNum < step 
                ? "bg-green-500 text-white" 
                : "bg-muted text-muted-foreground"
          }`}>
            {stepNum < step ? <CheckCircle className="h-4 w-4" /> : stepNum}
          </div>
          {stepNum < 4 && (
            <div className={`w-12 h-0.5 mx-2 ${
              stepNum < step ? "bg-green-500" : "bg-muted"
            }`} />
          )}
        </div>
      ))}
    </div>
  );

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
            Create Your Trading Portfolio
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Set up your professional trading portfolio with advanced risk management and timezone-aware features
          </p>
        </div>

        {renderStepIndicator()}

        <Card className="border-0 shadow-xl bg-card/50 backdrop-blur-sm">
          <CardContent className="p-8">
            {/* Step 1: Basic Information */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <Wallet className="h-12 w-12 mx-auto mb-4 text-primary" />
                  <h2 className="text-2xl font-semibold mb-2">Portfolio Basics</h2>
                  <p className="text-muted-foreground">Let&apos;s start with the fundamental details of your portfolio</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="name">Portfolio Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="My Trading Portfolio"
                      className="text-lg"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="currency">Base Currency *</Label>
                    <Select value={formData.currency} onValueChange={(value) => setFormData({ ...formData, currency: value })}>
                      <SelectTrigger className="text-lg">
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
                    <Label htmlFor="initialBalance">Initial Balance *</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                        {selectedCurrency.symbol}
                      </span>
                      <Input
                        id="initialBalance"
                        type="number"
                        value={formData.initialBalance}
                        onChange={(e) => setFormData({ ...formData, initialBalance: e.target.value })}
                        placeholder="10000"
                        className="pl-8 text-lg"
                        min="0"
                        step="0.01"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="timezone">Timezone *</Label>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <Input
                        id="timezone"
                        value={`UTC${formData.timezone}`}
                        onChange={(e) => setFormData({ ...formData, timezone: e.target.value.replace('UTC', '') })}
                        placeholder="+00:00"
                        className="text-lg"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">Auto-detected from your system</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe your trading strategy, goals, or any notes about this portfolio..."
                    rows={3}
                    className="resize-none"
                  />
                </div>

                <div className="flex justify-end">
                  <Button onClick={handleNext} size="lg" className="px-8">
                    Next: Broker & Leverage
                    <TrendingUp className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* Step 2: Broker & Leverage */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <TrendingUp className="h-12 w-12 mx-auto mb-4 text-primary" />
                  <h2 className="text-2xl font-semibold mb-2">Broker & Leverage</h2>
                  <p className="text-muted-foreground">Choose your trading platform and leverage settings</p>
                </div>

                <div className="space-y-6">
                  <div>
                    <Label className="text-base font-medium mb-6 block">Select Your Broker</Label>
                    
                    <Tabs defaultValue="forex" className="w-full">
                      <TabsList className="grid w-full grid-cols-4 mb-6">
                        <TabsTrigger value="forex" className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                          Forex
                        </TabsTrigger>
                        <TabsTrigger value="crypto" className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                          Crypto
                        </TabsTrigger>
                        <TabsTrigger value="demo" className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-green-500"></span>
                          Demo
                        </TabsTrigger>
                        <TabsTrigger value="custom" className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-gray-500"></span>
                          Custom
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="forex" className="space-y-3">
                        {TOP_BROKERS.filter(broker => broker.type === 'Forex').map((broker) => (
                          <Card
                            key={broker.id}
                            className={`cursor-pointer transition-all hover:shadow-md ${
                              formData.broker === broker.id
                                ? "ring-2 ring-primary bg-primary/5 border-primary/20"
                                : "hover:bg-muted/30 border-border/50"
                            }`}
                            onClick={() => handleBrokerSelect(broker.id)}
                          >
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className="flex items-center gap-3">
                                    <span className="text-2xl">{broker.logo}</span>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <h3 className="font-semibold text-base">{broker.name}</h3>
                                        {broker.popular && (
                                          <Badge variant="default" className="text-xs px-2 py-0.5">Popular</Badge>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-1 mt-1">
                                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                                        <span className="text-sm text-muted-foreground">{broker.rating}</span>
                                        <span className="text-xs text-muted-foreground ml-2">• Forex & CFDs</span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {broker.features.slice(0, 3).map((feature) => (
                                      <Badge key={feature} variant="outline" className="text-xs px-2 py-1">
                                        {feature}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                                <div className="flex items-center">
                                  {formData.broker === broker.id && (
                                    <CheckCircle className="h-5 w-5 text-primary" />
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </TabsContent>

                      <TabsContent value="crypto" className="space-y-3">
                        {TOP_BROKERS.filter(broker => broker.type === 'Crypto').map((broker) => (
                          <Card
                            key={broker.id}
                            className={`cursor-pointer transition-all hover:shadow-md ${
                              formData.broker === broker.id
                                ? "ring-2 ring-primary bg-primary/5 border-primary/20"
                                : "hover:bg-muted/30 border-border/50"
                            }`}
                            onClick={() => handleBrokerSelect(broker.id)}
                          >
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className="flex items-center gap-3">
                                    <span className="text-2xl">{broker.logo}</span>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <h3 className="font-semibold text-base">{broker.name}</h3>
                                        {broker.popular && (
                                          <Badge variant="default" className="text-xs px-2 py-0.5">Popular</Badge>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-1 mt-1">
                                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                                        <span className="text-sm text-muted-foreground">{broker.rating}</span>
                                        <span className="text-xs text-muted-foreground ml-2">• Cryptocurrency</span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {broker.features.slice(0, 3).map((feature) => (
                                      <Badge key={feature} variant="outline" className="text-xs px-2 py-1">
                                        {feature}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                                <div className="flex items-center">
                                  {formData.broker === broker.id && (
                                    <CheckCircle className="h-5 w-5 text-primary" />
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </TabsContent>

                      <TabsContent value="demo" className="space-y-3">
                        {TOP_BROKERS.filter(broker => broker.type === 'Demo').map((broker) => (
                          <Card
                            key={broker.id}
                            className={`cursor-pointer transition-all hover:shadow-md ${
                              formData.broker === broker.id
                                ? "ring-2 ring-primary bg-primary/5 border-primary/20"
                                : "hover:bg-muted/30 border-border/50"
                            }`}
                            onClick={() => handleBrokerSelect(broker.id)}
                          >
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className="flex items-center gap-3">
                                    <span className="text-2xl">{broker.logo}</span>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <h3 className="font-semibold text-base">{broker.name}</h3>
                                        {broker.popular && (
                                          <Badge variant="default" className="text-xs px-2 py-0.5">Recommended</Badge>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-1 mt-1">
                                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                                        <span className="text-sm text-muted-foreground">{broker.rating}</span>
                                        <span className="text-xs text-muted-foreground ml-2">• Practice Trading</span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {broker.features.slice(0, 3).map((feature) => (
                                      <Badge key={feature} variant="outline" className="text-xs px-2 py-1">
                                        {feature}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                                <div className="flex items-center">
                                  {formData.broker === broker.id && (
                                    <CheckCircle className="h-5 w-5 text-primary" />
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </TabsContent>

                      <TabsContent value="custom" className="space-y-3">
                        {/* Show selected custom broker if one exists */}
                        {formData.broker && !TOP_BROKERS.find(b => b.id === formData.broker) && (
                          <Card className="ring-2 ring-primary bg-primary/5 border-primary/20">
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  <div className="flex items-center gap-3">
                                    <span className="text-2xl">🏢</span>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <h3 className="font-semibold text-base">{formData.broker}</h3>
                                        <Badge variant="default" className="text-xs px-2 py-0.5">Custom</Badge>
                                      </div>
                                      <div className="flex items-center gap-1 mt-1">
                                        <span className="text-xs text-muted-foreground">• Custom Broker</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <CheckCircle className="h-5 w-5 text-primary" />
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => {
                                      setFormData({ ...formData, broker: "demo" });
                                      setShowCustomBroker(false);
                                    }}
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        )}
                        
                        {/* Add custom broker card */}
                        <Card
                          className={`cursor-pointer transition-all hover:shadow-md border-dashed ${
                            showCustomBroker ? "ring-2 ring-primary bg-primary/5 border-primary/20" : "hover:bg-muted/30 border-border/50"
                          }`}
                          onClick={() => setShowCustomBroker(true)}
                        >
                          <CardContent className="p-6">
                            <div className="flex flex-col items-center text-center gap-3">
                              <Plus className="h-8 w-8 text-muted-foreground" />
                              <div>
                                <p className="text-base font-medium">Add Custom Broker</p>
                                <p className="text-sm text-muted-foreground">Use your own trading platform or broker not listed above</p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </TabsContent>
                    </Tabs>

                    {showCustomBroker && (
                      <div className="mt-4 p-4 border rounded-lg bg-muted/20">
                        <Label htmlFor="customBroker">Custom Broker Name</Label>
                        <div className="flex gap-2 mt-2">
                          <Input
                            id="customBroker"
                            value={customBroker}
                            onChange={(e) => setCustomBroker(e.target.value)}
                            placeholder="Enter broker name (e.g., Interactive Brokers, TD Ameritrade)"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleCustomBroker();
                              }
                              if (e.key === 'Escape') {
                                setShowCustomBroker(false);
                                setCustomBroker("");
                              }
                            }}
                            autoFocus
                          />
                          <Button 
                            onClick={handleCustomBroker} 
                            size="sm"
                            disabled={!customBroker.trim()}
                          >
                            Add
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => {
                              setShowCustomBroker(false);
                              setCustomBroker("");
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                          Press Enter to add, Escape to cancel
                        </p>
                      </div>
                    )}
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <Label className="text-base font-medium">Leverage Settings</Label>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <h4 className="font-medium">No Leverage (Recommended)</h4>
                          <p className="text-sm text-muted-foreground">Trade with your own capital only</p>
                        </div>
                        <Switch
                          checked={formData.leverage === 0}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setFormData({ ...formData, leverage: 0 });
                            }
                          }}
                        />
                      </div>
                      
                      {formData.leverage !== 0 && (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <Label>Leverage Amount</Label>
                              <Badge variant="outline">{formData.leverage}x</Badge>
                            </div>
                            <Slider
                              value={[formData.leverage]}
                              onValueChange={(value) => setFormData({ ...formData, leverage: value[0] })}
                              max={500}
                              min={1}
                              step={1}
                              className="w-full"
                            />
                            <div className="flex justify-between text-xs text-muted-foreground">
                              <span>1x</span>
                              <span>500x</span>
                            </div>
                          </div>
                          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                            <div className="flex items-center gap-2">
                              <AlertTriangle className="h-4 w-4 text-yellow-600" />
                              <p className="text-sm text-yellow-800">
                                <strong>Warning:</strong> Higher leverage increases both potential profits and losses.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setFormData({ ...formData, leverage: formData.leverage === 0 ? 10 : 0 })}
                      >
                        {formData.leverage === 0 ? "Enable Leverage" : "Disable Leverage"}
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between">
                  <Button variant="outline" onClick={handleBack} size="lg" className="px-8">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                  </Button>
                  <Button onClick={handleNext} size="lg" className="px-8">
                    Next: Trading Style
                    <BarChart3 className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Trading Style */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 text-primary" />
                  <h2 className="text-2xl font-semibold mb-2">Trading Style</h2>
                  <p className="text-muted-foreground">Select your trading approaches (you can choose multiple)</p>
                </div>

                <div className="space-y-6">
                  <div>
                    <Label className="text-base font-medium mb-4 block">Trader Types</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {TRADER_TYPES.map((type) => (
                        <Card
                          key={type.id}
                          className={`cursor-pointer transition-all hover:shadow-md ${
                            formData.traderTypes.includes(type.id)
                              ? "ring-2 ring-primary bg-primary/5"
                              : "hover:bg-muted/50"
                          }`}
                          onClick={() => handleTraderTypeToggle(type.id)}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start gap-3">
                              <span className="text-2xl">{type.icon}</span>
                              <div className="flex-1">
                                <div className="flex items-center justify-between mb-1">
                                  <h3 className="font-medium">{type.name}</h3>
                                  {formData.traderTypes.includes(type.id) && (
                                    <CheckCircle className="h-4 w-4 text-primary" />
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground">{type.description}</p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                    {formData.traderTypes.length === 0 && (
                      <p className="text-sm text-muted-foreground mt-2">
                        Select at least one trading style to continue
                      </p>
                    )}
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <Label className="text-base font-medium">Risk Management</Label>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Risk Percentage per Trade</Label>
                        <Badge variant="outline">{formData.riskPercentage}%</Badge>
                      </div>
                      <Slider
                        value={[formData.riskPercentage]}
                        onValueChange={(value) => setFormData({ ...formData, riskPercentage: value[0] })}
                        max={10}
                        min={0.1}
                        step={0.1}
                        className="w-full"
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>0.1%</span>
                        <span>10%</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Recommended: 1-3% per trade for conservative risk management
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between">
                  <Button variant="outline" onClick={handleBack} size="lg" className="px-8">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                  </Button>
                  <Button 
                    onClick={handleNext} 
                    size="lg" 
                    className="px-8"
                    disabled={formData.traderTypes.length === 0}
                  >
                    Next: Risk Parameters
                    <Shield className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* Step 4: Risk Parameters */}
            {step === 4 && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <Shield className="h-12 w-12 mx-auto mb-4 text-primary" />
                  <h2 className="text-2xl font-semibold mb-2">Risk Parameters</h2>
                  <p className="text-muted-foreground">Set optional daily limits to protect your capital</p>
                </div>

                <div className="space-y-6">
                  {/* Daily Profit Target */}
                  <div className="p-4 border rounded-lg space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Target className="h-5 w-5 text-green-600" />
                        <div>
                          <h4 className="font-medium">Daily Profit Target</h4>
                          <p className="text-sm text-muted-foreground">Stop trading when you reach this profit</p>
                        </div>
                      </div>
                      <Switch
                        checked={formData.enableProfitTarget}
                        onCheckedChange={(checked) => setFormData({ ...formData, enableProfitTarget: checked })}
                      />
                    </div>
                    {formData.enableProfitTarget && (
                      <div className="space-y-2">
                        <Label htmlFor="profitTarget">Target Amount ({selectedCurrency.symbol})</Label>
                        <Input
                          id="profitTarget"
                          type="number"
                          value={formData.profitTargetPerDay}
                          onChange={(e) => setFormData({ ...formData, profitTargetPerDay: e.target.value })}
                          placeholder="500"
                          min="0"
                          step="0.01"
                        />
                      </div>
                    )}
                  </div>

                  {/* Daily Loss Limit */}
                  <div className="p-4 border rounded-lg space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <AlertTriangle className="h-5 w-5 text-red-600" />
                        <div>
                          <h4 className="font-medium">Daily Loss Limit</h4>
                          <p className="text-sm text-muted-foreground">Stop trading when you reach this loss</p>
                        </div>
                      </div>
                      <Switch
                        checked={formData.enableMaxLoss}
                        onCheckedChange={(checked) => setFormData({ ...formData, enableMaxLoss: checked })}
                      />
                    </div>
                    {formData.enableMaxLoss && (
                      <div className="space-y-2">
                        <Label htmlFor="maxLoss">Maximum Loss ({selectedCurrency.symbol})</Label>
                        <Input
                          id="maxLoss"
                          type="number"
                          value={formData.maxLossPerDay}
                          onChange={(e) => setFormData({ ...formData, maxLossPerDay: e.target.value })}
                          placeholder="200"
                          min="0"
                          step="0.01"
                        />
                      </div>
                    )}
                  </div>

                  {/* Daily Entry Limit */}
                  <div className="p-4 border rounded-lg space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <BarChart3 className="h-5 w-5 text-blue-600" />
                        <div>
                          <h4 className="font-medium">Daily Entry Limit</h4>
                          <p className="text-sm text-muted-foreground">Maximum number of trades per day</p>
                        </div>
                      </div>
                      <Switch
                        checked={formData.enableMaxEntries}
                        onCheckedChange={(checked) => setFormData({ ...formData, enableMaxEntries: checked })}
                      />
                    </div>
                    {formData.enableMaxEntries && (
                      <div className="space-y-2">
                        <Label htmlFor="maxEntries">Maximum Entries</Label>
                        <Input
                          id="maxEntries"
                          type="number"
                          value={formData.maxEntriesPerDay}
                          onChange={(e) => setFormData({ ...formData, maxEntriesPerDay: e.target.value })}
                          placeholder="5"
                          min="1"
                          step="1"
                        />
                      </div>
                    )}
                  </div>

                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <h4 className="font-medium text-blue-900 mb-2">Portfolio Summary</h4>
                    <div className="space-y-1 text-sm text-blue-800">
                      <p><strong>Name:</strong> {formData.name}</p>
                      <p><strong>Currency:</strong> {formData.currency}</p>
                      <p><strong>Initial Balance:</strong> {selectedCurrency.symbol}{formData.initialBalance}</p>
                      <p><strong>Broker:</strong> {selectedBroker.name}</p>
                      <p><strong>Leverage:</strong> {formData.leverage === 0 ? 'No Leverage' : `${formData.leverage}x`}</p>
                      <p><strong>Risk per Trade:</strong> {formData.riskPercentage}%</p>
                      <p><strong>Trading Styles:</strong> {formData.traderTypes.length > 0 ? formData.traderTypes.map(t => TRADER_TYPES.find(type => type.id === t)?.name).join(', ') : 'None selected'}</p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between">
                  <Button variant="outline" onClick={handleBack} size="lg" className="px-8">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                  </Button>
                  <Button 
                    onClick={handleCreate} 
                    size="lg" 
                    className="px-8"
                    disabled={isCreating}
                  >
                    {isCreating ? (
                      <>
                        <Sparkles className="mr-2 h-4 w-4 animate-spin" />
                        Creating Portfolio...
                      </>
                    ) : (
                      <>
                        Create Portfolio
                        <Sparkles className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}