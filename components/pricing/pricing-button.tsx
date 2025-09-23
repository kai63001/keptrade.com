"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star, Crown } from "lucide-react";

interface PricingButtonProps {
  currentPlan: 'free' | 'starter' | 'pro';
  onClick: () => void;
  className?: string;
}

export function PricingButton({ currentPlan, onClick, className = "" }: PricingButtonProps) {
  const getPlanInfo = () => {
    switch (currentPlan) {
      case 'free':
        return {
          text: 'Upgrade',
          color: 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700',
          icon: Crown
        };
      case 'starter':
        return {
          text: 'Upgrade to Pro',
          color: 'bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700',
          icon: Star
        };
      case 'pro':
        return {
          text: 'Pro Plan',
          color: 'bg-green-500/20 border border-green-500/50 text-green-400 hover:bg-green-500/30',
          icon: null
        };
    }
  };

  const planInfo = getPlanInfo();
  const Icon = planInfo.icon;

  return (
    <Button
      onClick={onClick}
      className={`${planInfo.color} ${className} font-medium transition-all duration-300 shadow-lg hover:shadow-xl`}
    >
      {Icon && <Icon className="w-4 h-4 mr-2" />}
      {planInfo.text}
      {currentPlan === 'pro' && (
        <Badge className="ml-2 bg-green-500/20 border-green-500/50 text-green-400 text-xs">
          Current
        </Badge>
      )}
    </Button>
  );
}