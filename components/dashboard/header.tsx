'use client';

import * as React from 'react';
import { Search, Bell, Moon, Sun, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTheme } from 'next-themes';
import { useTranslations } from 'next-intl';
import { LanguageSwitcher } from '@/components/language-switcher';
import { PortfolioSwitcher } from '@/components/portfolio/portfolio-switcher';
import { AddTradeModal } from '@/components/trades/add-trade-modal';

export function Header() {
  const { theme, setTheme } = useTheme();
  const t = useTranslations('dashboard');
  const [mounted, setMounted] = React.useState(false);
  const [isAddTradeOpen, setIsAddTradeOpen] = React.useState(false);

  // Only show the theme toggle after mounting to avoid hydration mismatch
  React.useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <header className="bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Portfolio Switcher */}
        <div className="flex items-center gap-4">
          <PortfolioSwitcher />
          
          {/* Search */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <Input
                placeholder={t('header.search')}
                className="pl-10 bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700"
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-4">
          {/* Add Trade Button */}
          <Button
            onClick={() => setIsAddTradeOpen(true)}
            className="bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-black"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Trade
          </Button>

          {/* Language Switcher */}
          <LanguageSwitcher />

          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {mounted && theme === 'dark' ? (
              <Sun className="h-4 w-4" key="sun" />
            ) : (
              <Moon className="h-4 w-4" key="moon" />
            )}
          </Button>

          {/* Notifications */}
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-4 w-4" />
            <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 flex items-center justify-center">
              <span className="text-xs text-white font-bold">{t('header.notifications')}</span>
            </span>
          </Button>
        </div>
      </div>

      {/* Add Trade Modal */}
      <AddTradeModal 
        open={isAddTradeOpen} 
        onOpenChange={setIsAddTradeOpen}
      />
    </header>
  );
}