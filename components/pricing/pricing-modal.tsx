"use client";

import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, X, ArrowRight, Zap, Loader2 } from "lucide-react";
import { pricingPlans, type PricingPlan } from "@/lib/pricing-plans";
import { useSubscriptionManager } from "@/hooks/useSubscriptionManager";
import { ClerkBillingPortal } from "@/components/billing/clerk-billing-portal";
import { toast } from "sonner";

interface PricingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentPlan?: PricingPlan['id'];
}

export function PricingModal({ open, onOpenChange, currentPlan = 'free' }: PricingModalProps) {
  const [isYearly, setIsYearly] = useState(false);
  const [showClerkBilling, setShowClerkBilling] = useState(false);

  const { handleUpgrade, isUpgrading, manageSubscription } = useSubscriptionManager({
    currentPlan,
    onUpgradeSuccess: () => {
      toast.success("Upgrade successful! Your subscription has been updated successfully.");
      onOpenChange(false);
    },
    onError: (errorMsg) => {
      toast.error(`Upgrade failed: ${errorMsg}`);
    }
  });

  const onPlanUpgrade = async (planId: PricingPlan['id']) => {
    if (planId === 'free') {
      await handleUpgrade(planId, isYearly ? 'yearly' : 'monthly');
    } else {
      // For paid plans, use the real Clerk billing portal
      setShowClerkBilling(true);
    }
  };

  const handleManageSubscription = async () => {
    await manageSubscription();
    setShowClerkBilling(true);
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-0 bg-black border border-neutral-800 max-h-[90vh] w-full overflow-y-auto max-w-6xl sm:max-w-6xl">
        <DialogHeader className="p-6 md:p-8 pb-4">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-3xl font-light text-white mb-2">
                Upgrade Your Trading Journey
              </DialogTitle>
              <DialogDescription className="text-gray-400 text-lg">
                Choose the perfect plan for your trading needs
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 md:p-8 pt-0">
          {/* Billing Toggle */}
          <div className="flex items-center justify-center gap-4 mb-8">
            <span className="text-gray-400">Monthly</span>
            <div className="relative">
              <input
                type="checkbox"
                id="yearly-billing-modal"
                className="sr-only peer"
                checked={isYearly}
                onChange={(e) => setIsYearly(e.target.checked)}
              />
              <label
                htmlFor="yearly-billing-modal"
                className="block w-14 h-7 bg-neutral-700 peer-checked:bg-white rounded-full cursor-pointer transition-colors"
              >
                <div className="w-6 h-6 bg-white peer-checked:bg-black rounded-full absolute top-0.5 left-0.5 peer-checked:translate-x-7 transition-transform"></div>
              </label>
            </div>
            <span className="text-white">Yearly</span>
            <Badge className="bg-green-500/20 border-green-500/50 text-green-400 px-2 py-1 text-xs">
              Save 16%
            </Badge>
          </div>

          <div className="grid md:grid-cols-3 gap-4 lg:gap-6 mb-8 items-stretch">
            {pricingPlans.map((plan) => (
              <Card
                key={plan.id}
                className={`relative transition-all duration-300 hover:scale-105 flex flex-col h-full ${
                  plan.popular
                    ? 'bg-gradient-to-b from-white/5 to-neutral-950 border-2 border-white shadow-2xl shadow-white/10'
                    : plan.id === currentPlan
                    ? 'bg-neutral-900 border border-green-500/50'
                    : 'bg-neutral-950 border border-neutral-800'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 z-10 whitespace-nowrap">
                    <Badge className="bg-white text-black px-3 py-1.5 font-semibold rounded-full shadow-lg text-sm">
                      Popular
                    </Badge>
                  </div>
                )}

                {plan.id === currentPlan && (
                  <div className="absolute top-4 right-4">
                    <Badge className="bg-green-500/20 border-green-500/50 text-green-400">
                      Current Plan
                    </Badge>
                  </div>
                )}

                <CardHeader className="text-center pb-4">
                  <CardTitle className={`text-2xl font-semibold mb-2 ${
                    plan.popular ? 'text-white' : 'text-gray-300'
                  }`}>
                    {plan.name}
                  </CardTitle>
                  <p className={`text-sm mb-4 ${
                    plan.popular ? 'text-gray-300' : 'text-gray-400'
                  }`}>
                    {plan.description}
                  </p>

                  <div className="mb-6">
                    <div className="flex items-baseline justify-center gap-1">
                      <span className={`text-4xl font-bold ${
                        plan.popular ? 'text-white' : 'text-gray-300'
                      }`}>
                        {isYearly ? plan.yearlyPrice === 0 ? 'Free' : `$${plan.yearlyPrice}` : plan.monthlyPrice === 0 ? 'Free' : `$${plan.monthlyPrice}`}
                      </span>
                      {(isYearly ? plan.yearlyPrice > 0 : plan.monthlyPrice > 0) && (
                        <span className="text-gray-500">/{isYearly ? 'year' : 'month'}</span>
                      )}
                    </div>
                    {isYearly && plan.monthlyPrice > 0 && (
                      <div className="text-sm text-green-400 mt-1">
                        Save ${(plan.monthlyPrice * 12 - plan.yearlyPrice).toFixed(2)}/year
                      </div>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-6 flex-grow flex flex-col">
                  <div>
                    <h4 className={`font-medium mb-3 ${
                      plan.popular ? 'text-white' : 'text-gray-300'
                    }`}>
                      Features
                    </h4>
                    <ul className="space-y-3">
                      {plan.features.map((feature, index) => (
                        <li key={index} className="flex items-start gap-3">
                          <CheckCircle className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                            plan.popular ? 'text-green-400' : 'text-green-500'
                          }`} />
                          <span className={`text-sm ${
                            plan.popular ? 'text-gray-300' : 'text-gray-400'
                          }`}>
                            {feature}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {plan.limitations.length > 0 && (
                    <div>
                      <h4 className={`font-medium mb-3 ${
                        plan.popular ? 'text-white' : 'text-gray-300'
                      }`}>
                        Limitations
                      </h4>
                      <ul className="space-y-3">
                        {plan.limitations.map((limitation, index) => (
                          <li key={index} className="flex items-start gap-3">
                            <X className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                              plan.popular ? 'text-red-400' : 'text-red-500'
                            }`} />
                            <span className={`text-sm ${
                              plan.popular ? 'text-gray-400' : 'text-gray-500'
                            }`}>
                              {limitation}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="mt-auto"> {/* This pushes the button to the bottom */}
                    <Button
                    className={`w-full py-3 font-medium rounded-lg transition-all duration-300 ${
                      plan.id === currentPlan
                        ? 'bg-green-500/20 border border-green-500/50 text-green-400 hover:bg-green-500/30'
                        : plan.popular
                        ? 'bg-white text-black hover:bg-gray-200 font-semibold shadow-lg'
                        : 'bg-neutral-800 hover:bg-neutral-700 text-white border-0'
                    }`}
                    onClick={() => onPlanUpgrade(plan.id)}
                    disabled={plan.id === currentPlan || isUpgrading}
                  >
                    {isUpgrading && plan.id !== currentPlan ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : plan.id === currentPlan ? (
                      <div className="flex items-center justify-center gap-2">
                        Current Plan
                        {plan.id !== 'free' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleManageSubscription();
                            }}
                            className="ml-2 h-6 text-xs text-blue-400 hover:bg-blue-500/20 px-2"
                          >
                            Manage
                          </Button>
                        )}
                      </div>
                    ) : (
                      <>
                        {plan.cta}
                        <ArrowRight className="ml-2 w-4 h-4" />
                      </>
                    )}
                  </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800 rounded-xl p-4 md:p-6">
            <div className="flex flex-wrap justify-center items-center gap-8 text-gray-300 mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-400" />
                <span>Cancel anytime</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-400" />
                <span>No hidden fees</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-400" />
                <span>Secure payment</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-blue-400" />
                <span>Instant access</span>
              </div>
            </div>
            <p className="text-center text-gray-500 text-sm">
              All plans include our core trading journal features. Upgrade or downgrade anytime.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    {/* Clerk Billing Portal */}
    <ClerkBillingPortal
      isOpen={showClerkBilling}
      onClose={() => setShowClerkBilling(false)}
      currentPlan={currentPlan}
    />
    </>
  );
}