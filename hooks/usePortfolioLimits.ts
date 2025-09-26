'use client';

import { useQuery } from '@tanstack/react-query';
import { useUserPlan } from './useUserPlan';
import { usePortfolios } from '@/store/portfolio-store';

interface PortfolioLimitCheck {
  canCreate: boolean;
  currentCount: number;
  maxAllowed: number;
  isUnlimited: boolean;
  planType?: string;
  upgradeRequired?: 'STARTER' | 'PRO';
  upgradeMessage?: string;
}

async function checkPortfolioLimits(): Promise<PortfolioLimitCheck> {
  const response = await fetch('/api/portfolio/limits');
  
  if (!response.ok) {
    throw new Error('Failed to check portfolio limits');
  }
  
  return response.json();
}

export function usePortfolioLimits() {
  const { data: userPlan } = useUserPlan();
  const portfolios = usePortfolios();
  
  const query = useQuery({
    queryKey: ['portfolioLimits', userPlan?.planType],
    queryFn: checkPortfolioLimits,
    enabled: !!userPlan?.planType,
    staleTime: 30 * 1000, // 30 seconds
  });

  // Calculate client-side as fallback
  const clientSideCheck: PortfolioLimitCheck = {
    canCreate: false, // Default to false - will be updated if user has permissions
    currentCount: portfolios.length,
    maxAllowed: 1, // Default to FREE plan limit
    isUnlimited: false,
  };

  if (userPlan?.limits) {
    const { maxPortfolios } = userPlan.limits;
    const currentCount = portfolios.length;
    
    clientSideCheck.currentCount = currentCount;
    clientSideCheck.maxAllowed = maxPortfolios;
    clientSideCheck.isUnlimited = maxPortfolios === -1;
    clientSideCheck.canCreate = maxPortfolios === -1 || currentCount < maxPortfolios;
    
    if (!clientSideCheck.canCreate) {
      if (userPlan.planType === 'FREE') {
        clientSideCheck.upgradeRequired = 'STARTER';
        clientSideCheck.upgradeMessage = 'Upgrade to STARTER for 3 portfolios or PRO for unlimited portfolios';
      } else if (userPlan.planType === 'STARTER') {
        clientSideCheck.upgradeRequired = 'PRO';
        clientSideCheck.upgradeMessage = 'Upgrade to PRO for unlimited portfolios';
      }
    }
  }

  return {
    ...query,
    data: query.data || clientSideCheck,
    // Provide client-side fallback when server data is loading
    clientSideData: clientSideCheck,
  };
}
