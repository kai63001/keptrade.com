import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { portfolios } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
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
      // Check current portfolio count
      const { userId } = await auth();
      if (userId) {
        const userPortfolios = await db.query.portfolios.findMany({
          where: eq(portfolios.userId, userId),
        });
        const currentCount = userPortfolios.length;

        // This would use planHelpers.canCreatePortfolio, but we need to import it
        // For now, implement the logic directly
        const { planLimits } = await import('@/lib/db');
        const limit = planLimits[planType].maxPortfolios;

        if (limit === -1 || currentCount < limit) {
          return { canPerform: true };
        } else {
          return {
            canPerform: false,
            reason: `You've reached the maximum of ${limit} portfolios for your plan`,
            upgradeRequired: 'Upgrade to STARTER for 3 portfolios or PRO for unlimited portfolios',
          };
        }
      }
      return { canPerform: true };

    case 'create_playbook':
      // Similar logic for playbooks
      // Implementation would go here
      return { canPerform: true };

    case 'upload_image':
      const { planLimits } = await import('@/lib/db');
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