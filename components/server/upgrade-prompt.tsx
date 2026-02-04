'use client';

import { useEffect, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Crown, Sparkles } from 'lucide-react';
import { getUserPlan } from '@/lib/get-user-plan';

interface UpgradePromptProps {
  collapsed?: boolean;
}

/**
 * Render an upgrade prompt for Free and Starter users.
 *
 * Fetches the current user's plan on mount and displays either a compact icon button
 * (when `collapsed` is true) or a full upgrade panel. Renders nothing for Pro users.
 *
 * @param collapsed - When true, show a compact icon-only button instead of the full panel (default: `false`).
 * @returns The upgrade prompt UI for Free/Starter users, or `null` when the user is on a Pro plan.
 */
export function UpgradePrompt({ collapsed = false }: UpgradePromptProps) {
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

  // Only show for free and starter plan users
  if (planData.isProPlan) {
    return null;
  }

  if (collapsed) {
    return (
      <Link href="/dashboard/upgrade">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 mx-auto text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/50"
          title={planData.isFreePlan ? 'Upgrade Now' : 'Upgrade to Pro'}
        >
          <Sparkles className="h-4 w-4" />
        </Button>
      </Link>
    );
  }

  return (
    <div className="">
      <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-200/30 dark:border-blue-800/30 rounded-lg p-3">
        <div className="flex items-center space-x-2 mb-2">
          <Crown className="h-4 w-4 text-blue-500" />
          <span className="text-xs font-medium text-blue-700 dark:text-blue-300">
            {planData.isFreePlan ? 'Free Plan' : 'Starter Plan'}
          </span>
        </div>
        <p className="text-xs text-blue-600 dark:text-blue-400 mb-2 line-clamp-2">
          {planData.isFreePlan
            ? 'Unlock your trading superpowers with premium features'
            : 'Upgrade to Pro for advanced analytics and priority support'
          }
        </p>
        <Link href="/dashboard/upgrade">
          <Button
            variant="outline"
            size="sm"
            className="w-full h-7 text-xs bg-white/50 dark:bg-neutral-800/50 border-blue-200/50 dark:border-blue-800/50 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:border-blue-300 dark:hover:border-blue-700"
          >
            <Sparkles className="h-3 w-3 mr-1" />
            {planData.isFreePlan ? 'Upgrade Now' : 'Upgrade to Pro'}
          </Button>
        </Link>
      </div>
    </div>
  );
}