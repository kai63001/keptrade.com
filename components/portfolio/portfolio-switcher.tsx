'use client';

import { useEffect } from 'react';
import {
  useActivePortfolio,
  usePortfolios,
  usePortfolioLoading,
  useSwitchPortfolio,
  useRefreshPortfolios
} from '@/store/portfolio-store';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { ChevronDown, Plus, Check } from 'lucide-react';
import { Portfolio } from '@/lib/db/schema';
import { useRouter } from '@/i18n/navigation';
import { getPortfolioColorHex } from '@/lib/portfolio-colors';
import { formatCurrency } from '@/lib/currency-format';

/**
 * Renders a portfolio switcher UI that displays the active portfolio, lets the user select a different portfolio, and provides navigation to create a new portfolio.
 *
 * Triggers a portfolio refresh when no portfolios are loaded and not currently loading. Shows a loading indicator while portfolios load, an outlined "Create" button when no portfolios exist, an outlined "Select Portfolio" button if portfolios exist but none is active, and a dropdown listing portfolios (with colors, balances, and account types) when an active portfolio is present. Selecting a portfolio switches the active portfolio; the "New Portfolio" action navigates to the portfolio creation page.
 *
 * @returns The portfolio switcher React element.
 */
export function PortfolioSwitcher() {
  const activePortfolio = useActivePortfolio();
  const portfolios = usePortfolios();
  const isLoading = usePortfolioLoading();
  const switchPortfolio = useSwitchPortfolio();
  const refreshPortfolios = useRefreshPortfolios();
  const router = useRouter();
  const createPortfolioPath = '/dashboard/portfolio/create';

  useEffect(() => {
    if (portfolios.length === 0 && !isLoading) {
      refreshPortfolios();
    }
  }, [portfolios.length, isLoading, refreshPortfolios]);

  const handleSwitchPortfolio = (portfolio: Portfolio) => {
    // Switch to any portfolio - no restrictions
    switchPortfolio(portfolio.id);
  };

  const formatBalance = (amount: string) => {
    return formatCurrency(amount);
  };

  // Loading
  if (isLoading) {
    return (
      <div className="px-3 py-2 border rounded text-sm text-muted-foreground">
        Loading...
      </div>
    );
  }

  const handleCreateNavigation = () => {
    router.push(createPortfolioPath);
  };

  const renderColorDot = (value?: string | null) => (
    <span
      className="mr-2 h-2.5 w-2.5 rounded-full"
      style={{ backgroundColor: getPortfolioColorHex(value) }}
    />
  );

  // No portfolios
  if (!activePortfolio && portfolios.length === 0) {
    return (
      <Button variant="outline" size="sm" onClick={handleCreateNavigation}>
        <Plus className="h-4 w-4 mr-1" />
        Create
      </Button>
    );
  }

  // No active but has portfolios
  if (!activePortfolio && portfolios.length > 0) {
    return (
      <Button variant="outline" size="sm" onClick={() => handleSwitchPortfolio(portfolios[0])}>
        Select Portfolio
      </Button>
    );
  }

  return (
    <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="gap-2 min-w-40 justify-between">
            <div className="text-left">
              <div className="flex items-center gap-2 text-sm font-medium">
                {renderColorDot(activePortfolio?.color)}
                <span>{activePortfolio?.name}</span>
              </div>
              <div className="text-xs text-muted-foreground">
                {formatBalance(activePortfolio?.balance || '0')} {activePortfolio?.accountType}
              </div>
            </div>
            <ChevronDown className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="start" className="w-56">
          {portfolios.map((portfolio) => (
            <DropdownMenuItem
              key={portfolio.id}
              className="flex items-center justify-between p-2 cursor-pointer"
              onClick={() => handleSwitchPortfolio(portfolio)}
            >
              <div className="text-left">
                <div className="flex items-center gap-2 text-sm">
                  {renderColorDot(portfolio.color)}
                  <span>{portfolio.name}</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {formatBalance(portfolio.balance)} {portfolio.accountType}
                </div>
              </div>
              {activePortfolio && portfolio.id === activePortfolio.id && <Check className="w-4 h-4" />}
            </DropdownMenuItem>
          ))}

          <DropdownMenuSeparator />
          
          <DropdownMenuItem
            className="flex items-center gap-2 p-2"
            onClick={handleCreateNavigation}
          >
            <Plus className="w-4 h-4" />
            New Portfolio
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
  );
}