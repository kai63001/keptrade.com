'use client';

import * as React from 'react';
import { Brain, Heart, Target, TrendingUp, CheckCircle2, XCircle, Calendar, CloudyIcon, Crown } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useUserPlan } from '@/hooks/useUserPlan';

interface EmotionTrackerProps {
  emotionBefore: string;
  onEmotionBeforeChange: (value: string) => void;
  emotionAfter: string;
  onEmotionAfterChange: (value: string) => void;
  confidenceLevel: string;
  onConfidenceLevelChange: (value: string) => void;
  wasPlanned: string;
  onWasPlannedChange: (value: string) => void;
  followedRules: string;
  onFollowedRulesChange: (value: string) => void;
  marketCondition: string;
  onMarketConditionChange: (value: string) => void;
  className?: string;
}

// Updated emotional states with better categorization
const EMOTIONAL_STATES = [
  { value: 'confident', key: 'confident', icon: '💪', color: 'bg-green-100 text-green-800' },
  { value: 'calm', key: 'calm', icon: '😌', color: 'bg-blue-100 text-blue-800' },
  { value: 'focused', key: 'focused', icon: '🎯', color: 'bg-purple-100 text-purple-800' },
  { value: 'patient', key: 'patient', icon: '⏳', color: 'bg-indigo-100 text-indigo-800' },
  { value: 'excited', key: 'excited', icon: '🚀', color: 'bg-orange-100 text-orange-800' },
  { value: 'neutral', key: 'neutral', icon: '😐', color: 'bg-gray-100 text-gray-800' },
  { value: 'anxious', key: 'anxious', icon: '😰', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'fearful', key: 'fearful', icon: '😨', color: 'bg-red-100 text-red-800' },
  { value: 'greedy', key: 'greedy', icon: '🤑', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'impulsive', key: 'impulsive', icon: '⚡', color: 'bg-red-100 text-red-800' },
  { value: 'stressed', key: 'stressed', icon: '😤', color: 'bg-red-100 text-red-800' },
  { value: 'disappointed', key: 'disappointed', icon: '😞', color: 'bg-gray-100 text-gray-800' },
];

const MARKET_CONDITIONS = [
  { value: 'bullish', key: 'bullish', icon: TrendingUp, color: 'text-green-600' },
  { value: 'bearish', key: 'bearish', icon: TrendingUp, color: 'text-red-600 rotate-180' },
  { value: 'sideways', key: 'sideways', icon: Target, color: 'text-blue-600' },
  { value: 'volatile', key: 'volatile', icon: CloudyIcon, color: 'text-orange-600' },
  { value: 'calm', key: 'calm', icon: Heart, color: 'text-purple-600' },
];

export function EmotionTracker({
  emotionBefore,
  onEmotionBeforeChange,
  emotionAfter,
  onEmotionAfterChange,
  confidenceLevel,
  onConfidenceLevelChange,
  wasPlanned,
  onWasPlannedChange,
  followedRules,
  onFollowedRulesChange,
  marketCondition,
  onMarketConditionChange,
  className,
}: EmotionTrackerProps) {
  const t = useTranslations('trades.modal.psychology');
  const confidenceValue = parseInt(confidenceLevel) || 5;
  const { data: userPlan, isLoading } = useUserPlan();
  const [showUpgradeModal, setShowUpgradeModal] = React.useState(false);

  const canUsePsychology = userPlan?.limits?.canUsePsychologyTracking || false;

  const handlePsychologyInteraction = () => {
    if (!canUsePsychology && !isLoading) {
      setShowUpgradeModal(true);
    }
  };

  const getConfidenceColor = (value: number) => {
    if (value >= 8) return 'text-green-600';
    if (value >= 6) return 'text-blue-600';
    if (value >= 4) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getConfidenceLabel = (value: number) => {
    if (value >= 9) return t('confidenceScale.veryConfident');
    if (value >= 7) return t('confidenceScale.veryConfident');
    if (value >= 5) return t('confidenceScale.moderate');
    if (value >= 3) return t('confidenceScale.notConfident');
    return t('confidenceScale.notConfident');
  };

  const EmotionSelector = ({
    value,
    onChange,
    label,
    icon
  }: {
    value: string;
    onChange: (value: string) => void;
    label: string;
    icon: React.ReactNode;
  }) => (
    <div className="space-y-3">
      <Label className="text-sm font-medium flex items-center gap-2">
        {icon}
        {label}
      </Label>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {EMOTIONAL_STATES.map((emotion) => (
          <Button
            key={emotion.value}
            type="button"
            variant={value === emotion.value ? "default" : "outline"}
            size="sm"
            className={cn(
              "justify-start h-auto p-3 transition-all",
              value === emotion.value && emotion.color,
              !canUsePsychology && !isLoading && "opacity-60 cursor-not-allowed"
            )}
            onClick={() => {
              if (!canUsePsychology && !isLoading) {
                handlePsychologyInteraction();
                return;
              }
              onChange(emotion.value);
            }}
            disabled={!canUsePsychology && !isLoading}
          >
            <span className="mr-2 text-base">{emotion.icon}</span>
            <span className="text-xs">{t(`emotions.${emotion.key}`)}</span>
          </Button>
        ))}
      </div>
    </div>
  );

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex items-center gap-2 pb-2 border-b">
        <Brain className="h-5 w-5 text-muted-foreground" />
        <h3 className="font-semibold text-base">{t('title')}</h3>
        {!canUsePsychology && !isLoading && (
          <div className="ml-auto flex items-center gap-1">
            <Crown className="h-4 w-4 text-amber-600" />
            <span className="text-xs text-amber-600 font-medium">STARTER+</span>
          </div>
        )}
      </div>

      {/* Emotion Before Trade */}
      <EmotionSelector
        value={emotionBefore}
        onChange={onEmotionBeforeChange}
        label={t('emotionBefore')}
        icon={<Heart className="h-4 w-4" />}
      />

      {/* Emotion After Trade (if applicable) */}
      <EmotionSelector
        value={emotionAfter}
        onChange={onEmotionAfterChange}
        label={t('emotionAfter')}
        icon={<Heart className="h-4 w-4" />}
      />

      {/* Confidence Level */}
      <div className="space-y-3">
        <Label className="text-sm font-medium flex items-center gap-2">
          <Target className="h-4 w-4" />
          {t('confidence')}
        </Label>
        <div className="space-y-2">
          <Slider
            value={[confidenceValue]}
            onValueChange={(value) => {
              if (!canUsePsychology && !isLoading) {
                handlePsychologyInteraction();
                return;
              }
              onConfidenceLevelChange(value[0].toString());
            }}
            max={10}
            min={1}
            step={1}
            className={cn(
              "w-full",
              !canUsePsychology && !isLoading && "opacity-60 cursor-not-allowed"
            )}
            disabled={!canUsePsychology && !isLoading}
          />
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">{t('confidenceScale.notConfident')}</span>
            <span className={cn("text-sm font-medium", getConfidenceColor(confidenceValue))}>
              {confidenceValue}/10 - {getConfidenceLabel(confidenceValue)}
            </span>
            <span className="text-xs text-muted-foreground">{t('confidenceScale.veryConfident')}</span>
          </div>
        </div>
      </div>

      {/* Planning & Rules */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="text-sm font-medium flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            {t('wasPlanned')}
          </Label>
          <div className="flex gap-2">
            <Button
              type="button"
              variant={wasPlanned === 'true' ? "default" : "outline"}
              size="sm"
              className={cn(
                "flex-1 justify-center gap-2",
                wasPlanned === 'true' && "bg-green-100 text-green-800 hover:bg-green-200",
                !canUsePsychology && !isLoading && "opacity-60 cursor-not-allowed"
              )}
              onClick={() => {
                if (!canUsePsychology && !isLoading) {
                  handlePsychologyInteraction();
                  return;
                }
                onWasPlannedChange('true');
              }}
              disabled={!canUsePsychology && !isLoading}
            >
              <CheckCircle2 className="h-4 w-4" />
              {t('plannedOptions.yes')}
            </Button>
            <Button
              type="button"
              variant={wasPlanned === 'false' ? "default" : "outline"}
              size="sm"
              className={cn(
                "flex-1 justify-center gap-2",
                wasPlanned === 'false' && "bg-red-100 text-red-800 hover:bg-red-200",
                !canUsePsychology && !isLoading && "opacity-60 cursor-not-allowed"
              )}
              onClick={() => {
                if (!canUsePsychology && !isLoading) {
                  handlePsychologyInteraction();
                  return;
                }
                onWasPlannedChange('false');
              }}
              disabled={!canUsePsychology && !isLoading}
            >
              <XCircle className="h-4 w-4" />
              {t('plannedOptions.no')}
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {t('followedRules')}
          </Label>
          <div className="flex gap-2">
            <Button
              type="button"
              variant={followedRules === 'true' ? "default" : "outline"}
              size="sm"
              className={cn(
                "flex-1 justify-center gap-2",
                followedRules === 'true' && "bg-green-100 text-green-800 hover:bg-green-200",
                !canUsePsychology && !isLoading && "opacity-60 cursor-not-allowed"
              )}
              onClick={() => {
                if (!canUsePsychology && !isLoading) {
                  handlePsychologyInteraction();
                  return;
                }
                onFollowedRulesChange('true');
              }}
              disabled={!canUsePsychology && !isLoading}
            >
              <CheckCircle2 className="h-4 w-4" />
              {t('plannedOptions.yes')}
            </Button>
            <Button
              type="button"
              variant={followedRules === 'false' ? "default" : "outline"}
              size="sm"
              className={cn(
                "flex-1 justify-center gap-2",
                followedRules === 'false' && "bg-red-100 text-red-800 hover:bg-red-200",
                !canUsePsychology && !isLoading && "opacity-60 cursor-not-allowed"
              )}
              onClick={() => {
                if (!canUsePsychology && !isLoading) {
                  handlePsychologyInteraction();
                  return;
                }
                onFollowedRulesChange('false');
              }}
              disabled={!canUsePsychology && !isLoading}
            >
              <XCircle className="h-4 w-4" />
              {t('plannedOptions.no')}
            </Button>
          </div>
        </div>
      </div>

      {/* Market Condition */}
      <div className="space-y-3">
        <Label className="text-sm font-medium flex items-center gap-2">
          <TrendingUp className="h-4 w-4" />
          {t('market')}
        </Label>
        <Select
          value={marketCondition}
          onValueChange={(value) => {
            if (!canUsePsychology && !isLoading) {
              handlePsychologyInteraction();
              return;
            }
            onMarketConditionChange(value);
          }}
          disabled={!canUsePsychology && !isLoading}
        >
          <SelectTrigger className={cn(!canUsePsychology && !isLoading && "opacity-60 cursor-not-allowed")}>
            <SelectValue placeholder={t('marketPlaceholder')} />
          </SelectTrigger>
          <SelectContent>
            {MARKET_CONDITIONS.map((condition) => {
              const IconComponent = condition.icon;
              return (
                <SelectItem key={condition.value} value={condition.value}>
                  <div className="flex items-center gap-2">
                    <IconComponent className={cn("h-4 w-4", condition.color)} />
                    {t(`marketConditions.${condition.key}`)}
                  </div>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      {/* Upgrade Modal */}
      <Dialog open={showUpgradeModal} onOpenChange={setShowUpgradeModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-amber-600" />
              Upgrade Required
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Psychology tracking requires a <span className="font-semibold">STARTER</span> or <span className="font-semibold">PRO</span> plan.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowUpgradeModal(false)} className="flex-1">
                Maybe Later
              </Button>
              <Button onClick={() => window.location.href = '/dashboard/upgrade'} className="flex-1">
                Upgrade Now
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
