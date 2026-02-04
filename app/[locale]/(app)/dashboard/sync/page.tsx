'use client';

import { RefreshCw, Zap, TrendingUp, Shield, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

/**
 * Renders the MT4/MT5 Sync dashboard page UI, presenting a "coming soon" feature card, feature highlights, a three-step workflow, and a CSV import support section.
 *
 * @returns The React element for the MT4/MT5 Sync dashboard page.
 */
export default function SyncPage() {
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">
            MT4/MT5 Sync
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400 mt-1">
            Automatically sync your trades from MetaTrader platforms
          </p>
        </div>
        <Badge variant="secondary" className="bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300 px-4 py-2 text-sm">
          Coming Soon
        </Badge>
      </div>

      {/* Main Coming Soon Card */}
      <Card className="border-2 border-dashed border-neutral-300 dark:border-neutral-700">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center mb-4">
            <div className="relative">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center">
                <RefreshCw className="w-10 h-10 text-white" />
              </div>
              <div className="absolute -top-2 -right-2">
                <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0">
                  Soon
                </Badge>
              </div>
            </div>
          </div>
          <CardTitle className="text-2xl">Feature In Development</CardTitle>
          <CardDescription className="text-base mt-2">
            We&apos;re working hard to bring you seamless MT4/MT5 integration. 
            This feature will revolutionize how you track your trades.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="bg-neutral-50 dark:bg-neutral-900/60 rounded-xl p-6 space-y-4">
            <p className="text-sm text-neutral-700 dark:text-neutral-300 text-center">
              Want to be notified when this feature launches? Stay tuned for updates!
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center mb-3">
              <Zap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <CardTitle className="text-base">Auto-Sync</CardTitle>
            <CardDescription className="text-sm">
              Trades automatically imported in real-time from your MT4/MT5 account
            </CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center mb-3">
              <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <CardTitle className="text-base">Live Updates</CardTitle>
            <CardDescription className="text-sm">
              Monitor open positions with live P&L updates directly from your broker
            </CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/20 rounded-lg flex items-center justify-center mb-3">
              <Shield className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <CardTitle className="text-base">Secure Connection</CardTitle>
            <CardDescription className="text-sm">
              Bank-level encryption ensures your trading data stays private and secure
            </CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="w-10 h-10 bg-amber-100 dark:bg-amber-900/20 rounded-lg flex items-center justify-center mb-3">
              <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <CardTitle className="text-base">Historical Data</CardTitle>
            <CardDescription className="text-sm">
              Import your complete trading history with a single click
            </CardDescription>
          </CardHeader>
        </Card>
      </div>

      {/* How It Will Work Section */}
      <Card>
        <CardHeader>
          <CardTitle>How It Will Work</CardTitle>
          <CardDescription>
            Simple 3-step process to connect your MetaTrader account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center flex-shrink-0 font-semibold">
                1
              </div>
              <div>
                <h4 className="font-semibold text-neutral-900 dark:text-white mb-1">
                  Connect Your Account
                </h4>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  Enter your MT4/MT5 account credentials or use our secure API connection
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center flex-shrink-0 font-semibold">
                2
              </div>
              <div>
                <h4 className="font-semibold text-neutral-900 dark:text-white mb-1">
                  Select Portfolio
                </h4>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  Choose which Keptrade portfolio to sync your trades to
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center flex-shrink-0 font-semibold">
                3
              </div>
              <div>
                <h4 className="font-semibold text-neutral-900 dark:text-white mb-1">
                  Auto-Sync Enabled
                </h4>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  Your trades will automatically sync in real-time from now on
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Support Info */}
      <Card className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border-blue-200 dark:border-blue-800">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <RefreshCw className="w-5 h-5 text-white" />
            </div>
            <div>
              <h4 className="font-semibold text-neutral-900 dark:text-white mb-1">
                Meanwhile, Use CSV Import
              </h4>
              <p className="text-sm text-neutral-700 dark:text-neutral-300">
                While we&apos;re building the auto-sync feature, you can still import your trades using our CSV import tool. 
                It supports both MT4 and MT5 export formats with automatic detection.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}