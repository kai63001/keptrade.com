'use client';

import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface TradeTypeSelectorProps {
  value: 'BUY' | 'SELL';
  onChange: (value: 'BUY' | 'SELL') => void;
  className?: string;
}

export function TradeTypeSelector({ value, onChange, className }: TradeTypeSelectorProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
        Type
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onChange('BUY')}
          className={cn(
            "relative flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-all duration-200 font-medium",
            value === 'BUY'
              ? "border-green-500 bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-300 shadow-md"
              : "border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:border-green-300 hover:bg-green-25 dark:hover:bg-green-950/30"
          )}
        >
          <TrendingUp className={cn(
            "h-5 w-5",
            value === 'BUY' ? "text-green-600 dark:text-green-400" : "text-neutral-500"
          )} />
          <span>Buy (long)</span>
          {value === 'BUY' && (
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onChange('SELL')}
          className={cn(
            "relative flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-all duration-200 font-medium",
            value === 'SELL'
              ? "border-red-500 bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 shadow-md"
              : "border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:border-red-300 hover:bg-red-25 dark:hover:bg-red-950/30"
          )}
        >
          <TrendingDown className={cn(
            "h-5 w-5",
            value === 'SELL' ? "text-red-600 dark:text-red-400" : "text-neutral-500"
          )} />
          <span>Sell (Short)</span>
          {value === 'SELL' && (
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full" />
          )}
        </button>
      </div>
    </div>
  );
}