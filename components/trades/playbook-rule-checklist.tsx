'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { 
  Target, 
  ArrowUpRight, 
  Shield, 
  Clock, 
  TrendingUp,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Check,
  X,
  Info
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MultiSelect } from '@/components/ui/multi-select';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';

interface TradingRule {
  id: string;
  rule: string;
}

interface RuleGroup {
  id: string;
  name: string;
  type: 'entryRules' | 'exitRules' | 'riskManagement' | 'marketCondition' | 'timeframe' | 'custom';
  rules: TradingRule[];
}

interface Playbook {
  id: string;
  name: string;
  description?: string;
  tradingRules?: string;
  isActive: boolean;
}

interface RuleCompletionData {
  ruleId: string;
  completed: boolean;
  note?: string;
}

interface PlaybookRuleChecklistProps {
  playbooks: Playbook[];
  selectedPlaybookIds?: string[];
  onPlaybookSelect: (playbookIds: string[]) => void;
  ruleCompletionData?: RuleCompletionData[];
  onRuleCompletionChange?: (data: RuleCompletionData[]) => void;
  overallCompliance?: 'all' | 'partial' | 'none';
  onOverallComplianceChange?: (compliance: 'all' | 'partial' | 'none') => void;
  complianceNotes?: string;
  onComplianceNotesChange?: (notes: string) => void;
  readOnly?: boolean;
  showProgress?: boolean;
  showCompliance?: boolean;
  allowMultiple?: boolean;
  className?: string;
}

const ruleGroupTypes = [
  { value: 'entryRules', label: 'Entry Criteria', icon: Target, color: 'text-green-600' },
  { value: 'exitRules', label: 'Exit Criteria', icon: ArrowUpRight, color: 'text-red-600' },
  { value: 'riskManagement', label: 'Risk Management', icon: Shield, color: 'text-blue-600' },
  { value: 'marketCondition', label: 'Market Conditions', icon: TrendingUp, color: 'text-purple-600' },
  { value: 'timeframe', label: 'Timeframe Rules', icon: Clock, color: 'text-orange-600' },
  { value: 'custom', label: 'Custom Rules', icon: BookOpen, color: 'text-gray-600' },
] as const;

export function PlaybookRuleChecklist({
  playbooks,
  selectedPlaybookIds = [],
  onPlaybookSelect,
  ruleCompletionData = [],
  onRuleCompletionChange,
  overallCompliance = 'none',
  onOverallComplianceChange,
  complianceNotes = '',
  onComplianceNotesChange,
  readOnly = false,
  showProgress = true,
  showCompliance = true,
  allowMultiple = false,
  className,
}: PlaybookRuleChecklistProps) {
  const t = useTranslations('playbook.ruleChecklist');
  
  const [expandedGroups, setExpandedGroups] = React.useState<Record<string, boolean>>({});

  const selectedPlaybooks = React.useMemo(() => {
    return playbooks.filter(p => selectedPlaybookIds.includes(p.id));
  }, [playbooks, selectedPlaybookIds]);

  const ruleGroups = React.useMemo((): RuleGroup[] => {
    const allRuleGroups: RuleGroup[] = [];
    
    selectedPlaybooks.forEach(playbook => {
      if (playbook.tradingRules) {
        try {
          const parsed = JSON.parse(playbook.tradingRules);
          if (Array.isArray(parsed)) {
            // Add playbook name to group names to avoid conflicts
            const prefixedGroups = parsed.map(group => ({
              ...group,
              id: `${playbook.id}-${group.id}`,
              name: `[${playbook.name}] ${group.name}`,
              rules: group.rules?.map((rule: TradingRule) => ({
                ...rule,
                id: `${playbook.id}-${group.id}-${rule.id}`
              })) || []
            }));
            allRuleGroups.push(...prefixedGroups);
          }
        } catch (error) {
          console.error('Error parsing trading rules for', playbook.name, ':', error);
        }
      }
    });
    return allRuleGroups;
  }, [selectedPlaybooks]);

  const progressStats = React.useMemo(() => {
    const totalRules = ruleGroups.reduce((sum, group) => sum + group.rules.length, 0);
    const completedRules = ruleCompletionData.filter(r => r.completed).length;
    const progress = totalRules > 0 ? Math.round((completedRules / totalRules) * 100) : 0;

    const groupStats = ruleGroups.map(group => {
      const groupRules = group.rules.length;
      const groupCompleted = ruleCompletionData.filter(r => 
        group.rules.some(rule => rule.id === r.ruleId) && r.completed
      ).length;
      
      return {
        groupId: group.id,
        total: groupRules,
        completed: groupCompleted,
        progress: groupRules > 0 ? Math.round((groupCompleted / groupRules) * 100) : 0,
      };
    });

    return {
      total: totalRules,
      completed: completedRules,
      progress,
      groups: groupStats,
    };
  }, [ruleGroups, ruleCompletionData]);

  const toggleRuleCompletion = (ruleId: string, completed: boolean) => {
    if (readOnly || !onRuleCompletionChange) return;

    const updatedData = [...ruleCompletionData];
    const existingIndex = updatedData.findIndex(r => r.ruleId === ruleId);

    if (existingIndex >= 0) {
      updatedData[existingIndex] = { ...updatedData[existingIndex], completed };
    } else {
      updatedData.push({ ruleId, completed });
    }

    onRuleCompletionChange(updatedData);
  };

  const toggleGroupExpansion = (groupId: string) => {
    setExpandedGroups(prev => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const getRuleGroupIcon = (type: string) => {
    const config = ruleGroupTypes.find(t => t.value === type);
    if (!config) return <BookOpen className="h-4 w-4" />;
    const Icon = config.icon;
    return <Icon className={cn("h-4 w-4", config.color)} />;
  };

  const getRuleCompletionStatus = (ruleId: string) => {
    return ruleCompletionData.find(r => r.ruleId === ruleId)?.completed || false;
  };

  const activePlaybooks = playbooks.filter(p => p.isActive);

  if (activePlaybooks.length === 0) {
    return (
      <Card className={className}>
        <CardContent className="p-6 text-center">
          <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-sm text-muted-foreground mb-2">{t('noActivePlaybooks')}</p>
          <Button variant="outline" size="sm">
            {t('createPlaybook')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Target className="h-5 w-5" />
          {t('title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Playbook Selector */}
        <div className="space-y-2">
          <Label>{allowMultiple ? t('selectPlaybooks') : t('selectPlaybook')}</Label>
          {allowMultiple ? (
            <MultiSelect
              options={activePlaybooks.map(playbook => ({
                label: playbook.name,
                value: playbook.id,
                description: playbook.description,
                icon: <Target className="h-4 w-4" />,
              }))}
              selected={selectedPlaybookIds}
              onChange={onPlaybookSelect}
              placeholder={t('noPlaybookSelected')}
              searchPlaceholder={t('selectPlaybooks')}
              emptyMessage={t('noActivePlaybooks')}
              disabled={readOnly}
              maxItems={10}
            />
          ) : (
            <Select 
              value={selectedPlaybookIds[0] || ''} 
              onValueChange={(value) => onPlaybookSelect(value ? [value] : [])}
              disabled={readOnly}
            >
              <SelectTrigger>
                <SelectValue placeholder={t('noPlaybookSelected')} />
              </SelectTrigger>
              <SelectContent>
                {activePlaybooks.map((playbook) => (
                  <SelectItem key={playbook.id} value={playbook.id}>
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      <div>
                        <div className="font-medium">{playbook.name}</div>
                        {playbook.description && (
                          <div className="text-xs text-muted-foreground">{playbook.description}</div>
                        )}
                      </div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Progress Overview */}
        {selectedPlaybooks.length > 0 && showProgress && (
          <div className="space-y-3 p-3 bg-muted/20 rounded-lg">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{t('progress')}</span>
              <span className="text-muted-foreground">
                {t('overallProgress', { progress: progressStats.progress })}
              </span>
            </div>
            <Progress value={progressStats.progress} className="h-2" />
            <div className="grid grid-cols-2 gap-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Check className="h-3 w-3 text-green-600" />
                {t('completed')}: {progressStats.completed}
              </div>
              <div className="flex items-center gap-1">
                <Info className="h-3 w-3 text-blue-600" />
                {t('total')}: {progressStats.total}
              </div>
            </div>
          </div>
        )}

        {/* Rule Groups */}
        {selectedPlaybooks.length > 0 && ruleGroups.length > 0 ? (
          <div className="space-y-3">
            {ruleGroups.map((group) => {
              const isExpanded = expandedGroups[group.id] ?? true;
              const groupStats = progressStats.groups.find(g => g.groupId === group.id);

              return (
                <Collapsible
                  key={group.id}
                  open={isExpanded}
                  onOpenChange={() => toggleGroupExpansion(group.id)}
                >
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="ghost"
                      className="w-full justify-start p-3 h-auto hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-3 flex-1 text-left">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        )}
                        {getRuleGroupIcon(group.type)}
                        <div className="flex-1">
                          <div className="font-medium text-sm">{group.name}</div>
                          {groupStats && (
                            <div className="text-xs text-muted-foreground">
                              {t('groupProgress', { 
                                completed: groupStats.completed, 
                                total: groupStats.total 
                              })}
                            </div>
                          )}
                        </div>
                        {groupStats && showProgress && (
                          <Badge 
                            variant={groupStats.progress === 100 ? 'default' : 'secondary'}
                            className="text-xs"
                          >
                            {groupStats.progress}%
                          </Badge>
                        )}
                      </div>
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="px-6 pb-3">
                    {group.rules.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-2">
                        {t('noRulesInGroup')}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {group.rules.map((rule) => {
                          const isCompleted = getRuleCompletionStatus(rule.id);
                          
                          return (
                            <div
                              key={rule.id}
                              className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/30 transition-colors"
                            >
                              <Checkbox
                                checked={isCompleted}
                                onCheckedChange={(checked) => 
                                  toggleRuleCompletion(rule.id, !!checked)
                                }
                                disabled={readOnly}
                                className="mt-1"
                                aria-label={isCompleted ? t('uncheckRule') : t('checkRule')}
                              />
                              <div className="flex-1 min-w-0">
                                <p className={cn(
                                  "text-sm leading-relaxed",
                                  isCompleted && "line-through text-muted-foreground"
                                )}>
                                  {rule.rule}
                                </p>
                              </div>
                              {isCompleted && (
                                <Check className="h-4 w-4 text-green-600 mt-1 flex-shrink-0" />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CollapsibleContent>
                </Collapsible>
              );
            })}
          </div>
        ) : selectedPlaybooks.length > 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <BookOpen className="h-8 w-8 mx-auto mb-2" />
            <p className="text-sm">Selected playbooks have no rules defined.</p>
          </div>
        ) : null}

        {/* Overall Compliance */}
        {selectedPlaybooks.length > 0 && !readOnly && showCompliance && onOverallComplianceChange && (
          <div className="space-y-3 pt-3 border-t">
            <Label>Rule Compliance</Label>
            <Select 
              value={overallCompliance} 
              onValueChange={(value: 'all' | 'partial' | 'none') => onOverallComplianceChange(value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('followedAllRules')}</SelectItem>
                <SelectItem value="partial">{t('partiallyFollowed')}</SelectItem>
                <SelectItem value="none">{t('didNotFollow')}</SelectItem>
              </SelectContent>
            </Select>
            
            {(overallCompliance === 'partial' || overallCompliance === 'none') && (
              <div className="space-y-2">
                <Label htmlFor="compliance-notes" className="text-xs">
                  {t('ruleComplianceNote')}
                </Label>
                <Textarea
                  id="compliance-notes"
                  value={complianceNotes}
                  onChange={(e) => onComplianceNotesChange?.(e.target.value)}
                  placeholder="Explain which rules were not followed and why..."
                  rows={2}
                  className="text-sm"
                />
              </div>
            )}
          </div>
        )}

        {/* Read-only compliance display */}
        {selectedPlaybooks.length > 0 && readOnly && showCompliance && overallCompliance !== 'none' && (
          <div className="space-y-2 pt-3 border-t">
            <div className="flex items-center gap-2">
              <Badge 
                variant={overallCompliance === 'all' ? 'default' : 'secondary'}
                className="text-xs"
              >
                {overallCompliance === 'all' ? t('followedAllRules') : t('partiallyFollowed')}
              </Badge>
            </div>
            {complianceNotes && (
              <p className="text-sm text-muted-foreground bg-muted/20 p-2 rounded">
                {complianceNotes}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}