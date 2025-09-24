import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { portfolios } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { getUserPlanType } from '@/lib/utils/plan-validation';
import { planLimits } from '@/lib/db';

export async function GET() {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user's current plan
    const planType = await getUserPlanType();
    const planConfig = planLimits[planType];

    // Get current portfolio count
    const userPortfolios = await db.query.portfolios.findMany({
      where: eq(portfolios.userId, userId),
      columns: { id: true }
    });

    const currentCount = userPortfolios.length;
    const maxAllowed = planConfig.maxPortfolios;
    const isUnlimited = maxAllowed === -1;
    const canCreate = isUnlimited || currentCount < maxAllowed;

    let upgradeRequired: 'STARTER' | 'PRO' | undefined;
    let upgradeMessage: string | undefined;

    if (!canCreate) {
      if (planType === 'FREE') {
        upgradeRequired = 'STARTER';
        upgradeMessage = 'Upgrade to STARTER for 3 portfolios or PRO for unlimited portfolios';
      } else if (planType === 'STARTER') {
        upgradeRequired = 'PRO';
        upgradeMessage = 'Upgrade to PRO for unlimited portfolios';
      }
    }

    return NextResponse.json({
      canCreate,
      currentCount,
      maxAllowed,
      isUnlimited,
      planType,
      upgradeRequired,
      upgradeMessage,
    });

  } catch (error) {
    console.error('Error checking portfolio limits:', error);
    return NextResponse.json(
      { error: 'Failed to check portfolio limits' },
      { status: 500 }
    );
  }
}
