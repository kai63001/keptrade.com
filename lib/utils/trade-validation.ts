import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, portfolios } from '@/lib/db/schema';
import { eq, and, gte, count } from 'drizzle-orm';
import { planLimits } from '@/lib/db';
import type { PlanType } from './plan-helpers';

/**
 * Get user's plan type from Clerk
 */
async function getUserPlanType(): Promise<PlanType> {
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
 * Get the number of trades created by user in the current month
 */
export async function getTradesThisMonth(userId: string): Promise<number> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const result = await db
    .select({ count: count() })
    .from(trades)
    .innerJoin(portfolios, eq(trades.portfolioId, portfolios.id))
    .where(
      and(
        eq(portfolios.userId, userId),
        gte(trades.createdAt, startOfMonth)
      )
    );

  return result[0]?.count || 0;
}

/**
 * Check if user can create more trades this month based on their plan
 */
export async function canCreateTrade(): Promise<{
  canCreate: boolean;
  reason?: string;
  upgradeRequired?: string;
  currentCount?: number;
  limit?: number;
}> {
  const { userId } = await auth();

  if (!userId) {
    return {
      canCreate: false,
      reason: 'User not authenticated',
    };
  }

  // Get user's plan
  const planType = await getUserPlanType();

  const limit = planLimits[planType].maxTradesPerMonth;

  // If unlimited, allow creation
  if (limit === -1) {
    return { canCreate: true };
  }

  // Check current trade count for this month
  const currentCount = await getTradesThisMonth(userId);

  if (currentCount < limit) {
    return {
      canCreate: true,
      currentCount,
      limit,
    };
  } else {
    return {
      canCreate: false,
      reason: `You've reached your monthly limit of ${limit} trades`,
      upgradeRequired: 'Upgrade to STARTER or PRO for unlimited trades',
      currentCount,
      limit,
    };
  }
}

/**
 * Check if user can use advanced trade features (multi-entry, manual close)
 */
export async function canUseAdvancedTradeFeatures(): Promise<{
  canUse: boolean;
  reason?: string;
  upgradeRequired?: string;
}> {
  const { userId } = await auth();

  if (!userId) {
    return {
      canUse: false,
      reason: 'User not authenticated',
    };
  }

  // Get user's plan
  const planType = await getUserPlanType();

  const canUse = planType !== 'FREE';

  if (canUse) {
    return { canUse: true };
  } else {
    return {
      canUse: false,
      reason: 'Advanced trading features require STARTER or PRO plan',
      upgradeRequired: 'Upgrade to STARTER or PRO for multi-entry and manual close features',
    };
  }
}

/**
 * Check if user can use take profits based on their plan
 */
export async function canUseTakeProfits(takeProfitCount: number): Promise<{
  canUse: boolean;
  reason?: string;
  upgradeRequired?: string;
}> {
  const { userId } = await auth();

  if (!userId) {
    return {
      canUse: false,
      reason: 'User not authenticated',
    };
  }

  // Get user's plan
  const planType = await getUserPlanType();

  // FREE users can use 1 take profit, STARTER/PRO can use unlimited
  const maxTakeProfits = planType === 'FREE' ? 1 : -1;

  if (maxTakeProfits === -1 || takeProfitCount <= maxTakeProfits) {
    return { canUse: true };
  } else {
    return {
      canUse: false,
      reason: `FREE plan allows only 1 take profit target. You have ${takeProfitCount} targets.`,
      upgradeRequired: 'Upgrade to STARTER or PRO for unlimited take profit targets',
    };
  }
}

/**
 * Check if user can use psychology tracking
 */
export async function canUsePsychologyTracking(): Promise<{
  canUse: boolean;
  reason?: string;
  upgradeRequired?: string;
}> {
  const { userId } = await auth();

  if (!userId) {
    return {
      canUse: false,
      reason: 'User not authenticated',
    };
  }

  // Get user's plan
  const planType = await getUserPlanType();

  const canUse = planType === 'STARTER' || planType === 'PRO';

  if (canUse) {
    return { canUse: true };
  } else {
    return {
      canUse: false,
      reason: 'Psychology tracking requires STARTER or PRO plan',
      upgradeRequired: 'Upgrade to STARTER or PRO for psychology tracking features',
    };
  }
}