'use client';

import * as React from 'react';
import { Brain, Heart, Target, TrendingUp, CheckCircle2, XCircle, Calendar, CloudyIcon } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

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
  sessionNotes: string;
  onSessionNotesChange: (value: string) => void;
  className?: string;
}

// Updated emotional states with better categorization
const EMOTIONAL_STATES = [
  { value: 'confident', label: 'Confident', icon: '💪', color: 'bg-green-100 text-green-800' },
  { value: 'calm', label: 'Calm', icon: '😌', color: 'bg-blue-100 text-blue-800' },
  { value: 'focused', label: 'Focused', icon: '🎯', color: 'bg-purple-100 text-purple-800' },
  { value: 'patient', label: 'Patient', icon: '⏳', color: 'bg-indigo-100 text-indigo-800' },
  { value: 'excited', label: 'Excited', icon: '🚀', color: 'bg-orange-100 text-orange-800' },
  { value: 'neutral', label: 'Neutral', icon: '😐', color: 'bg-gray-100 text-gray-800' },
  { value: 'anxious', label: 'Anxious', icon: '😰', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'fearful', label: 'Fearful', icon: '😨', color: 'bg-red-100 text-red-800' },
  { value: 'greedy', label: 'Greedy', icon: '🤑', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'impulsive', label: 'Impulsive', icon: '⚡', color: 'bg-red-100 text-red-800' },
  { value: 'stressed', label: 'Stressed', icon: '😤', color: 'bg-red-100 text-red-800' },
  { value: 'disappointed', label: 'Disappointed', icon: '😞', color: 'bg-gray-100 text-gray-800' },
];

const MARKET_CONDITIONS = [
  { value: 'trending_up', label: 'Trending Up', icon: TrendingUp, color: 'text-green-600' },
  { value: 'trending_down', label: 'Trending Down', icon: TrendingUp, color: 'text-red-600 rotate-180' },
  { value: 'ranging', label: 'Ranging/Sideways', icon: Target, color: 'text-blue-600' },
  { value: 'volatile', label: 'High Volatility', icon: CloudyIcon, color: 'text-orange-600' },
  { value: 'calm', label: 'Low Volatility', icon: Heart, color: 'text-purple-600' },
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
  sessionNotes,
  onSessionNotesChange,
  className,
}: EmotionTrackerProps) {
  const confidenceValue = parseInt(confidenceLevel) || 5;

  const getConfidenceColor = (value: number) => {
    if (value >= 8) return 'text-green-600';
    if (value >= 6) return 'text-blue-600';
    if (value >= 4) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getConfidenceLabel = (value: number) => {
    if (value >= 9) return 'Very High';
    if (value >= 7) return 'High';
    if (value >= 5) return 'Moderate';
    if (value >= 3) return 'Low';
    return 'Very Low';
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
              value === emotion.value && emotion.color
            )}
            onClick={() => onChange(emotion.value)}
          >
            <span className="mr-2 text-base">{emotion.icon}</span>
            <span className="text-xs">{emotion.label}</span>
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
        <h3 className="font-semibold text-base">Psychology & Market Context</h3>
      </div>

      {/* Emotion Before Trade */}
      <EmotionSelector
        value={emotionBefore}
        onChange={onEmotionBeforeChange}
        label="How did you feel before entering?"
        icon={<Heart className="h-4 w-4" />}
      />

      {/* Emotion After Trade (if applicable) */}
      <EmotionSelector
        value={emotionAfter}
        onChange={onEmotionAfterChange}
        label="How do you feel now? (Optional)"
        icon={<Heart className="h-4 w-4" />}
      />

      {/* Confidence Level */}
      <div className="space-y-3">
        <Label className="text-sm font-medium flex items-center gap-2">
          <Target className="h-4 w-4" />
          Confidence Level
        </Label>
        <div className="space-y-2">
          <Slider
            value={[confidenceValue]}
            onValueChange={(value) => onConfidenceLevelChange(value[0].toString())}
            max={10}
            min={1}
            step={1}
            className="w-full"
          />
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Not confident</span>
            <span className={cn("text-sm font-medium", getConfidenceColor(confidenceValue))}>
              {confidenceValue}/10 - {getConfidenceLabel(confidenceValue)}
            </span>
            <span className="text-xs text-muted-foreground">Very confident</span>
          </div>
        </div>
      </div>

      {/* Planning & Rules */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="text-sm font-medium flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Was this trade planned?
          </Label>
          <div className="flex gap-2">
            <Button
              type="button"
              variant={wasPlanned === 'true' ? "default" : "outline"}
              size="sm"
              className={cn(
                "flex-1 justify-center gap-2",
                wasPlanned === 'true' && "bg-green-100 text-green-800 hover:bg-green-200"
              )}
              onClick={() => onWasPlannedChange('true')}
            >
              <CheckCircle2 className="h-4 w-4" />
              Yes
            </Button>
            <Button
              type="button"
              variant={wasPlanned === 'false' ? "default" : "outline"}
              size="sm"
              className={cn(
                "flex-1 justify-center gap-2",
                wasPlanned === 'false' && "bg-red-100 text-red-800 hover:bg-red-200"
              )}
              onClick={() => onWasPlannedChange('false')}
            >
              <XCircle className="h-4 w-4" />
              No
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            Followed your rules?
          </Label>
          <div className="flex gap-2">
            <Button
              type="button"
              variant={followedRules === 'true' ? "default" : "outline"}
              size="sm"
              className={cn(
                "flex-1 justify-center gap-2",
                followedRules === 'true' && "bg-green-100 text-green-800 hover:bg-green-200"
              )}
              onClick={() => onFollowedRulesChange('true')}
            >
              <CheckCircle2 className="h-4 w-4" />
              Yes
            </Button>
            <Button
              type="button"
              variant={followedRules === 'false' ? "default" : "outline"}
              size="sm"
              className={cn(
                "flex-1 justify-center gap-2",
                followedRules === 'false' && "bg-red-100 text-red-800 hover:bg-red-200"
              )}
              onClick={() => onFollowedRulesChange('false')}
            >
              <XCircle className="h-4 w-4" />
              No
            </Button>
          </div>
        </div>
      </div>

      {/* Market Condition */}
      <div className="space-y-3">
        <Label className="text-sm font-medium flex items-center gap-2">
          <TrendingUp className="h-4 w-4" />
          Market Condition
        </Label>
        <Select value={marketCondition} onValueChange={onMarketConditionChange}>
          <SelectTrigger>
            <SelectValue placeholder="Select market condition..." />
          </SelectTrigger>
          <SelectContent>
            {MARKET_CONDITIONS.map((condition) => {
              const IconComponent = condition.icon;
              return (
                <SelectItem key={condition.value} value={condition.value}>
                  <div className="flex items-center gap-2">
                    <IconComponent className={cn("h-4 w-4", condition.color)} />
                    {condition.label}
                  </div>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      {/* Session Notes */}
      <div className="space-y-2">
        <Label htmlFor="sessionNotes" className="text-sm font-medium">
          Session Notes (Optional)
        </Label>
        <Textarea
          id="sessionNotes"
          value={sessionNotes}
          onChange={(e) => onSessionNotesChange(e.target.value)}
          placeholder="Any additional thoughts about your mindset, market observations, or lessons learned..."
          rows={3}
          className="w-full resize-none"
        />
        <p className="text-xs text-muted-foreground">
          Record your thoughts for future reference and improvement
        </p>
      </div>
    </div>
  );
}