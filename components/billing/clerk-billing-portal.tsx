'use client';

import { useState } from 'react';
import {
  PaymentElementProvider,
  usePaymentElement,
  CheckoutButton,
  SubscriptionDetailsButton
} from '@clerk/nextjs/experimental';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, X, Loader2, Crown } from 'lucide-react';
import { clerkPlans } from '@/lib/clerk-plans';
import { toast } from 'sonner';

interface ClerkBillingPortalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlan?: 'free' | 'starter' | 'pro';
}

function PaymentForm() {
  const { submit, isFormReady } = usePaymentElement();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormReady) return;

    setIsSubmitting(true);
    try {
      const { error } = await submit();
      if (error) {
        toast.error(`Payment failed: ${error}`);
      } else {
        toast.success('Payment method added successfully!');
      }
    } catch (err: unknown) {
      toast.error(`Payment failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-4 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-neutral-900">
        <h3 className="text-lg font-semibold mb-4">Add Payment Method</h3>
        <div id="payment-element" />
        <Button
          type="submit"
          disabled={!isFormReady || isSubmitting}
          className="w-full mt-4"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing...
            </>
          ) : (
            'Add Payment Method'
          )}
        </Button>
      </div>
    </form>
  );
}

function UpgradePlan({ planId, billingPeriod = 'monthly', onSuccess }: {
  planId: 'cplan_336IDwoNMRxqs7OtoF4LFsHLGsP' | 'cplan_31kClG7UIjCmlSVG3PcYThsy9YO';
  billingPeriod?: 'monthly' | 'yearly';
  onSuccess?: () => void;
}) {
  // Map Clerk plan IDs to our internal plan IDs
  const internalPlanId = planId === 'cplan_336IDwoNMRxqs7OtoF4LFsHLGsP' ? 'starter' : 'pro';
  const plan = clerkPlans.find(p => p.id === internalPlanId);
  const price = billingPeriod === 'yearly' ? plan?.price.yearly : plan?.price.monthly;

  return (
    <Card className="border border-blue-200 dark:border-blue-800">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Crown className="h-5 w-5 text-yellow-500" />
          Upgrade to {plan?.name}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-2xl font-bold">
          ${price}{' '}
          <span className="text-sm font-normal text-neutral-500">
            /{billingPeriod}
          </span>
        </div>
        <ul className="space-y-2 text-sm">
          {plan?.features.slice(0, 3).map((feature, index) => (
            <li key={index} className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              {feature}
            </li>
          ))}
          {plan && plan.features.length > 3 && (
            <li className="text-neutral-500">+{plan.features.length - 3} more features</li>
          )}
        </ul>
        <CheckoutButton planId={planId} planPeriod={billingPeriod === 'monthly' ? 'month' : 'annual'}>
          Upgrade Now
      </CheckoutButton>
      </CardContent>
    </Card>
  );
}

export function ClerkBillingPortal({ isOpen, onClose, currentPlan = 'free' }: ClerkBillingPortalProps) {
  const [selectedPlan, setSelectedPlan] = useState<'cplan_336IDwoNMRxqs7OtoF4LFsHLGsP' | 'cplan_31kClG7UIjCmlSVG3PcYThsy9YO' | null>(null);
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'yearly'>('monthly');

  if (!isOpen) return null;

  const handleUpgradeSuccess = () => {
    toast.success('Upgrade successful! Welcome to your new plan.');
    setSelectedPlan(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-neutral-900 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Billing Portal</h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-6 space-y-6">
          {/* Current Plan Status */}
          <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Current Plan</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {clerkPlans.find(p => p.id === currentPlan)?.name || 'Free Plan'}
                </p>
              </div>
              <Badge variant="secondary">
                {currentPlan === 'free' ? 'Free' : 'Premium'}
              </Badge>
            </div>
          </div>

          {/* Payment Method */}
          <PaymentElementProvider for="user">
            <PaymentForm />
          </PaymentElementProvider>

          <SubscriptionDetailsButton/>

          {/* Plan Selection */}
          {currentPlan === 'free' && !selectedPlan && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Choose Your Plan</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <Card
                  className="cursor-pointer transition-all hover:shadow-md"
                  onClick={() => setSelectedPlan('cplan_336IDwoNMRxqs7OtoF4LFsHLGsP')}
                >
                  <CardHeader>
                    <CardTitle>Starter</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold mb-2">
                      $5.99{' '}
                      <span className="text-sm font-normal">/month</span>
                    </div>
                    <p className="text-sm text-neutral-600 mb-4">
                      For serious traders
                    </p>
                    <Button className="w-full">Choose Starter</Button>
                  </CardContent>
                </Card>

                <Card
                  className="cursor-pointer transition-all hover:shadow-md border-2 border-purple-200 dark:border-purple-800"
                  onClick={() => setSelectedPlan('cplan_336IDwoNMRxqs7OtoF4LFsHLGsP')}
                >
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      Pro
                      <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                        Popular
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold mb-2">
                      $9.99{' '}
                      <span className="text-sm font-normal">/month</span>
                    </div>
                    <p className="text-sm text-neutral-600 mb-4">
                      For professional traders
                    </p>
                    <Button className="w-full bg-purple-600 hover:bg-purple-700">
                      Choose Pro
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* Upgrade Flow */}
          {selectedPlan && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Button variant="outline" onClick={() => setSelectedPlan(null)}>
                  ← Back to Plans
                </Button>
                <div className="flex items-center gap-2">
                  <span>Monthly</span>
                  <input
                    type="checkbox"
                    checked={billingPeriod === 'yearly'}
                    onChange={(e) => setBillingPeriod(e.target.checked ? 'yearly' : 'monthly')}
                    className="toggle"
                  />
                  <span>Yearly</span>
                  {billingPeriod === 'yearly' && (
                    <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                      Save 16%
                    </Badge>
                  )}
                </div>
              </div>
              <UpgradePlan
                planId={selectedPlan}
                billingPeriod={billingPeriod}
                onSuccess={handleUpgradeSuccess}
              />
            </div>
          )}

          {/* Manage Subscription (for paid users) */}
          {currentPlan !== 'free' && !selectedPlan && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Manage Subscription</h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                Use the billing portal to manage your subscription, payment methods, and view billing history.
              </p>
              <Button
                onClick={() => {
                  // This would typically open Clerk's billing portal
                  toast.info('Billing portal would open here');
                }}
                className="w-full"
              >
                Open Billing Portal
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}