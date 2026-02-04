'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Upload, BarChart3, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TradesList } from '@/components/trades/trades-list';
import { AddTradeModal } from '@/components/trades/add-trade-modal';
import { useActivePortfolio } from '@/store/portfolio-store';
import { ImportTradesModal } from '@/components/trades/import-trades-modal';
import { useUserPlan } from '@/hooks/useUserPlan';
import { UpgradeModal } from '@/components/ui/upgrade-modal';

// Quick stats interface
interface TradeStats {
  totalTrades: number;
  activeTrades: number;
  completedTrades: number;
  totalPnl: number;
  winRate: number;
}

/**
 * Render the Trades page UI, showing portfolio-specific trade statistics, action buttons, trades list, and related modals.
 *
 * Displays quick stat cards, an Import CSV and Add Trade action, and controls AddTradeModal, ImportTradesModal, and UpgradeModal. Fetches and refreshes trade statistics when the active portfolio changes or after trade actions.
 *
 * @returns The Trades page React element.
 */
export default function TradesPage() {
  // const t = useTranslations('trades'); // Unused for now
  const [addTradeModalOpen, setAddTradeModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [stats, setStats] = useState<TradeStats>({
    totalTrades: 0,
    activeTrades: 0,
    completedTrades: 0,
    totalPnl: 0,
    winRate: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const activePortfolio = useActivePortfolio();
  const { data: userPlan } = useUserPlan();

  const planName = userPlan?.plan?.toUpperCase() ?? 'FREE';
  const canImportCsv = planName === 'STARTER' || planName === 'PRO';

  const handleImportClick = () => {
    if (canImportCsv) {
      setImportModalOpen(true);
    } else {
      setUpgradeModalOpen(true);
    }
  };

  // Fetch trade statistics
  const fetchStats = useCallback(async () => {
    if (!activePortfolio?.id) return;

    try {
      setStatsLoading(true);
      const params = new URLSearchParams({
        portfolioId: activePortfolio.id
      });

      const response = await fetch(`/api/trades/stats?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch trade stats: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        setStats({
          totalTrades: result.stats.totalTrades,
          activeTrades: result.stats.activeTrades,
          completedTrades: result.stats.completedTrades,
          totalPnl: result.stats.totalPnl,
          winRate: result.stats.winRate,
        });
      }
    } catch (err) {
      console.error('Error fetching trade stats:', err);
      // Keep default stats on error
    } finally {
      setStatsLoading(false);
    }
  }, [activePortfolio?.id]);

  // Fetch stats when portfolio changes
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">
            Trades
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400 mt-1">
            Manage and track your trading positions
          </p>
          {activePortfolio && (
            <p className="text-sm text-muted-foreground mt-1">
              Portfolio: <span className="font-medium">{activePortfolio.name}</span>
            </p>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handleImportClick}
            className="gap-2"
          >
            <Upload className="w-4 h-4" />
            Import CSV
          </Button>
          <Button onClick={() => setAddTradeModalOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Add Trade
          </Button>
        </div>
      </div>

      {/* Quick Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Trades</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <div className="text-2xl font-bold text-muted-foreground">---</div>
            ) : (
              <div className="text-2xl font-bold">{stats.totalTrades}</div>
            )}
            <p className="text-xs text-muted-foreground">
              All time positions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Trades</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <div className="text-2xl font-bold text-muted-foreground">---</div>
            ) : (
              <div className="text-2xl font-bold">{stats.activeTrades}</div>
            )}
            <p className="text-xs text-muted-foreground">
              Currently open positions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total P&L</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <div className="text-2xl font-bold text-muted-foreground">---</div>
            ) : (
              <div className={`text-2xl font-bold ${stats.totalPnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {stats.totalPnl >= 0 ? '+' : ''}${stats.totalPnl.toFixed(2)}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Net profit/loss
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <div className="text-2xl font-bold text-muted-foreground">---%</div>
            ) : (
              <div className="text-2xl font-bold">{stats.winRate}%</div>
            )}
            <p className="text-xs text-muted-foreground">
              Success percentage
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Trades List */}
      <TradesList onTradeUpdate={fetchStats} />

      {/* Add Trade Modal */}
      <AddTradeModal
        open={addTradeModalOpen}
        onOpenChange={setAddTradeModalOpen}
        onSuccess={() => {
          setAddTradeModalOpen(false);
          fetchStats(); // Refresh stats after adding a trade
        }}
      />

      <ImportTradesModal
        open={importModalOpen}
        onOpenChange={setImportModalOpen}
        onSuccess={fetchStats}
      />

      <UpgradeModal
        open={upgradeModalOpen}
        onOpenChange={setUpgradeModalOpen}
        feature="csv-import"
        currentPlan={planName}
      />
    </div>
  );
}