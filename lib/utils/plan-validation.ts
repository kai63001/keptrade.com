import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users, portfolios } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import type { PlanType } from './plan-helpers';

/**
 * Get user's current plan type from database
 */
export async function getUserPlanType(): Promise<PlanType> {
  const { userId } = await auth();

  if (!userId) {
    return 'FREE';
  }

  try {
    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
      columns: {
        plan: true,
      },
    });

    if (!user) {
      return 'FREE';
    }

    // Map database plan to our PlanType
    switch (user.plan.toUpperCase()) {
      case 'STARTER':
        return 'STARTER';
      case 'PRO':
        return 'PRO';
      case 'FREE':
      default:
        return 'FREE';
    }
  } catch (error) {
    console.error('Error getting user plan:', error);
    return 'FREE';
  }
}

/**
 * Get user's current plan with limits and features
 */
export async function getUserPlanInfo() {
  const planType = await getUserPlanType();

  return {
    planType,
    limits: {
      storageLimit: 0, // Will be populated from planLimits
      maxPortfolios: 0,
      maxTradesPerMonth: 0,
      maxPlaybooks: 0,
    },
    features: [] as string[],
    restrictions: [] as string[],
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