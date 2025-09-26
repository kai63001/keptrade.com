'use client';

import { useEffect, useState } from 'react';
import { getUserPlan } from '@/lib/get-user-plan';

interface SubscriptionBadgeProps {
  collapsed?: boolean;
}

export function SubscriptionBadge({ collapsed = false }: SubscriptionBadgeProps) {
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

  if (collapsed) {
    return null;
  }

  return (
    <div className="text-xs font-medium">
      {planData.isFreePlan ? 'Free Plan' :
       planData.isStarterPlan ? 'Starter Plan' :
       planData.isProPlan ? 'Pro Plan' : 'Free Plan'}
    </div>
  );
}