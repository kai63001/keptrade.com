'use client';

import { useEffect, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { getUserPlan } from '@/lib/get-user-plan';

interface SubscriptionManageButtonProps {
  collapsed?: boolean;
}

export function SubscriptionManageButton({ collapsed = false }: SubscriptionManageButtonProps) {
  const [planData, setPlanData] = useState({
    isFreePlan: true,
    isStarterPlan: false,
    isProPlan: false,
    hasStarterPlan: false,
    hasProPlan: false
  });

  useEffect(() => {
    async function fetchPlanData() {
      const data = await getUserPlan();
      setPlanData(data);
    }

    fetchPlanData();
  }, []);

  // Only show for paid users (not free plan)
  if (planData.isFreePlan || collapsed) {
    return null;
  }

  return (
    <Link href="/dashboard/upgrade">
      <Button
        variant="ghost"
        size="sm"
        className="mt-1 h-6 text-xs text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 px-0"
      >
        {planData.isStarterPlan ? 'Upgrade to Pro' : 'Manage Subscription'}
      </Button>
    </Link>
  );
}
