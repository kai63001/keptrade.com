import { planLimits } from '@/lib/db';

export type PlanType = 'FREE' | 'PRO' | 'PREMIUM';

// Check if user can perform action based on plan
export const planHelpers = {
  // Check if user can upload images
  canUploadImages(plan: PlanType): boolean {
    return plan !== 'FREE';
  },

  // Check if user can access real-time data
  canAccessRealtimeData(plan: PlanType): boolean {
    return plan === 'PRO' || plan === 'PREMIUM';
  },

  // Check if user can access chart data
  canAccessChartData(plan: PlanType): boolean {
    return plan === 'PRO' || plan === 'PREMIUM';
  },

  // Check if user can access real-time chart data
  canAccessRealtimeChartData(plan: PlanType): boolean {
    return plan === 'PREMIUM';
  },

  // Check if user can create more portfolios
  canCreatePortfolio(plan: PlanType, currentCount: number): boolean {
    const limit = planLimits[plan].maxPortfolios;
    return limit === -1 || currentCount < limit;
  },

  // Check if user can add more trades this month
  canAddTrade(plan: PlanType, tradesThisMonth: number): boolean {
    const limit = planLimits[plan].maxTradesPerMonth;
    return limit === -1 || tradesThisMonth < limit;
  },

  // Get storage limit for plan
  getStorageLimit(plan: PlanType): number {
    return planLimits[plan].storageLimit;
  },

  // Get max portfolios for plan
  getMaxPortfolios(plan: PlanType): number {
    return planLimits[plan].maxPortfolios;
  },

  // Get max trades per month for plan
  getMaxTradesPerMonth(plan: PlanType): number {
    return planLimits[plan].maxTradesPerMonth;
  },

  // Check if user has feature access
  hasFeature(plan: PlanType, feature: string): boolean {
    return (planLimits[plan].features as unknown as string[]).includes(feature);
  },

  // Get plan features
  getPlanFeatures(plan: PlanType): string[] {
    return (planLimits[plan].features as unknown as string[]);
  },

  // Get plan restrictions (for FREE plan)
  getPlanRestrictions(plan: PlanType): string[] {
    return 'restrictions' in planLimits[plan] ? (planLimits[plan] as unknown as { restrictions: string[] }).restrictions : [];
  },

  // Format storage size for display
  formatStorageSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    
    const units = ['B', 'KB', 'MB', 'GB'];
    const unitIndex = Math.floor(Math.log(bytes) / Math.log(1024));
    const size = bytes / Math.pow(1024, unitIndex);
    
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  },

  // Get plan display info
  getPlanDisplayInfo(plan: PlanType) {
    const limits = planLimits[plan];
    
    return {
      name: plan,
      portfolios: limits.maxPortfolios === -1 ? 'Unlimited' : limits.maxPortfolios.toString(),
      trades: limits.maxTradesPerMonth === -1 ? 'Unlimited' : `${limits.maxTradesPerMonth}/month`,
      storage: limits.storageLimit === 0 ? 'No uploads' : this.formatStorageSize(limits.storageLimit),
      features: limits.features,
      restrictions: this.getPlanRestrictions(plan),
    };
  },
};

// Plan upgrade suggestions
export const upgradeReasons = {
  morePortfolios: 'Upgrade to PRO to create up to 10 portfolios or PREMIUM for unlimited portfolios',
  moreTrades: 'Upgrade to PRO or PREMIUM for unlimited trades per month',
  imageUploads: 'Upgrade to PRO (500MB) or PREMIUM (2GB) to upload trade screenshots and documents',
  realtimeData: 'Upgrade to PRO or PREMIUM for real-time market data',
  chartData: 'Upgrade to PRO or PREMIUM for advanced chart analysis',
  realtimeCharts: 'Upgrade to PREMIUM for real-time chart data and advanced analytics',
  moreStorage: 'Upgrade to PREMIUM for 2GB storage (4x more than PRO)',
};