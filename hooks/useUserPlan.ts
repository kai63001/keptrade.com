'use client';

import { useQuery } from '@tanstack/react-query';
import { type PlanType } from '@/lib/utils/plan-helpers';

interface UserPlanData {
  plan: string;
  planType: PlanType;
  limits: {
    canUseAdvancedFeatures: boolean;
    canUsePsychologyTracking: boolean;
    canUploadImages: boolean;
    maxPortfolios: number;
    maxTradesPerMonth: number;
    maxPlaybooks: number;
    storageLimit: number;
    storageUsed: number;
  };
}

// Fetch user plan from API
async function getUserPlan(): Promise<UserPlanData> {
  const response = await fetch('/api/user/plan');

  if (!response.ok) {
    throw new Error('Failed to fetch user plan');
  }

  const data = await response.json();
  return data;
}

export function useUserPlan() {
  return useQuery({
    queryKey: ['userPlan'],
    queryFn: getUserPlan,
    staleTime: 2 * 60 * 1000, // 2 minutes
    retry: 1,
  });
}