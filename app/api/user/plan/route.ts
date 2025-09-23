import { auth } from '@clerk/nextjs/server';
import { planLimits } from '@/lib/db';

export async function GET() {
  try {
    const { userId, has } = await auth();

    if (!userId) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // Determine plan type from Clerk user object
    let planType = 'FREE'; // Default

    // Use has() to check for specific plans
    const hasStarterPlan = has({ plan: 'starter' });
    const hasProPlan = has({ plan: 'pro' });

    if (hasProPlan) {
      planType = 'PRO';
    } else if (hasStarterPlan) {
      planType = 'STARTER';
    }

    // Get the plan limits
    const limits = planLimits[planType as keyof typeof planLimits] || planLimits.FREE;

    return Response.json({
      plan: planType,
      planType,
      limits: {
        canUseAdvancedFeatures: planType !== 'FREE',
        canUsePsychologyTracking: planType === 'STARTER' || planType === 'PRO',
        canUploadImages: planType !== 'FREE',
        maxPortfolios: limits.maxPortfolios,
        maxTradesPerMonth: limits.maxTradesPerMonth,
        maxPlaybooks: limits.maxPlaybooks,
        storageLimit: limits.storageLimit,
        storageUsed: 0, // Clerk doesn't track storage usage
      },
    });
  } catch (error) {
    console.error('Error fetching user plan:', error);
    return Response.json({ error: 'Failed to fetch user plan' }, { status: 500 });
  }
}