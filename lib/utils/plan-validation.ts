import { auth } from '@clerk/nextjs/server';
import type { PlanType } from './plan-helpers';

/**
 * Get user's current plan type from Clerk
 */
export async function getUserPlanType(): Promise<PlanType> {
  const { has } = await auth();

  // Use Clerk's has() method to check for specific plans
  const hasStarterPlan = has({ plan: 'starter' });
  const hasProPlan = has({ plan: 'pro' });

  if (hasProPlan) {
    return 'PRO';
  } else if (hasStarterPlan) {
    return 'STARTER';
  } else {
    return 'FREE';
  }
}

/**
 * Get user's current plan with limits and features
 */
export async function getUserPlanInfo() {
  const planType = await getUserPlanType();
  const { planLimits } = await import('@/lib/db');
  const planConfig = planLimits[planType];

  return {
    planType,
    limits: {
      storageLimit: planConfig.storageLimit,
      maxPortfolios: planConfig.maxPortfolios,
      maxTradesPerMonth: planConfig.maxTradesPerMonth,
      maxPlaybooks: planConfig.maxPlaybooks,
    },
    features: planConfig.features,
    restrictions: 'restrictions' in planConfig ? planConfig.restrictions : [],
  };
}
