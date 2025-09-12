'use client';

import { useState, useEffect } from 'react';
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
import { ChevronDown, Plus, Check, Loader2 } from 'lucide-react';
import { Portfolio } from '@/lib/db/schema';
import { PortfolioModal } from './portfolio-modal';

export function PortfolioSwitcher() {
  const activePortfolio = useActivePortfolio();
  const portfolios = usePortfolios();
  const isLoading = usePortfolioLoading();
  const switchPortfolio = useSwitchPortfolio();
  const refreshPortfolios = useRefreshPortfolios();
  
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (portfolios.length === 0 && !isLoading) {
      refreshPortfolios();
    }
  }, []);

  const handleSwitchPortfolio = (portfolio: Portfolio) => {
    console.log('🔄 Switching to portfolio:', portfolio.name, 'ID:', portfolio.id);
    
    // Switch to any portfolio - no restrictions
    switchPortfolio(portfolio.id);
    
    // Console log for dashboard hook to pick up
    console.log('📊 Dashboard should fetch data for portfolio ID:', portfolio.id);
  };

  const formatBalance = (amount: string, currency: string) => {
    return `$${parseFloat(amount).toLocaleString()}`;
  };

  // Loading
  if (isLoading) {
    return (
      <div className="px-3 py-2 border rounded text-sm text-muted-foreground">
        Loading...
      </div>
    );
  }

  // No portfolios
  if (!activePortfolio && portfolios.length === 0) {
    return (
      <Button variant="outline" size="sm" onClick={() => setIsModalOpen(true)}>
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
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="gap-2 min-w-40 justify-between">
            <div className="text-left">
              <div className="text-sm font-medium">{activePortfolio?.name}</div>
              <div className="text-xs text-muted-foreground">
                {formatBalance(activePortfolio?.balance, activePortfolio?.currency)} {activePortfolio?.accountType}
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
                <div className="text-sm">{portfolio.name}</div>
                <div className="text-xs text-muted-foreground">
                  {formatBalance(portfolio.balance, portfolio.currency)} {portfolio.accountType}
                </div>
              </div>
              {activePortfolio && portfolio.id === activePortfolio.id && <Check className="w-4 h-4" />}
            </DropdownMenuItem>
          ))}

          <DropdownMenuSeparator />
          
          <DropdownMenuItem
            className="flex items-center gap-2 p-2"
            onClick={() => setIsModalOpen(true)}
          >
            <Plus className="w-4 h-4" />
            New Portfolio
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <PortfolioModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        mode="create"
        portfolio={null}
        onSuccess={() => {
          refreshPortfolios();
          setIsModalOpen(false);
        }}
      />
    </>
  );
}