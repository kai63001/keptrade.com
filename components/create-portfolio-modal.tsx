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
import { Slider } from "@/components/ui/slider";
import { TrendingUp, Wallet, Settings, Target } from "lucide-react";

interface CreatePortfolioModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreatePortfolioModal({ open, onClose, onSuccess }: CreatePortfolioModalProps) {
  const { user } = useUser();
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({
    name: "My Trading Portfolio",
    description: "",
    currency: "USD",
    initialBalance: "10000",
    broker: "demo" as "demo" | "binance" | "bybit" | "coinbase" | "kraken",
    leverage: 1,
    riskPercentage: 2,
  });

  const handleCreate = async () => {
    if (!user?.id) return;

    try {
      setIsCreating(true);

      const portfolioData = {
        // Don't send clerkUserId - server will get it from auth
        name: formData.name,
        description: formData.description || "Your default trading portfolio",
        currency: formData.currency,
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
    } catch (error) {
      console.error("Error creating portfolio:", error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-chart-1 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold">Welcome to KepTrade!</DialogTitle>
              <DialogDescription>
                Let&apos;s create your first trading portfolio to get started.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Portfolio Name */}
          <div className="space-y-2">
            <Label htmlFor="name" className="flex items-center gap-2">
              <Wallet className="h-4 w-4" />
              Portfolio Name
            </Label>
            <Input
              id="name"
              placeholder="Enter portfolio name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              placeholder="Describe your trading strategy or goals..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Currency */}
            <div className="space-y-2">
              <Label>Currency</Label>
              <Select
                value={formData.currency}
                onValueChange={(value) => setFormData({ ...formData, currency: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD ($)</SelectItem>
                  <SelectItem value="EUR">EUR (€)</SelectItem>
                  <SelectItem value="GBP">GBP (£)</SelectItem>
                  <SelectItem value="JPY">JPY (¥)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Initial Balance */}
            <div className="space-y-2">
              <Label htmlFor="balance">Initial Balance</Label>
              <Input
                id="balance"
                type="number"
                placeholder="10000"
                value={formData.initialBalance}
                onChange={(e) => setFormData({ ...formData, initialBalance: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Broker */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Broker
              </Label>
              <Select
                value={formData.broker}
                onValueChange={(value: 'demo' | 'binance' | 'bybit' | 'coinbase' | 'kraken') => 
                  setFormData({ ...formData, broker: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="demo">Demo Account</SelectItem>
                  <SelectItem value="binance">Binance</SelectItem>
                  <SelectItem value="bybit">Bybit</SelectItem>
                  <SelectItem value="coinbase">Coinbase</SelectItem>
                  <SelectItem value="kraken">Kraken</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Leverage */}
            <div className="space-y-2">
              <Label>Leverage: {formData.leverage}x</Label>
              <Slider
                value={[formData.leverage]}
                onValueChange={(value) => setFormData({ ...formData, leverage: value[0] })}
                max={100}
                min={1}
                step={1}
                className="py-2"
              />
            </div>
          </div>

          {/* Risk Percentage */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              Risk Per Trade: {formData.riskPercentage}%
            </Label>
            <Slider
              value={[formData.riskPercentage]}
              onValueChange={(value) => setFormData({ ...formData, riskPercentage: value[0] })}
              max={10}
              min={0.5}
              step={0.5}
              className="py-2"
            />
            <p className="text-xs text-muted-foreground">
              Maximum percentage of your portfolio to risk per trade
            </p>
          </div>
        </div>

        <div className="flex gap-3 pt-4">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button 
            onClick={handleCreate} 
            disabled={isCreating || !formData.name.trim()} 
            className="flex-1"
          >
            {isCreating ? "Creating..." : "Create Portfolio"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}