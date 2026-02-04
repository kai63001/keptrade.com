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
import { Link, useRouter } from '@/i18n/navigation';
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
import { toast } from 'sonner';
import { UpgradeModal } from '@/components/ui/upgrade-modal';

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

const getRuleGroupTypes = (t: ReturnType<typeof useTranslations>) => [
  { value: 'entryRules', label: t('ruleGroupTypes.entryRules.label'), icon: Target, description: t('ruleGroupTypes.entryRules.description') },
  { value: 'exitRules', label: t('ruleGroupTypes.exitRules.label'), icon: ArrowUpRight, description: t('ruleGroupTypes.exitRules.description') },
  { value: 'riskManagement', label: t('ruleGroupTypes.riskManagement.label'), icon: Shield, description: t('ruleGroupTypes.riskManagement.description') },
  { value: 'marketCondition', label: t('ruleGroupTypes.marketCondition.label'), icon: BookOpen, description: t('ruleGroupTypes.marketCondition.description') },
  { value: 'timeframe', label: t('ruleGroupTypes.timeframe.label'), icon: Clock, description: t('ruleGroupTypes.timeframe.description') },
  { value: 'custom', label: t('ruleGroupTypes.custom.label'), icon: Settings, description: t('ruleGroupTypes.custom.description') },
] as const;

/**
 * Page component for creating a trading playbook; manages form state, rule groups and rules, performs validation,
 * submits the playbook to the API, shows success/error toasts, and opens an upgrade modal when limits are reached.
 *
 * The component provides UI for entering playbook name and description, adding/removing/editing rule groups and rules,
 * client-side validation, and navigation back to the playbooks list after a successful create.
 *
 * @returns The React element that renders the Create Playbook page.
 */
export default function CreatePlaybookPage() {
  const t = useTranslations('playbook');
  const tValidation = useTranslations('playbook.validation');
  const tMessages = useTranslations('playbook.messages');
  const tCreate = useTranslations('playbook.create');
  const router = useRouter();
  
  // Form state
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [validationErrors, setValidationErrors] = React.useState<string[]>([]);
  const [showUpgradeModal, setShowUpgradeModal] = React.useState(false);
  
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [ruleGroups, setRuleGroups] = React.useState<RuleGroup[]>([]);

  // Clear validation errors when user makes changes
  React.useEffect(() => {
    if (validationErrors.length > 0) {
      setValidationErrors([]);
    }
  }, [name, description, ruleGroups, validationErrors.length]);

  // Get rule group types with current translations
  const ruleGroupTypes = React.useMemo(() => getRuleGroupTypes(tCreate), [tCreate]);

  // Add a new rule group
  const addRuleGroup = (type?: RuleGroup['type']) => {
    const groupType = ruleGroupTypes.find(t => t.value === type) || ruleGroupTypes[0];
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
      errors.push(tValidation('nameRequired'));
    }
    
    if (name.trim().length > 100) {
      errors.push(tValidation('nameMaxLength'));
    }

    if (description.length > 500) {
      errors.push(tValidation('descriptionMaxLength'));
    }

    // Validate rule groups
    if (ruleGroups.length === 0) {
      errors.push(tValidation('ruleGroupRequired'));
    }

    ruleGroups.forEach((group, groupIndex) => {
      if (!group.name.trim()) {
        errors.push(tValidation('ruleGroupNameRequired', { index: groupIndex + 1 }));
      }

      const nonEmptyRules = group.rules.filter(rule => rule.rule.trim());
      if (nonEmptyRules.length === 0) {
        errors.push(tValidation('ruleGroupRulesRequired', { name: group.name }));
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
        // Check if this is a playbook limit error
        if (result.upgradeRequired) {
          setShowUpgradeModal(true);
          return;
        }
        throw new Error(result.error || tMessages('createError'));
      }

      toast.success(tMessages('createSuccess'));
      router.push('/dashboard/playbooks');
      
    } catch (error) {
      console.error('Error creating playbook:', error);
      toast.error(error instanceof Error ? error.message : tMessages('createError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRuleGroupIcon = (type: string) => {
    const groupType = ruleGroupTypes.find(t => t.value === type);
    if (!groupType) return <BookOpen className="h-4 w-4" />;
    const Icon = groupType.icon;
    return <Icon className="h-4 w-4" />;
  };

  const getExampleText = (type: string) => {
    switch (type) {
      case 'entryRules': return t('examples.entryRules');
      case 'exitRules': return t('examples.exitRules');
      case 'marketCondition': return t('examples.marketCondition');
      default: return tCreate('rulePlaceholderDefault');
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/playbooks">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            {tCreate('backToPlaybooks')}
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold tracking-tight">{t('createButton')}</h1>
          <p className="text-muted-foreground">
            {tCreate('subtitle')}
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
              {tCreate('basicInformation')}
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
                {tCreate('charactersCount', { count: name.length, max: 100 })}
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
                {tCreate('charactersCount', { count: description.length, max: 500 })}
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
                {ruleGroupTypes.slice(0, 3).map(type => (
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
                  {tCreate('more')}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {ruleGroups.length === 0 ? (
              <div className="text-center py-8">
                <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium mb-2">{tCreate('noRuleGroupsYet')}</p>
                <p className="text-muted-foreground mb-4">
                  {tCreate('addRuleGroupsDescription')}
                </p>
                <div className="flex justify-center gap-2">
                  <Button onClick={() => addRuleGroup('entryRules')} variant="outline">
                    <Target className="h-4 w-4 mr-2" />
                    {t('ruleGroups.entryRules')}
                  </Button>
                  <Button onClick={() => addRuleGroup('exitRules')} variant="outline">
                    <ArrowUpRight className="h-4 w-4 mr-2" />
                    {t('ruleGroups.exitRules')}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {ruleGroups.map((group) => (
                  <div key={group.id} className="border rounded-lg p-4 space-y-4">
                    <div className="flex items-start gap-4">
                      <div className="flex-1 space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>{t('groupName')}</Label>
                            <Input
                              value={group.name}
                              onChange={(e) => updateRuleGroup(group.id, { name: e.target.value })}
                              placeholder={tCreate('groupNamePlaceholder')}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>{tCreate('groupType')}</Label>
                            <Select 
                              value={group.type} 
                              onValueChange={(value) => updateRuleGroup(group.id, { type: value as RuleGroup['type'] })}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {ruleGroupTypes.map((type) => (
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

                      {group.rules.map((rule) => (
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
      
      {/* Upgrade Modal */}
      <UpgradeModal
        open={showUpgradeModal}
        onOpenChange={setShowUpgradeModal}
        feature="playbook-rules"
        customMessage="You've reached the maximum of 1 playbooks for your plan. Upgrade to create more trading playbooks."
      />
    </div>
  );
}