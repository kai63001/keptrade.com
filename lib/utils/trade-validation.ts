import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { trades, users, portfolios } from '@/lib/db/schema';
import { eq, and, gte, count } from 'drizzle-orm';
import { planLimits } from '@/lib/db';
import type { PlanType } from './plan-helpers';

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
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: {
      plan: true,
    },
  });

  if (!user) {
    return {
      canCreate: false,
      reason: 'User not found',
    };
  }

  // Map database plan to our PlanType
  let planType: PlanType = 'FREE';
  switch (user.plan.toUpperCase()) {
    case 'STARTER':
      planType = 'STARTER';
      break;
    case 'PRO':
      planType = 'PRO';
      break;
    case 'FREE':
    default:
      planType = 'FREE';
      break;
  }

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
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: {
      plan: true,
    },
  });

  if (!user) {
    return {
      canUse: false,
      reason: 'User not found',
    };
  }

  // Map database plan to our PlanType
  let planType: PlanType = 'FREE';
  switch (user.plan.toUpperCase()) {
    case 'STARTER':
      planType = 'STARTER';
      break;
    case 'PRO':
      planType = 'PRO';
      break;
    case 'FREE':
    default:
      planType = 'FREE';
      break;
  }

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
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: {
      plan: true,
    },
  });

  if (!user) {
    return {
      canUse: false,
      reason: 'User not found',
    };
  }

  // Map database plan to our PlanType
  let planType: PlanType = 'FREE';
  switch (user.plan.toUpperCase()) {
    case 'STARTER':
      planType = 'STARTER';
      break;
    case 'PRO':
      planType = 'PRO';
      break;
    case 'FREE':
    default:
      planType = 'FREE';
      break;
  }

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