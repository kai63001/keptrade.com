import { planLimits } from '@/lib/db';

export type PlanType = 'FREE' | 'STARTER' | 'PRO';

// Check if user can perform action based on plan
export const planHelpers = {
  // Check if user can upload images
  canUploadImages(plan: PlanType): boolean {
    return plan !== 'FREE';
  },

  // Check if user can access real-time data
  canAccessRealtimeData(plan: PlanType): boolean {
    return plan === 'STARTER' || plan === 'PRO';
  },

  // Check if user can access chart data
  canAccessChartData(plan: PlanType): boolean {
    return plan === 'STARTER' || plan === 'PRO';
  },

  // Check if user can access real-time chart data
  canAccessRealtimeChartData(plan: PlanType): boolean {
    return plan === 'PRO';
  },

  // Check if user can use psychology tracking
  canUsePsychologyTracking(plan: PlanType): boolean {
    return plan === 'STARTER' || plan === 'PRO';
  },

  // Check if user can use multi-entry/exit
  canUseMultiEntry(plan: PlanType): boolean {
    return plan === 'STARTER' || plan === 'PRO';
  },

  // Check if user can use manual close
  canUseManualClose(plan: PlanType): boolean {
    return plan === 'STARTER' || plan === 'PRO';
  },

  // Check if user can import trades via CSV
  canImportTrades(plan: PlanType): boolean {
    return plan === 'STARTER' || plan === 'PRO';
  },

  // Check if user can create more playbooks
  canCreatePlaybook(plan: PlanType, currentCount: number): boolean {
    const limit = planLimits[plan].maxPlaybooks;
    return limit === -1 || currentCount < limit;
  },

  // Get max playbooks for plan
  getMaxPlaybooks(plan: PlanType): number {
    return planLimits[plan].maxPlaybooks;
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
  morePortfolios: 'Upgrade to STARTER for 3 portfolios or PRO for unlimited portfolios',
  moreTrades: 'Upgrade to STARTER or PRO for unlimited trades per month',
  imageUploads: 'Upgrade to STARTER (500MB) or PRO (2GB) to upload trade screenshots and documents',
  realtimeData: 'Upgrade to STARTER or PRO for real-time market data',
  chartData: 'Upgrade to STARTER or PRO for advanced chart analysis',
  realtimeCharts: 'Upgrade to PRO for real-time chart data and advanced analytics',
  moreStorage: 'Upgrade to PRO for 2GB storage (4x more than STARTER)',
  morePlaybooks: 'Upgrade to STARTER for 5 playbooks or PRO for unlimited playbooks',
  psychologyTracking: 'Upgrade to STARTER or PRO for psychology tracking features',
  multiEntry: 'Upgrade to STARTER or PRO for multi-entry/exit and manual close features',
};
