'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { 
  Plus, 
  BookOpen, 
  Edit, 
  Trash2, 
  TrendingUp, 
  Target, 
  Shield,
  MoreHorizontal,
  Search,
  ArrowUpRight
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Link } from '@/i18n/navigation';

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
  tradingRules?: string; // JSON string of RuleGroup[]
  isActive: boolean;
  usageCount: number;
  successRate?: string;
  avgPnl?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Renders the Playbooks management page with search, statistics, and per-playbook actions.
 *
 * Displays a list of playbooks (including inactive), provides a search input to filter by name or description,
 * shows derived statistics (total, active, total usage, average win rate), and exposes actions for each playbook:
 * edit, activate/deactivate, and delete. Fetches playbooks from the API, handles loading and empty states,
 * and updates the list after mutating operations.
 *
 * @returns The React element for the Playbooks management page.
 */
export default function PlaybooksPage() {
  const t = useTranslations('playbook');
  
  const [playbooks, setPlaybooks] = React.useState<Playbook[]>([]);
  const [filteredPlaybooks, setFilteredPlaybooks] = React.useState<Playbook[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState('');

  // Fetch playbooks
  const fetchPlaybooks = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/playbooks?includeInactive=true');
      if (!response.ok) throw new Error('Failed to fetch playbooks');
      
      const data = await response.json();
      setPlaybooks(data.playbooks || []);
    } catch (error) {
      console.error('Error fetching playbooks:', error);
      toast.error('Failed to load playbooks');
      setPlaybooks([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchPlaybooks();
  }, [fetchPlaybooks]);

  // Filter playbooks based on search
  React.useEffect(() => {
    let filtered = [...playbooks];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(playbook =>
        playbook.name.toLowerCase().includes(query) ||
        playbook.description?.toLowerCase().includes(query)
      );
    }

    setFilteredPlaybooks(filtered);
  }, [playbooks, searchQuery]);

  const handleDelete = async (playbook: Playbook) => {
    if (!confirm(t('messages.deleteConfirm'))) {
      return;
    }

    try {
      const response = await fetch(`/api/playbooks/${playbook.id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) throw new Error('Failed to delete playbook');
      
      toast.success(t('messages.deleteSuccess'));
      fetchPlaybooks();
    } catch (error) {
      console.error('Error deleting playbook:', error);
      toast.error('Failed to delete playbook');
    }
  };

  const toggleActive = async (playbook: Playbook) => {
    try {
      const response = await fetch(`/api/playbooks/${playbook.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: playbook.name,
          description: playbook.description,
          tradingRules: playbook.tradingRules,
          isActive: !playbook.isActive,
        }),
      });

      if (!response.ok) throw new Error('Failed to update playbook');
      
      toast.success(t('messages.toggleSuccess', { status: playbook.isActive ? t('status.deactivated') : t('status.activated') }));
      fetchPlaybooks();
    } catch (error) {
      console.error('Error toggling playbook:', error);
      toast.error(t('messages.toggleError'));
    }
  };

  const parseRules = (tradingRulesJson?: string): RuleGroup[] => {
    if (!tradingRulesJson) return [];
    try {
      return JSON.parse(tradingRulesJson);
    } catch {
      return [];
    }
  };

  const getRuleGroupIcon = (type: string) => {
    switch (type) {
      case 'entryRules': return <Target className="h-4 w-4" />;
      case 'exitRules': return <ArrowUpRight className="h-4 w-4" />;
      case 'riskManagement': return <Shield className="h-4 w-4" />;
      default: return <BookOpen className="h-4 w-4" />;
    }
  };

  const getPerformanceColor = (value?: string, isPercentage = false) => {
    if (!value) return 'text-muted-foreground';
    const numValue = parseFloat(value);
    if (isPercentage) {
      return numValue >= 60 ? 'text-green-600' : numValue >= 40 ? 'text-yellow-600' : 'text-red-600';
    }
    return numValue >= 0 ? 'text-green-600' : 'text-red-600';
  };

  const stats = React.useMemo(() => {
    const total = playbooks.length;
    const active = playbooks.filter(p => p.isActive).length;
    const totalUsage = playbooks.reduce((sum, p) => sum + p.usageCount, 0);
    const avgWinRate = playbooks.length > 0 
      ? playbooks.reduce((sum, p) => sum + parseFloat(p.successRate || '0'), 0) / playbooks.length 
      : 0;
    
    return { total, active, totalUsage, avgWinRate };
  }, [playbooks]);

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
          <p className="text-muted-foreground">
            {t('subtitle')}
          </p>
        </div>
        <Link href="/dashboard/playbooks/create">
          <Button size="lg">
            <Plus className="h-4 w-4 mr-2" />
            {t('createButton')}
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('stats.totalPlaybooks')}</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('stats.active')}</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.active}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('stats.totalUsage')}</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsage}</div>
          </CardContent>
        </Card>
        {/* <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('stats.avgWinRate')}</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgWinRate.toFixed(1)}%</div>
          </CardContent>
        </Card> */}
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t('search.placeholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Playbooks Grid */}
      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-muted rounded w-3/4"></div>
                <div className="h-3 bg-muted rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-3 bg-muted rounded"></div>
                  <div className="h-3 bg-muted rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredPlaybooks.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium">{t('empty.noPlaybooks')}</p>
            <p className="text-muted-foreground mb-4">
              {searchQuery ? t('empty.adjustSearch') : t('empty.createFirst')}
            </p>
            {!searchQuery && (
              <Link href="/dashboard/playbooks/create">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  {t('createButton')}
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredPlaybooks.map((playbook) => {
            const ruleGroups = parseRules(playbook.tradingRules);
            const totalRules = ruleGroups.reduce((sum, group) => sum + group.rules.length, 0);
            
            return (
              <Card key={playbook.id} className={cn(
                "group hover:shadow-md transition-all duration-200",
                !playbook.isActive && "opacity-60"
              )}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg truncate flex items-center gap-2">
                        {playbook.name}
                        {!playbook.isActive && (
                          <Badge variant="secondary" className="text-xs">{t('status.inactive')}</Badge>
                        )}
                      </CardTitle>
                      {playbook.description && (
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                          {playbook.description}
                        </p>
                      )}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>{t('actions.title')}</DropdownMenuLabel>
                        <Link href={`/dashboard/playbooks/${playbook.id}/edit`}>
                          <DropdownMenuItem>
                            <Edit className="h-4 w-4 mr-2" />
                            {t('edit')}
                          </DropdownMenuItem>
                        </Link>
                        <DropdownMenuItem onClick={() => toggleActive(playbook)}>
                          {playbook.isActive ? t('actions.deactivate') : t('actions.activate')}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          onClick={() => handleDelete(playbook)}
                          className="text-destructive"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          {t('delete')}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Rule Groups Preview */}
                  {ruleGroups.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <BookOpen className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs font-medium text-muted-foreground">
                          {ruleGroups.length} groups • {totalRules} rules
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {ruleGroups.slice(0, 3).map((group) => (
                          <Badge key={group.id} variant="outline" className="text-xs">
                            {getRuleGroupIcon(group.type)}
                            <span className="ml-1">{group.name}</span>
                          </Badge>
                        ))}
                        {ruleGroups.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{ruleGroups.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Performance Stats */}
                  <div className="grid grid-cols-3 gap-4 pt-3 border-t border-border/50">
                    <div className="text-center">
                      <div className={cn("text-sm font-medium", getPerformanceColor(playbook.successRate, true))}>
                        {playbook.successRate ? `${parseFloat(playbook.successRate).toFixed(0)}%` : t('performance.noData')}
                      </div>
                      <div className="text-xs text-muted-foreground">{t('performance.winRate')}</div>
                    </div>
                    <div className="text-center">
                      <div className={cn("text-sm font-medium", getPerformanceColor(playbook.avgPnl))}>
                        {playbook.avgPnl ? `$${parseFloat(playbook.avgPnl).toFixed(0)}` : t('performance.noData')}
                      </div>
                      <div className="text-xs text-muted-foreground">{t('performance.avgPnl')}</div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm font-medium">
                        {playbook.usageCount}
                      </div>
                      <div className="text-xs text-muted-foreground">{t('performance.usageCount')}</div>
                    </div>
                  </div>

                  {/* Timestamps */}
                  <div className="text-xs text-muted-foreground">
                    Created {format(new Date(playbook.createdAt), 'MMM d, yyyy')}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}