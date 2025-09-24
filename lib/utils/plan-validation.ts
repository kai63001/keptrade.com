import { auth } from '@clerk/nextjs/server';
import { planLimits } from '@/lib/db';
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

/**
 * Check if user can perform a specific action based on their plan
 */
export async function canUserPerformAction(action: string): Promise<{
  canPerform: boolean;
  reason?: string;
  upgradeRequired?: string;
}> {
  const planType = await getUserPlanType();

  switch (action) {
    case 'create_portfolio':
      // Portfolio creation is now handled by the dedicated limits endpoint
      // This case is kept for backward compatibility but should not be used
      return { canPerform: true };

    case 'create_playbook':
      // Similar logic for playbooks
      // Implementation would go here
      return { canPerform: true };

    case 'upload_image':
      return {
        canPerform: planLimits[planType].storageLimit > 0,
        reason: planLimits[planType].storageLimit === 0
          ? 'Image upload is not available on your plan'
          : undefined,
        upgradeRequired: 'Upgrade to STARTER or PRO to upload images',
      };

    case 'multi_entry':
    case 'manual_close':
      return {
        canPerform: planType !== 'FREE',
        reason: planType === 'FREE'
          ? 'Multi-entry and manual close features require STARTER or PRO plan'
          : undefined,
        upgradeRequired: 'Upgrade to STARTER or PRO for advanced trading features',
      };

    default:
      return { canPerform: true };
  }
}