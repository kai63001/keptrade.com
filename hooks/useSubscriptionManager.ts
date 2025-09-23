'use client';

import { useState } from 'react';
import { useAuth, useClerk } from '@clerk/nextjs';
import { clerkPlans } from '@/lib/clerk-plans';
import { pricingPlans, type PricingPlan } from '@/lib/pricing-plans';

interface SubscriptionManagerProps {
  currentPlan?: PricingPlan['id'];
  onUpgradeSuccess?: () => void;
  onError?: (error: string) => void;
}

export function useSubscriptionManager({
  currentPlan = 'free',
  onUpgradeSuccess,
  onError
}: SubscriptionManagerProps = {}) {
  const { userId } = useAuth();
  const clerk = useClerk();
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpgrade = async (planId: PricingPlan['id'], billingPeriod: 'monthly' | 'yearly' = 'monthly') => {
    if (!userId) {
      const errorMsg = 'User not authenticated';
      setError(errorMsg);
      onError?.(errorMsg);
      return;
    }

    if (planId === currentPlan) {
      const errorMsg = 'You are already on this plan';
      setError(errorMsg);
      onError?.(errorMsg);
      return;
    }

    setIsUpgrading(true);
    setError(null);

    try {
      // Get the selected plan details
      const selectedPlan = pricingPlans.find(plan => plan.id === planId);
      if (!selectedPlan) {
        throw new Error('Invalid plan selected');
      }

      // Calculate price based on billing period
      const price = billingPeriod === 'yearly' ? selectedPlan.yearlyPrice : selectedPlan.monthlyPrice;

      // For free plan, handle subscription cancellation/downgrade
      if (planId === 'free') {
        await handleDowngradeToFree();
        return;
      }

      // For paid plans, redirect to Clerk's billing portal or Stripe checkout
      if (price > 0) {
        await redirectToCheckout(planId, billingPeriod);
      } else {
        // Handle free plan upgrade (if any free plans require processing)
        await handleFreePlanUpgrade(planId);
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to upgrade subscription';
      setError(errorMessage);
      onError?.(errorMessage);
      console.error('Subscription upgrade error:', err);
    } finally {
      setIsUpgrading(false);
    }
  };

  const redirectToCheckout = async (planId: PricingPlan['id'], billingPeriod: 'monthly' | 'yearly') => {
    try {
      // Get Clerk plan configuration
      const clerkPlan = clerkPlans.find(plan => plan.id === planId);
      if (!clerkPlan) {
        throw new Error('Invalid plan configuration');
      }

      // For now, simulate the checkout process since Clerk's billing API requires additional setup
      // In a real implementation, this would open Clerk's billing portal
      console.log(`Processing upgrade to ${planId} plan (${billingPeriod} billing)`);

      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // The actual upgrade would be handled by Clerk's billing portal
      // For now, we'll simulate success
      onUpgradeSuccess?.();

    } catch (err) {
      console.error('Checkout error:', err);
      throw new Error('Failed to process upgrade');
    }
  };

  const handleDowngradeToFree = async () => {
    try {
      // For now, simulate the downgrade process
      // In a real implementation, this would open Clerk's billing portal
      console.log('Opening billing portal for cancellation');

      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      onUpgradeSuccess?.();
    } catch (err) {
      throw new Error('Failed to open billing portal for cancellation');
    }
  };

  const handleFreePlanUpgrade = async (planId: PricingPlan['id']) => {
    try {
      // For plans that don't require payment (like trial upgrades)
      // You would typically update the user's subscription via Clerk's API
      // This is a placeholder for the actual implementation

      console.log(`Upgrading to ${planId} plan (no payment required)`);
      onUpgradeSuccess?.();

    } catch (err) {
      throw new Error('Failed to upgrade plan');
    }
  };

  const manageSubscription = async () => {
    if (!userId) return;

    try {
      // For now, simulate opening the billing portal
      // In a real implementation, this would open Clerk's billing portal
      console.log('Opening billing portal for subscription management');

      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 500));

    } catch (err) {
      console.error('Failed to open billing portal:', err);
    }
  };

  return {
    handleUpgrade,
    manageSubscription,
    isUpgrading,
    error,
    clearError: () => setError(null)
  };
}