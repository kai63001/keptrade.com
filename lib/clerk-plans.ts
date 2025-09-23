/**
 * Clerk billing plans configuration
 * Maps our internal pricing plans to Clerk's billing system
 */

export interface ClerkPlanConfig {
  id: 'free' | 'starter' | 'pro';
  clerkPlanId: string; // This would be the actual plan ID in Clerk's system
  name: string;
  description: string;
  price: {
    monthly: number;
    yearly: number;
  };
  currency: string;
  features: string[];
  metadata?: {
    tier: string;
    max_trades?: number;
    max_playbooks?: number;
    max_portfolios?: number;
    has_realtime_data?: boolean;
    image_upload_limit_mb?: number;
    has_advanced_analytics?: boolean;
    priority_support?: boolean;
  };
}

export const clerkPlans: ClerkPlanConfig[] = [
  {
    id: 'free',
    clerkPlanId: 'free_plan', // This would be configured in Clerk dashboard
    name: 'Free',
    description: 'Perfect for getting started with trading journal',
    price: {
      monthly: 0,
      yearly: 0,
    },
    currency: 'USD',
    features: [
      'Basic analytics',
      '15 trades per month',
      '1 playbook',
      '1 portfolio',
    ],
    metadata: {
      tier: 'free',
      max_trades: 15,
      max_playbooks: 1,
      max_portfolios: 1,
      has_realtime_data: false,
      image_upload_limit_mb: 0,
      has_advanced_analytics: false,
      priority_support: false,
    },
  },
  {
    id: 'starter',
    clerkPlanId: 'starter_plan', // This would be configured in Clerk dashboard
    name: 'Starter',
    description: 'For serious traders who need more features',
    price: {
      monthly: 5.99,
      yearly: 59.99, // 16% discount
    },
    currency: 'USD',
    features: [
      'Unlimited trades',
      '5 playbooks',
      '3 portfolios',
      'Real-time data',
      'Full entry features',
      '500MB image upload',
      'Psychology tracking',
    ],
    metadata: {
      tier: 'starter',
      max_trades: -1, // unlimited
      max_playbooks: 5,
      max_portfolios: 3,
      has_realtime_data: true,
      image_upload_limit_mb: 500,
      has_advanced_analytics: false,
      priority_support: false,
    },
  },
  {
    id: 'pro',
    clerkPlanId: 'pro_plan', // This would be configured in Clerk dashboard
    name: 'Pro',
    description: 'For professional traders with maximum features',
    price: {
      monthly: 9.99,
      yearly: 99.99, // 16% discount
    },
    currency: 'USD',
    features: [
      'Everything in Starter',
      'Unlimited playbooks',
      'Unlimited portfolios',
      '2GB image upload',
      'Advanced analytics',
      'Priority support',
    ],
    metadata: {
      tier: 'pro',
      max_trades: -1, // unlimited
      max_playbooks: -1, // unlimited
      max_portfolios: -1, // unlimited
      has_realtime_data: true,
      image_upload_limit_mb: 2048,
      has_advanced_analytics: true,
      priority_support: true,
    },
  },
];

/**
 * Map Clerk subscription status to our internal plan structure
 */
export function mapClerkSubscriptionToPlan(clerkSubscription: {
  planId?: string;
  status?: string;
} | null): ClerkPlanConfig | null {
  if (!clerkSubscription || !clerkSubscription.planId) {
    return clerkPlans[0]; // Default to free plan
  }

  return clerkPlans.find(plan => plan.clerkPlanId === clerkSubscription.planId) || null;
}

/**
 * Get plan features by plan ID
 */
export function getPlanFeatures(planId: 'free' | 'starter' | 'pro') {
  const plan = clerkPlans.find(p => p.id === planId);
  return plan?.metadata || {};
}

/**
 * Check if user has access to a specific feature
 */
export function hasFeatureAccess(
  userPlan: 'free' | 'starter' | 'pro',
  feature: keyof ClerkPlanConfig['metadata']
): boolean {
  const plan = clerkPlans.find(p => p.id === userPlan);
  if (!plan || !plan.metadata) return false;

  const featureValue = plan.metadata[feature];

  // Handle unlimited values (-1)
  if (typeof featureValue === 'number' && featureValue === -1) return true;

  // Handle boolean features
  if (typeof featureValue === 'boolean') return featureValue;

  // Handle numeric limits (would need to compare against current usage)
  return typeof featureValue === 'number' && featureValue > 0;
}