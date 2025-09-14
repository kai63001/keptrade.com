'use client';

import * as React from 'react';
import { 
  Plus, 
  Trash2, 
  ArrowLeft,
  Target, 
  Shield,
  BookOpen,
  ArrowUpRight,
  Clock,
  Settings,
  AlertTriangle
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import Link from 'next/link';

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

const RULE_GROUP_TYPES = [
  { value: 'entryRules', label: 'Entry Rules', icon: Target, description: 'Conditions to enter a trade' },
  { value: 'exitRules', label: 'Exit Rules', icon: ArrowUpRight, description: 'Conditions to exit a trade' },
  { value: 'riskManagement', label: 'Risk Management', icon: Shield, description: 'Position sizing and risk rules' },
  { value: 'marketCondition', label: 'Market Conditions', icon: BookOpen, description: 'Market environment requirements' },
  { value: 'timeframe', label: 'Timeframe Rules', icon: Clock, description: 'Time-based trading rules' },
  { value: 'custom', label: 'Custom Rules', icon: Settings, description: 'Other custom rules' },
] as const;

export default function CreatePlaybookPage() {
  const t = useTranslations('playbook');
  const router = useRouter();
  
  // Form state
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [validationErrors, setValidationErrors] = React.useState<string[]>([]);
  
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [ruleGroups, setRuleGroups] = React.useState<RuleGroup[]>([]);

  // Clear validation errors when user makes changes
  React.useEffect(() => {
    if (validationErrors.length > 0) {
      setValidationErrors([]);
    }
  }, [name, description, ruleGroups, validationErrors.length]);

  // Add a new rule group
  const addRuleGroup = (type?: RuleGroup['type']) => {
    const groupType = RULE_GROUP_TYPES.find(t => t.value === type) || RULE_GROUP_TYPES[0];
    const newGroup: RuleGroup = {
      id: Date.now().toString(),
      name: groupType.label,
      type: groupType.value,
      rules: [{ id: Date.now().toString() + '_rule', rule: '' }],
    };
    setRuleGroups([...ruleGroups, newGroup]);
  };

  // Remove a rule group
  const removeRuleGroup = (groupId: string) => {
    setRuleGroups(ruleGroups.filter(group => group.id !== groupId));
  };

  // Update rule group
  const updateRuleGroup = (groupId: string, updates: Partial<RuleGroup>) => {
    setRuleGroups(ruleGroups.map(group => 
      group.id === groupId ? { ...group, ...updates } : group
    ));
  };

  // Add rule to group
  const addRule = (groupId: string) => {
    const newRule: TradingRule = {
      id: Date.now().toString(),
      rule: '',
    };
    updateRuleGroup(groupId, {
      rules: [...(ruleGroups.find(g => g.id === groupId)?.rules || []), newRule]
    });
  };

  // Remove rule from group
  const removeRule = (groupId: string, ruleId: string) => {
    const group = ruleGroups.find(g => g.id === groupId);
    if (group && group.rules.length > 1) {
      updateRuleGroup(groupId, {
        rules: group.rules.filter(rule => rule.id !== ruleId)
      });
    }
  };

  // Update rule
  const updateRule = (groupId: string, ruleId: string, rule: string) => {
    const group = ruleGroups.find(g => g.id === groupId);
    if (group) {
      updateRuleGroup(groupId, {
        rules: group.rules.map(r => r.id === ruleId ? { ...r, rule } : r)
      });
    }
  };

  const validateForm = (): string[] => {
    const errors: string[] = [];
    
    if (!name.trim()) {
      errors.push('Playbook name is required');
    }
    
    if (name.trim().length > 100) {
      errors.push('Playbook name must be 100 characters or less');
    }

    if (description.length > 500) {
      errors.push('Description must be 500 characters or less');
    }

    // Validate rule groups
    if (ruleGroups.length === 0) {
      errors.push('At least one rule group is required');
    }

    ruleGroups.forEach((group, groupIndex) => {
      if (!group.name.trim()) {
        errors.push(`Rule group ${groupIndex + 1} must have a name`);
      }

      const nonEmptyRules = group.rules.filter(rule => rule.rule.trim());
      if (nonEmptyRules.length === 0) {
        errors.push(`Rule group "${group.name}" must have at least one rule`);
      }
    });

    return errors;
  };

  const handleSubmit = async () => {
    setValidationErrors([]);
    
    const errors = validateForm();
    if (errors.length > 0) {
      setValidationErrors(errors);
      toast.error(errors[0]);
      return;
    }

    setIsSubmitting(true);

    try {
      // Clean up rule groups - remove empty rules
      const cleanedRuleGroups = ruleGroups.map(group => ({
        ...group,
        rules: group.rules.filter(rule => rule.rule.trim())
      })).filter(group => group.rules.length > 0);

      const response = await fetch('/api/playbooks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          tradingRules: JSON.stringify(cleanedRuleGroups),
          isActive: true,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create playbook');
      }

      toast.success(t('messages.createSuccess'));
      router.push('/dashboard/playbooks');
      
    } catch (error) {
      console.error('Error creating playbook:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create playbook');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRuleGroupIcon = (type: string) => {
    const groupType = RULE_GROUP_TYPES.find(t => t.value === type);
    if (!groupType) return <BookOpen className="h-4 w-4" />;
    const Icon = groupType.icon;
    return <Icon className="h-4 w-4" />;
  };

  const getExampleText = (type: string) => {
    switch (type) {
      case 'entryRules': return t('examples.entryRules');
      case 'exitRules': return t('examples.exitRules');
      case 'marketCondition': return t('examples.marketCondition');
      default: return 'Enter your trading rule...';
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/playbooks">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Playbooks
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold tracking-tight">{t('create')}</h1>
          <p className="text-muted-foreground">
            Create a comprehensive trading strategy with organized rules
          </p>
        </div>
      </div>

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1">
              {validationErrors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Basic Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">{t('name')} *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('namePlaceholder')}
                maxLength={100}
              />
              <p className="text-xs text-muted-foreground">
                {name.length}/100 characters
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">{t('description')}</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('descriptionPlaceholder')}
                rows={3}
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground">
                {description.length}/500 characters
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Trading Rules */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                {t('tradingRules')}
              </CardTitle>
              <div className="flex gap-2">
                {RULE_GROUP_TYPES.slice(0, 3).map(type => (
                  <Button
                    key={type.value}
                    variant="outline"
                    size="sm"
                    onClick={() => addRuleGroup(type.value)}
                    className="text-xs"
                  >
                    {getRuleGroupIcon(type.value)}
                    <span className="ml-1">{type.label}</span>
                  </Button>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => addRuleGroup()}
                  className="text-xs"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  More
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {ruleGroups.length === 0 ? (
              <div className="text-center py-8">
                <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium mb-2">No rule groups yet</p>
                <p className="text-muted-foreground mb-4">
                  Add rule groups to organize your trading strategy
                </p>
                <div className="flex justify-center gap-2">
                  <Button onClick={() => addRuleGroup('entryRules')} variant="outline">
                    <Target className="h-4 w-4 mr-2" />
                    Entry Rules
                  </Button>
                  <Button onClick={() => addRuleGroup('exitRules')} variant="outline">
                    <ArrowUpRight className="h-4 w-4 mr-2" />
                    Exit Rules
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {ruleGroups.map((group, groupIndex) => (
                  <div key={group.id} className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-start gap-4">
                      <div className="flex-1 space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>{t('groupName')}</Label>
                            <Input
                              value={group.name}
                              onChange={(e) => updateRuleGroup(group.id, { name: e.target.value })}
                              placeholder="Group name..."
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Group Type</Label>
                            <Select 
                              value={group.type} 
                              onValueChange={(value) => updateRuleGroup(group.id, { type: value as RuleGroup['type'] })}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {RULE_GROUP_TYPES.map((type) => (
                                  <SelectItem key={type.value} value={type.value}>
                                    <div className="flex items-center gap-2">
                                      {React.createElement(type.icon, { className: "h-4 w-4" })}
                                      <div>
                                        <div className="font-medium">{type.label}</div>
                                        <div className="text-xs text-muted-foreground">{type.description}</div>
                                      </div>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeRuleGroup(group.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <Separator />

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-medium">Rules</Label>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => addRule(group.id)}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          {t('addRule')}
                        </Button>
                      </div>

                      <div className="text-xs text-muted-foreground mb-2">
                        {getExampleText(group.type)}
                      </div>

                      {group.rules.map((rule, ruleIndex) => (
                        <div key={rule.id} className="flex gap-2">
                          <div className="flex-1">
                            <Input
                              value={rule.rule}
                              onChange={(e) => updateRule(group.id, rule.id, e.target.value)}
                              placeholder={t('rulePlaceholder')}
                              className="w-full"
                            />
                          </div>
                          {group.rules.length > 1 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeRule(group.id, rule.id)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-6 border-t">
        <Link href="/dashboard/playbooks">
          <Button variant="outline" disabled={isSubmitting}>
            {t('actions.cancel')}
          </Button>
        </Link>
        <Button onClick={handleSubmit} disabled={isSubmitting}>
          {isSubmitting ? t('actions.creating') : t('actions.save')}
        </Button>
      </div>
    </div>
  );
}