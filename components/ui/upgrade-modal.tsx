'use client';

import * as React from 'react';
import { Crown, Sparkles, ArrowRight, CheckCircle, Star, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useRouter } from '@/i18n/navigation';

export type FeatureType =
  | 'image-upload'
  | 'psychology-tracking'
  | 'advanced-features'
  | 'multiple-targets'
  | 'manual-closes'
  | 'playbook-rules'
  | 'unlimited-trades'
  | 'priority-support'
  | 'real-time-data'
  | 'full-entry-features'
  | 'advanced-analytics'
  | 'unlimited-portfolios'
  | 'csv-import';

export interface FeatureInfo {
  title: string;
  description: string;
  icon: React.ReactNode;
  benefits: string[];
  requiredPlan: 'STARTER' | 'PRO';
}

const featureConfig: Record<FeatureType, FeatureInfo> = {
  'image-upload': {
    title: 'Image Upload',
    description: 'Upload screenshots and charts to your trades (500MB storage)',
    icon: <Zap className="w-5 h-5" />,
    benefits: ['500MB storage space', 'Visual trade documentation', 'Screenshot annotations', 'Chart analysis uploads'],
    requiredPlan: 'STARTER'
  },
  'psychology-tracking': {
    title: 'Psychology Tracking',
    description: 'Track emotional state and trade psychology',
    icon: <Star className="w-5 h-5" />,
    benefits: ['Emotion tracking', 'Confidence scoring', 'Market condition logging', 'Trading journal insights'],
    requiredPlan: 'STARTER'
  },
  'advanced-features': {
    title: 'Advanced Features',
    description: 'Unlock powerful trading tools and analytics',
    icon: <Sparkles className="w-5 h-5" />,
    benefits: ['Multiple take profit targets', 'Manual position closes', 'Advanced risk management', 'Full trade analysis'],
    requiredPlan: 'STARTER'
  },
  'multiple-targets': {
    title: 'Multiple Take Profits',
    description: 'Set multiple take profit targets for your trades',
    icon: <CheckCircle className="w-5 h-5" />,
    benefits: ['Unlimited take profit targets', 'Flexible allocation', 'Better risk management', 'Automated position sizing'],
    requiredPlan: 'STARTER'
  },
  'manual-closes': {
    title: 'Manual Close Positions',
    description: 'Manually close trade positions at any time',
    icon: <ArrowRight className="w-5 h-5" />,
    benefits: ['Unlimited manual closes', 'Partial closes', 'Precise exit control', 'Position management'],
    requiredPlan: 'STARTER'
  },
  'playbook-rules': {
    title: 'Unlimited Playbooks',
    description: 'Create unlimited trading playbooks (vs 5 in STARTER)',
    icon: <Crown className="w-5 h-5" />,
    benefits: ['Unlimited playbooks', 'Custom trading rules', 'Rule compliance tracking', 'Trading strategy library'],
    requiredPlan: 'PRO'
  },
  'unlimited-trades': {
    title: 'Unlimited Trades',
    description: 'Remove 15 trade/month limit and trade without restrictions',
    icon: <Zap className="w-5 h-5" />,
    benefits: ['Unlimited trades per month', 'No monthly caps', 'Full trading freedom', 'Complete trading history'],
    requiredPlan: 'STARTER'
  },
  'priority-support': {
    title: 'Priority Support',
    description: 'Get priority customer support and feature requests',
    icon: <Star className="w-5 h-5" />,
    benefits: ['24h response time', 'Priority feature requests', 'Personal assistance', 'Direct support access'],
    requiredPlan: 'PRO'
  },
  'real-time-data': {
    title: 'Real-Time Data',
    description: 'Access real-time market data and live analytics',
    icon: <ArrowRight className="w-5 h-5" />,
    benefits: ['Live market data', 'Real-time analytics', 'Instant price updates', 'Market condition monitoring'],
    requiredPlan: 'STARTER'
  },
  'full-entry-features': {
    title: 'Full Entry Features',
    description: 'Complete trade entry capabilities with advanced options',
    icon: <CheckCircle className="w-5 h-5" />,
    benefits: ['Advanced order types', 'Full position management', 'Complex entry strategies', 'Complete trade controls'],
    requiredPlan: 'STARTER'
  },
  'advanced-analytics': {
    title: 'Advanced Analytics',
    description: 'Advanced trading analytics and performance insights',
    icon: <Sparkles className="w-5 h-5" />,
    benefits: ['Performance analytics', 'Win rate statistics', 'Profit/loss analysis', 'Trading pattern recognition'],
    requiredPlan: 'STARTER'
  },
  'unlimited-portfolios': {
    title: 'Unlimited Portfolios',
    description: 'Create unlimited trading portfolios (vs 3 in STARTER)',
    icon: <Crown className="w-5 h-5" />,
    benefits: ['Unlimited portfolios', 'Portfolio diversification', 'Performance tracking by portfolio', 'Organized trading structure'],
    requiredPlan: 'PRO'
  },
  'csv-import': {
    title: 'CSV Import',
    description: 'Import trades from MT4/MT5 CSV files (up to 500 rows)',
    icon: <Zap className="w-5 h-5" />,
    benefits: ['Import from MT4/MT5', 'Bulk trade import (500 rows)', 'Automatic format detection', 'Fast portfolio setup'],
    requiredPlan: 'STARTER'
  }
};

interface UpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feature: FeatureType;
  customMessage?: string;
  currentPlan?: string;
  className?: string;
  onUpgrade?: () => void;
}

/**
 * Render an upgrade modal displaying feature-specific details and upgrade actions.
 *
 * The modal shows the selected feature's title, description, benefits, required plan,
 * pricing cards, and an optional current plan banner. Clicking "Upgrade Now" navigates
 * to /dashboard/upgrade, closes the modal, and then invokes `onUpgrade` if provided.
 *
 * @param open - Whether the dialog is visible
 * @param onOpenChange - Callback to change the dialog open state; called with the new state (e.g., `false` to close)
 * @param feature - The feature key used to look up content in the feature configuration
 * @param customMessage - Optional message to replace the default requirement description
 * @param currentPlan - Optional name of the user's current plan; shown when provided and not "free"
 * @param className - Optional additional CSS classes applied to the dialog content container
 * @param onUpgrade - Optional callback invoked after initiating the upgrade flow (after navigation and closing the modal)
 * @returns A React element representing the upgrade modal
 */
export function UpgradeModal({
  open,
  onOpenChange,
  feature,
  customMessage,
  currentPlan,
  className,
  onUpgrade
}: UpgradeModalProps) {
  const featureInfo = featureConfig[feature];
  const router = useRouter();

  const handleUpgrade = () => {
    router.push('/dashboard/upgrade');
    onOpenChange(false);
    onUpgrade?.();
  };
  

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn(
        "max-w-lg p-0 gap-0 overflow-hidden",
        "border-0 bg-gradient-to-br from-white via-white to-neutral-50 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-800",
        className
      )}>
        {/* Header with gradient background */}
        <div className={cn(
          "relative px-6 py-8 text-center",
          "bg-gradient-to-br from-amber-500/10 via-amber-600/5 to-orange-500/10",
          "dark:from-amber-500/20 dark:via-amber-600/10 dark:to-orange-500/20",
          "border-b border-amber-200/20 dark:border-amber-700/20"
        )}>
          <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl shadow-lg">
            <Crown className="w-8 h-8 text-white" />
          </div>

          <DialogTitle className="text-2xl font-bold text-neutral-900 dark:text-white mb-2">
            Upgrade Required
          </DialogTitle>

          <DialogDescription className="text-base text-neutral-600 dark:text-neutral-300 max-w-sm mx-auto">
            {customMessage || (
              <>
                This feature requires a <span className="font-semibold text-amber-600 dark:text-amber-400">
                  {featureInfo.requiredPlan}
                </span> plan or higher.
              </>
            )}
          </DialogDescription>
        </div>

        {/* Feature details */}
        <div className="p-6 space-y-6">
          {/* Feature card */}
          <div className="bg-neutral-50 dark:bg-neutral-800/50 rounded-xl p-4 border border-neutral-200 dark:border-neutral-700">
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-10 h-10 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
                <div className="text-amber-600 dark:text-amber-400">
                  {featureInfo.icon}
                </div>
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-neutral-900 dark:text-white mb-1">
                  {featureInfo.title}
                </h4>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {featureInfo.description}
                </p>
              </div>
              <Badge variant="secondary" className="bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
                {featureInfo.requiredPlan}
              </Badge>
            </div>
          </div>

          {/* Benefits list */}
          <div className="space-y-3">
            <h5 className="font-medium text-neutral-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              What you&apos;ll unlock:
            </h5>
            <div className="space-y-2">
              {featureInfo.benefits.map((benefit, index) => (
                <div key={index} className="flex items-center gap-3">
                  <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                  <span className="text-sm text-neutral-700 dark:text-neutral-300">
                    {benefit}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing information */}
          <div className="bg-neutral-50 dark:bg-neutral-800/50 rounded-xl p-4 border border-neutral-200 dark:border-neutral-700">
            <div className="flex items-center justify-between mb-3">
              <h5 className="font-semibold text-neutral-900 dark:text-white">Pricing</h5>
              <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300">
                Save 16% yearly
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className={cn(
                "rounded-lg p-3 border",
                featureInfo.requiredPlan === 'STARTER'
                  ? "border-amber-300 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-700"
                  : "border-neutral-200 dark:border-neutral-700"
              )}>
                <div className="text-sm font-medium text-neutral-900 dark:text-white">
                  {featureInfo.requiredPlan}
                </div>
                <div className="text-xs text-neutral-600 dark:text-neutral-400">
                  ${featureInfo.requiredPlan === 'STARTER' ? '5.99' : '9.99'}/month
                </div>
                <div className="text-xs text-green-600 dark:text-green-400">
                  ${featureInfo.requiredPlan === 'STARTER' ? '59.99' : '99.99'}/year
                </div>
              </div>

              <div className="bg-neutral-100 dark:bg-neutral-800 rounded-lg p-3 border border-neutral-200 dark:border-neutral-700">
                <div className="text-sm font-medium text-neutral-900 dark:text-white">
                  Free Plan
                </div>
                <div className="text-xs text-neutral-600 dark:text-neutral-400">
                  15 trades/month
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-500">
                  Limited features
                </div>
              </div>
            </div>
          </div>

          {/* Current plan indicator */}
          {currentPlan && currentPlan.toLowerCase() !== 'free' && (
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 border border-blue-200 dark:border-blue-800">
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Current plan: <span className="font-semibold">{currentPlan}</span>
              </p>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
              size="lg"
            >
              Maybe Later
            </Button>
            <Button
              onClick={handleUpgrade}
              className="flex-1 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white"
              size="lg"
            >
              <Crown className="w-4 h-4 mr-2" />
              Upgrade Now
            </Button>
          </div>

          {/* Additional info */}
          <div className="text-center">
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-2">
              Cancel anytime • No hidden fees • Instant access
            </p>
            <div className="flex items-center justify-center gap-4 text-xs text-neutral-500 dark:text-neutral-400">
              <div className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-green-500" />
                Secure payment
              </div>
              <div className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-green-500" />
                Premium support
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}