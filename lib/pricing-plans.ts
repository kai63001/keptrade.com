export interface PricingPlan {
  id: 'free' | 'starter' | 'pro';
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  description: string;
  features: string[];
  limitations: string[];
  cta: string;
  popular?: boolean;
  badge?: string;
}

export const pricingPlans: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free',
    monthlyPrice: 0,
    yearlyPrice: 0,
    description: 'Perfect for getting started',
    features: [
      'Basic analytics',
      '15 trades per month',
      '1 playbook',
      '1 portfolio'
    ],
    limitations: [
      'No real-time data',
      'Limited multi-entry',
      'No image upload',
      'No psychology tracking'
    ],
    cta: 'Get Started'
  },
  {
    id: 'starter',
    name: 'Starter',
    monthlyPrice: 5.99,
    yearlyPrice: 59.99, // 16% discount ($71.88 -> $59.99)
    description: 'For serious traders',
    features: [
      'Unlimited trades',
      '5 playbooks',
      '3 portfolios',
      'Real-time data',
      'Full entry features',
      '500MB image upload',
      'Psychology tracking'
    ],
    limitations: [],
    cta: 'Upgrade to Starter'
  },
  {
    id: 'pro',
    name: 'Pro',
    monthlyPrice: 9.99,
    yearlyPrice: 99.99, // 16% discount ($119.88 -> $99.99)
    description: 'For professional traders',
    features: [
      'Everything in Starter',
      'Unlimited playbooks',
      'Unlimited portfolios',
      '2GB image upload',
      'Advanced analytics',
      'Priority support'
    ],
    limitations: [],
    cta: 'Upgrade to Pro',
    popular: true,
    badge: 'Most Popular'
  }
];