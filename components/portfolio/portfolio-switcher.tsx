'use client';

import { usePortfolio } from '@/contexts/portfolio-context';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { ChevronDown, Plus, Briefcase, Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

const accountTypeColors = {
  FTMO: 'bg-blue-500',
  FUNDED_ACCOUNT: 'bg-green-500',
  PERSONAL: 'bg-purple-500',
  PROP_FIRM: 'bg-orange-500',
  DEMO: 'bg-gray-500',
  LIVE: 'bg-red-500',
};

export function PortfolioSwitcher() {
  const { portfolios, currentPortfolio, setCurrentPortfolio } = usePortfolio();
  const t = useTranslations('portfolio');

  if (!currentPortfolio) {
    return (
      <Link href="/portfolio/create">
        <Button variant="outline" size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          {t('switcher.createNew')}
        </Button>
      </Link>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="gap-2 min-w-48 justify-between bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700"
        >
          <div className="flex items-center gap-2">
            <div 
              className={`w-3 h-3 ${accountTypeColors[currentPortfolio.accountType]}`}
            />
            <span className="font-medium truncate">
              {currentPortfolio.name}
            </span>
          </div>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="start" 
        className="w-64 bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700"
      >
        <div className="px-2 py-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400">
          {t('switcher.switchPortfolio')}
        </div>
        {portfolios.map((portfolio) => (
          <DropdownMenuItem
            key={portfolio.id}
            onClick={() => setCurrentPortfolio(portfolio)}
            className="flex items-center justify-between p-3 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800"
          >
            <div className="flex items-center gap-3">
              <div 
                className={`w-3 h-3 ${accountTypeColors[portfolio.accountType]}`}
              />
              <div className="flex flex-col">
                <span className="font-medium text-sm">{portfolio.name}</span>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  {t(`accountTypes.${portfolio.accountType}`)} • {portfolio.currency} {portfolio.balance.toLocaleString()}
                </span>
              </div>
            </div>
            {currentPortfolio.id === portfolio.id && (
              <Check className="h-4 w-4 text-blue-600" />
            )}
          </DropdownMenuItem>
        ))}
        
        <DropdownMenuSeparator />
        
        <DropdownMenuItem asChild>
          <Link href="/portfolio/create" className="flex items-center gap-2 p-3 cursor-pointer">
            <Plus className="h-4 w-4" />
            <span>{t('switcher.createNew')}</span>
          </Link>
        </DropdownMenuItem>
        
        <DropdownMenuItem asChild>
          <Link href="/portfolio/manage" className="flex items-center gap-2 p-3 cursor-pointer">
            <Briefcase className="h-4 w-4" />
            <span>{t('switcher.manage')}</span>
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}