'use client';

import * as React from 'react';
import { Check, Plus, BookOpen, Edit3, TrendingUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { type Playbook } from '@/lib/db/schema';
import { useRouter } from '@/i18n/navigation';

interface PlaybookSelectorProps {
  value?: string;
  onValueChange: (value: string | undefined) => void;
  onCreateNew?: () => void;
  onEdit?: (playbookId: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

/**
 * Renders a searchable popover UI that lets the user view, select, edit, or create playbooks.
 *
 * The control shows the currently selected playbook (name, optional description, stats) or a placeholder,
 * fetches the user's playbooks from /api/playbooks, displays loading and empty states, and exposes actions
 * for selecting/deselecting a playbook, navigating to create a new playbook, or navigating to edit a playbook.
 *
 * @param value - The id of the currently selected playbook, or `undefined` if none is selected.
 * @param onValueChange - Callback invoked with the newly selected playbook id, or `undefined` to deselect.
 * @param onCreateNew - Optional handler invoked when the user chooses to create a new playbook.
 * @param onEdit - Optional handler invoked when the user chooses to edit an existing playbook; receives the playbook id.
 * @param disabled - When true, disables user interaction with the selector.
 * @param placeholder - Placeholder text displayed when no playbook is selected.
 * @param className - Additional CSS classes applied to the root container.
 * @returns The Playbook selector React element.
 */
export function PlaybookSelector({
  value,
  onValueChange,
  onCreateNew,
  onEdit,
  disabled = false,
  placeholder = "Select a playbook...",
  className,
}: PlaybookSelectorProps) {
  const tSelector = useTranslations('playbook.selector');
  const router = useRouter();
  
  const [open, setOpen] = React.useState(false);
  const [playbooks, setPlaybooks] = React.useState<Playbook[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  // Fetch user's playbooks
  const fetchPlaybooks = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/playbooks');
      if (!response.ok) throw new Error('Failed to fetch playbooks');
      
      const data = await response.json();
      setPlaybooks(data.playbooks || []);
    } catch (error) {
      console.error('Error fetching playbooks:', error);
      toast.error(tSelector('failedToLoad'));
      setPlaybooks([]);
    } finally {
      setIsLoading(false);
    }
  }, [tSelector]);

  React.useEffect(() => {
    fetchPlaybooks();
  }, [fetchPlaybooks]);

  const selectedPlaybook = playbooks.find(p => p.id === value);

  const handleSelect = (playbookId: string) => {
    if (playbookId === value) {
      onValueChange(undefined); // Deselect if same playbook clicked
    } else {
      onValueChange(playbookId);
    }
    setOpen(false);
  };

  const handleCreateNew = () => {
    setOpen(false);
    router.push('/dashboard/playbooks/create');
  };

  const handleEdit = (playbookId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    setOpen(false);
    router.push(`/dashboard/playbooks/${playbookId}/edit`);
  };

  const formatSuccessRate = (rate: string | null) => {
    if (!rate) return 'N/A';
    return `${parseFloat(rate).toFixed(0)}%`;
  };

  const formatAvgPnl = (pnl: string | null) => {
    if (!pnl) return 'N/A';
    const value = parseFloat(pnl);
    return `${value >= 0 ? '+' : ''}$${value.toFixed(2)}`;
  };

  return (
    <div className={cn("grid gap-2", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              "justify-between h-auto min-h-[40px] p-3",
              !selectedPlaybook && "text-muted-foreground"
            )}
            disabled={disabled}
          >
            <div className="flex items-start gap-3 flex-1 text-left">
              <BookOpen className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                {selectedPlaybook ? (
                  <div className="space-y-1">
                    <div className="font-medium text-foreground truncate">
                      {selectedPlaybook.name}
                    </div>
                    {selectedPlaybook.description && (
                      <div className="text-xs text-muted-foreground line-clamp-1">
                        {selectedPlaybook.description}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      {selectedPlaybook.successRate && (
                        <Badge variant="outline" className="text-xs">
                          <TrendingUp className="h-3 w-3 mr-1" />
                          {formatSuccessRate(selectedPlaybook.successRate)}
                        </Badge>
                      )}
                      <Badge variant="secondary" className="text-xs">
                        {selectedPlaybook.usageCount} {tSelector('uses')}
                      </Badge>
                    </div>
                  </div>
                ) : (
                  <span>{placeholder}</span>
                )}
              </div>
            </div>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] p-0" align="start">
            <Command>
            <CommandInput placeholder={tSelector('searchPlaceholder')} />
            <CommandList>
              {isLoading ? (
                <div className="p-2 space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : (
                <>
                  <CommandEmpty>
                    <div className="text-center py-4">
                      <BookOpen className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground mb-3">
                        {tSelector('noPlaybooksFound')}
                      </p>
                      {onCreateNew && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={handleCreateNew}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          {tSelector('createFirst')}
                        </Button>
                      )}
                    </div>
                  </CommandEmpty>

                  {playbooks.length > 0 && (
                    <CommandGroup heading={tSelector('yourPlaybooks')}>
                      {playbooks.map((playbook) => (
                        <CommandItem
                          key={playbook.id}
                          value={playbook.name}
                          onSelect={() => handleSelect(playbook.id)}
                          className="flex items-start gap-3 p-3 cursor-pointer"
                        >
                          <div className="flex items-center justify-center w-4 h-4 mt-1">
                            <Check
                              className={cn(
                                "h-4 w-4",
                                value === playbook.id ? "opacity-100" : "opacity-0"
                              )}
                            />
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="font-medium truncate">
                              {playbook.name}
                            </div>
                            {playbook.description && (
                              <div className="text-xs text-muted-foreground mt-1 line-clamp-1">
                                {playbook.description}
                              </div>
                            )}
                            <div className="flex items-center gap-2 mt-2">
                              {playbook.successRate && (
                                <Badge variant="outline" className="text-xs">
                                  {formatSuccessRate(playbook.successRate)} {tSelector('winRate')}
                                </Badge>
                              )}
                              {playbook.avgPnl && (
                                <Badge 
                                  variant={parseFloat(playbook.avgPnl) >= 0 ? "default" : "destructive"} 
                                  className="text-xs"
                                >
                                  {formatAvgPnl(playbook.avgPnl)} {tSelector('avg')}
                                </Badge>
                              )}
                              <Badge variant="secondary" className="text-xs">
                                {playbook.usageCount} {tSelector('uses')}
                              </Badge>
                            </div>
                          </div>

                          {onEdit && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100"
                              onClick={(e) => handleEdit(playbook.id, e)}
                            >
                              <Edit3 className="h-3 w-3" />
                            </Button>
                          )}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}

                  {onCreateNew && (
                    <>
                      <CommandSeparator />
                      <CommandGroup>
                        <CommandItem
                          onSelect={handleCreateNew}
                          className="flex items-center gap-3 p-3 cursor-pointer text-muted-foreground"
                        >
                          <Plus className="h-4 w-4" />
                          <span>{tSelector('createNew')}</span>
                        </CommandItem>
                      </CommandGroup>
                    </>
                  )}
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selectedPlaybook && selectedPlaybook.tradingRules && (
        <div className="text-xs text-muted-foreground bg-muted/50 rounded-md p-2">
          <div className="font-medium mb-1">{tSelector('rulesPreview')}</div>
          <div className="line-clamp-2">
            {(() => {
              try {
                const ruleGroups = JSON.parse(selectedPlaybook.tradingRules);
                const totalRules = ruleGroups.reduce((sum: number, group: { rules: unknown[] }) => sum + group.rules.length, 0);
                return tSelector('groupsAndRules', { groups: ruleGroups.length, rules: totalRules });
              } catch {
                return tSelector('rulesConfigured');
              }
            })()}
          </div>
        </div>
      )}
    </div>
  );
}