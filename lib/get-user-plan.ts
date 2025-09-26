'use server';

import { auth } from '@clerk/nextjs/server';

export async function getUserPlan() {
  const { has } = await auth();

  const hasStarterPlan = has({ plan: 'starter' });
  const hasProPlan = has({ plan: 'pro' });

  const isFreePlan = !hasStarterPlan && !hasProPlan;
  const isStarterPlan = hasStarterPlan && !hasProPlan;
  const isProPlan = hasProPlan;

  return {
    isFreePlan,
    isStarterPlan,
    isProPlan,
    hasStarterPlan,
    hasProPlan
  };
}