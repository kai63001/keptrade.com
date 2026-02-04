'use client';

import { useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Search, Plus, TrendingUp, Bitcoin, BarChart3, Zap, Factory, LineChart } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  FOREX_SYMBOLS,
  CRYPTO_SYMBOLS,
  INDICES_SYMBOLS,
  COMMODITIES_SYMBOLS,
  FUTURES_SYMBOLS,
  getSymbolByName,
  searchSymbols,
  formatContractSize,
  type SymbolData,
} from '@/lib/data/symbols';

type SelectorCategory = SymbolData['category'] | 'custom';

interface CategoryOption {
  key: SelectorCategory;
  label: string;
  description: string;
  icon: LucideIcon;
  symbols: SymbolData[];
  hidden?: boolean;
}

const CATEGORY_OPTIONS: CategoryOption[] = [
  {
    key: 'forex',
    label: 'Forex',
    description: 'Major and minor currency pairs',
    icon: TrendingUp,
    symbols: FOREX_SYMBOLS,
  },
  {
    key: 'futures',
    label: 'Futures',
    description: 'Index, metal, and energy contracts',
    icon: Factory,
    symbols: FUTURES_SYMBOLS,
  },
  {
    key: 'crypto',
    label: 'Crypto',
    description: 'Digital assets and perpetuals',
    icon: Bitcoin,
    symbols: CRYPTO_SYMBOLS,
  },
  {
    key: 'indices',
    label: 'Indices',
    description: 'Global equity benchmarks',
    icon: BarChart3,
    symbols: INDICES_SYMBOLS,
  },
  {
    key: 'commodities',
    label: 'Commodities',
    description: 'Metals and energy markets',
    icon: Zap,
    symbols: COMMODITIES_SYMBOLS,
  },
  {
    key: 'stocks',
    label: 'Stocks',
    description: 'Equity CFDs',
    icon: LineChart,
    symbols: [],
    hidden: true,
  },
  {
    key: 'custom',
    label: 'Custom',
    description: 'Bring your own instrument',
    icon: Plus,
    symbols: [],
  },
];

const createCustomDefaults = () => ({
  category: 'custom' as const,
  contractSize: 100000,
  minLot: 0.01,
  maxLot: 100,
  pipSize: 0.0001,
  leverage: [1],
});

const parseLeverageInput = (input: string): number[] => {
  const values = input
    .split(',')
    .map(value => Number(value.trim()))
    .filter(value => Number.isFinite(value) && value > 0);

  return values.length > 0 ? values : [1];
};

const formatTickValue = (value: number) => {
  if (!Number.isFinite(value) || value <= 0) return 'N/A';
  if (value >= 1) {
    return value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  if (value >= 0.01) {
    return value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  }
  return value.toPrecision(3);
};

const getCategoryOption = (category: SelectorCategory) =>
  CATEGORY_OPTIONS.find(option => option.key === category);

const getCategoryOptionForSymbol = (symbol?: SymbolData) =>
  symbol ? CATEGORY_OPTIONS.find(option => option.key === symbol.category) : undefined;

const formatLeverageRange = (leverage: number[] | undefined) => {
  if (!leverage || leverage.length === 0) {
    return 'N/A';
  }
  const min = Math.min(...leverage);
  const max = Math.max(...leverage);
  if (min === max) {
    return `x${max}`;
  }
  return `x${min} - x${max}`;
};

interface SymbolSelectorProps {
  value: string;
  onChange: (symbol: string, symbolData: SymbolData) => void;
}

/**
 * Render a dialog-based symbol selector UI that supports category browsing, searching presets, and creating custom instruments.
 *
 * Renders a button that opens a dialog with category navigation, search results, preset symbol cards, and a custom-symbol form with live preview and computed tick/leverage summaries.
 *
 * @param value - The currently selected symbol code (empty string if none).
 * @param onChange - Callback invoked when a symbol is chosen or a custom symbol is created. Receives the selected symbol code and its corresponding `SymbolData`.
 *
 * @returns The rendered SymbolSelector component (JSX element).
 */
export function SymbolSelector({ value, onChange }: SymbolSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<SelectorCategory>('forex');
  const [customSymbol, setCustomSymbol] = useState('');
  const [customSymbolData, setCustomSymbolData] = useState(createCustomDefaults);
  const [customLeverageInput, setCustomLeverageInput] = useState('1');

  const currentSymbol = getSymbolByName(value);
  const currentCategoryOption = getCategoryOptionForSymbol(currentSymbol);
  const customPreviewSymbol = useMemo<SymbolData>(() => {
    const symbolCode = (customSymbol.trim() || 'CUSTOM').toUpperCase();
    return {
      symbol: symbolCode,
      name: customSymbol.trim()
        ? `Custom Symbol: ${symbolCode}`
        : 'Custom instrument preview',
      category: 'custom',
      contractSize: customSymbolData.contractSize,
      minLot: customSymbolData.minLot,
      maxLot: customSymbolData.maxLot,
      leverage: customSymbolData.leverage,
      pipSize: customSymbolData.pipSize,
    };
  }, [customSymbol, customSymbolData]);

  const summarySymbol = activeCategory === 'custom' ? customPreviewSymbol : currentSymbol;
  const summaryCategoryOption = activeCategory === 'custom'
    ? getCategoryOption('custom')
    : currentCategoryOption;
  const visibleCategories = useMemo(
    () => CATEGORY_OPTIONS.filter(option => !option.hidden),
    [],
  );

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) {
      return [];
    }
    return searchSymbols(searchQuery);
  }, [searchQuery]);

  const isSearching = searchQuery.trim().length > 0;
  const activeCategoryOption = getCategoryOption(activeCategory) ?? CATEGORY_OPTIONS[0];
  const symbolsToDisplay = isSearching
    ? searchResults
    : activeCategory === 'custom'
      ? []
      : activeCategoryOption.symbols;

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setSearchQuery('');
      setActiveCategory('forex');
      setCustomSymbol('');
      setCustomSymbolData(createCustomDefaults());
      setCustomLeverageInput('1');
    }
  };

  const handleCategorySelect = (category: SelectorCategory) => {
    setActiveCategory(category);
    setSearchQuery('');
    if (category === 'custom' && customSymbol === '' && searchQuery) {
      setCustomSymbol(searchQuery.toUpperCase());
    }
    if (category !== 'custom') {
      setCustomSymbol('');
      setCustomSymbolData(createCustomDefaults());
      setCustomLeverageInput('1');
    }
  };

  const handleSymbolSelect = (symbolData: SymbolData) => {
    onChange(symbolData.symbol, symbolData);
    setIsOpen(false);
    setSearchQuery('');
    setActiveCategory('forex');
    setCustomSymbol('');
    setCustomSymbolData(createCustomDefaults());
    setCustomLeverageInput('1');
  };

  const handleCustomSymbolSubmit = () => {
    const sanitizedSymbol = customSymbol.trim().toUpperCase();
    if (!sanitizedSymbol) return;

    const newSymbolData: SymbolData = {
      symbol: sanitizedSymbol,
      name: `Custom Symbol: ${sanitizedSymbol}`,
      category: 'custom',
      contractSize: customSymbolData.contractSize,
      minLot: customSymbolData.minLot,
      maxLot: customSymbolData.maxLot,
      leverage: customSymbolData.leverage,
      pipSize: customSymbolData.pipSize,
    };

    onChange(newSymbolData.symbol, newSymbolData);
    setIsOpen(false);
    setSearchQuery('');
    setActiveCategory('forex');
    setCustomSymbol('');
    setCustomSymbolData(createCustomDefaults());
    setCustomLeverageInput('1');
  };

  const handleCustomLeverageChange = (value: string) => {
    setCustomLeverageInput(value);
    setCustomSymbolData(prev => ({
      ...prev,
      leverage: parseLeverageInput(value),
    }));
  };

  const SymbolCard = ({ symbol }: { symbol: SymbolData }) => {
    const categoryMeta = getCategoryOptionForSymbol(symbol);
    const isSelected = value === symbol.symbol;
    const tickValue = symbol.contractSize * symbol.pipSize;

    return (
      <button
        type="button"
        onClick={() => handleSymbolSelect(symbol)}
        className={cn(
          'flex w-full flex-col gap-3 rounded-xl border px-4 py-4 text-left transition-all',
          isSelected
            ? 'border-primary bg-primary/10 shadow-sm'
            : 'border-neutral-200 hover:border-primary/40 hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800',
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {categoryMeta && (
              <categoryMeta.icon className="mt-1 h-4 w-4 text-neutral-500 dark:text-neutral-400" />
            )}
            <div>
              <p className="font-semibold text-neutral-900 dark:text-white">{symbol.symbol}</p>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">{symbol.name}</p>
            </div>
          </div>
          <Badge variant="outline" className="capitalize">
            {categoryMeta?.label ?? symbol.category}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs text-neutral-500 dark:text-neutral-400">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-neutral-500 dark:text-neutral-500">Contract</p>
            <p className="font-medium text-neutral-900 dark:text-white">{formatContractSize(symbol.contractSize)}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-neutral-500 dark:text-neutral-500">Lot Range</p>
            <p className="font-medium text-neutral-900 dark:text-white">{symbol.minLot} - {symbol.maxLot}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-neutral-500 dark:text-neutral-500">Tick Size</p>
            <p className="font-medium text-neutral-900 dark:text-white">{symbol.pipSize}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-neutral-500 dark:text-neutral-500">Tick Value</p>
            <p className="font-medium text-neutral-900 dark:text-white">~ {formatTickValue(tickValue)}</p>
          </div>
        </div>
      </button>
    );
  };

  const customTickValue = customSymbolData.contractSize * customSymbolData.pipSize;

  return (
    <div className="space-y-2">
      <Label htmlFor="symbol">Symbol</Label>
      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            className="h-12 w-full justify-between px-4"
            type="button"
          >
            <div className="flex flex-col items-start gap-1 text-left">
              <div className="flex items-center gap-2">
                {currentCategoryOption && (
                  <currentCategoryOption.icon className="h-4 w-4 text-neutral-500 dark:text-neutral-400" />
                )}
                <span className="font-medium">
                  {value || 'Select Symbol'}
                </span>
                {currentSymbol && (
                  <Badge variant="outline" className="text-xs capitalize">
                    {currentCategoryOption?.label ?? currentSymbol.category}
                  </Badge>
                )}
              </div>
              {currentSymbol && (
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  {currentSymbol.name}
                </span>
              )}
            </div>
            <Search className="h-4 w-4" />
          </Button>
        </DialogTrigger>
        <DialogContent className="flex max-h-[90vh] w-full flex-col overflow-y-auto p-0 sm:max-w-5xl md:max-w-6xl xl:max-w-7xl lg:overflow-hidden">
          <div className="flex min-h-0 flex-1 flex-col gap-6 lg:overflow-hidden">
            <DialogHeader className="px-6 pt-6">
              <DialogTitle>Select Trading Symbol</DialogTitle>
              <DialogDescription>
                Search across asset classes, explore preset futures contracts, or configure a custom instrument.
              </DialogDescription>
            </DialogHeader>

            <div className="grid min-h-0 flex-1 gap-0 overflow-hidden border-t border-neutral-200 dark:border-neutral-800 lg:grid-cols-[280px_minmax(0,1fr)]">
              <aside className="space-y-6 border-b border-neutral-200 px-6 pb-6 dark:border-neutral-800 lg:flex lg:min-h-0 lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r lg:pb-6 lg:pr-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <Input
                    placeholder="Search symbols (e.g., MES, EURUSD, BTCUSDT)..."
                    value={searchQuery}
                    onChange={event => setSearchQuery(event.target.value)}
                    className="pl-10"
                  />
                </div>

                <div className="space-y-3">
                  <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-500">
                    Categories
                  </p>
                  <div className="flex flex-wrap gap-2 lg:flex-col">
                    {visibleCategories.map(option => (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => handleCategorySelect(option.key)}
                        className={cn(
                          'flex w-full items-start gap-3 rounded-lg border px-3 py-3 transition-colors',
                          activeCategory === option.key && !isSearching
                            ? 'border-primary/60 bg-primary/10 text-primary'
                            : 'border-transparent hover:border-neutral-200 hover:bg-neutral-50 dark:hover:border-neutral-700 dark:hover:bg-neutral-900',
                        )}
                      >
                        <option.icon className="mt-1 h-4 w-4" />
                        <div className="flex-1 text-left">
                          <p className="text-sm font-semibold">{option.label}</p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">{option.description}</p>
                        </div>
                        {option.symbols.length > 0 && (
                          <Badge variant="secondary" className="text-xs">
                            {option.symbols.length}
                          </Badge>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {(summarySymbol) && (
                  <div className="space-y-3 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-500">
                          Selected
                        </p>
                        <p className="text-lg font-semibold text-neutral-900 dark:text-white">
                          {summarySymbol.symbol}
                        </p>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">
                          {summarySymbol.name}
                        </p>
                      </div>
                      {summaryCategoryOption && (
                        <Badge variant="secondary" className="capitalize">
                          {summaryCategoryOption.label}
                        </Badge>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs text-neutral-500 dark:text-neutral-400">
                      <div>
                        <p className="text-[11px] uppercase tracking-wide">Contract</p>
                        <p className="font-medium text-neutral-900 dark:text-white">
                          {formatContractSize(summarySymbol.contractSize)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-wide">Lot Range</p>
                        <p className="font-medium text-neutral-900 dark:text-white">
                          {summarySymbol.minLot} - {summarySymbol.maxLot}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-wide">Tick Size</p>
                        <p className="font-medium text-neutral-900 dark:text-white">
                          {summarySymbol.pipSize}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-wide">Tick Value</p>
                        <p className="font-medium text-neutral-900 dark:text-white">
                          ~ {formatTickValue(summarySymbol.contractSize * summarySymbol.pipSize)}
                        </p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-[11px] uppercase tracking-wide">Leverage</p>
                        <p className="font-medium text-neutral-900 dark:text-white">
                          {formatLeverageRange(summarySymbol.leverage)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </aside>

              <section className="min-h-0 space-y-6 overflow-y-auto p-6 pr-4">
                {isSearching ? (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">
                        Search results
                      </h3>
                      <p className="text-sm text-neutral-500 dark:text-neutral-400">
                        {searchResults.length} match{searchResults.length === 1 ? '' : 'es'} for "{searchQuery}"
                      </p>
                    </div>

                    {searchResults.length > 0 ? (
                      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {searchResults.map(symbol => (
                          <SymbolCard key={symbol.symbol} symbol={symbol} />
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-neutral-300 p-8 text-center dark:border-neutral-700">
                        <div>
                          <p className="font-medium text-neutral-900 dark:text-white">
                            No symbols found for "{searchQuery}"
                          </p>
                          <p className="text-sm text-neutral-500 dark:text-neutral-400">
                            Create a custom instrument with the correct contract and tick settings.
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setCustomSymbol(searchQuery.toUpperCase());
                            setCustomSymbolData(createCustomDefaults());
                            setCustomLeverageInput('1');
                            setActiveCategory('custom');
                            setSearchQuery('');
                          }}
                        >
                          <Plus className="mr-2 h-4 w-4" />
                          Create custom symbol
                        </Button>
                      </div>
                    )}
                  </div>
                ) : activeCategory === 'custom' ? (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">
                        Create custom symbol
                      </h3>
                      <p className="text-sm text-neutral-500 dark:text-neutral-400">
                        Define contract specs so performance, pip, and tick calculations stay accurate.
                      </p>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="customSymbol">Symbol code</Label>
                        <Input
                          id="customSymbol"
                          placeholder="MES"
                          value={customSymbol}
                          onChange={event => setCustomSymbol(event.target.value.toUpperCase())}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="customContractSize">Contract size</Label>
                        <Input
                          id="customContractSize"
                          type="number"
                          min="0"
                          value={customSymbolData.contractSize}
                          onChange={event =>
                            setCustomSymbolData(prev => ({
                              ...prev,
                              contractSize: Number(event.target.value) || 0,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="customMinLot">Min lot</Label>
                        <Input
                          id="customMinLot"
                          type="number"
                          step="0.01"
                          min="0"
                          value={customSymbolData.minLot}
                          onChange={event =>
                            setCustomSymbolData(prev => ({
                              ...prev,
                              minLot: Number(event.target.value) || 0,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="customMaxLot">Max lot</Label>
                        <Input
                          id="customMaxLot"
                          type="number"
                          step="0.01"
                          min="0"
                          value={customSymbolData.maxLot}
                          onChange={event =>
                            setCustomSymbolData(prev => ({
                              ...prev,
                              maxLot: Number(event.target.value) || 0,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="customLeverage">Leverage (comma separated)</Label>
                        <Input
                          id="customLeverage"
                          placeholder="1,5,10"
                          value={customLeverageInput}
                          onChange={event => handleCustomLeverageChange(event.target.value)}
                        />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="customPipSize">Tick size</Label>
                        <Input
                          id="customPipSize"
                          type="number"
                          step="0.00001"
                          min="0"
                          value={customSymbolData.pipSize}
                          onChange={event =>
                            setCustomSymbolData(prev => ({
                              ...prev,
                              pipSize: Number(event.target.value) || 0,
                            }))
                          }
                        />
                      </div>
                    </div>

                    <div className="rounded-lg border border-neutral-200 p-4 text-sm dark:border-neutral-800">
                      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-500">
                            Contract
                          </p>
                          <p className="font-medium text-neutral-900 dark:text-white">
                            {formatContractSize(customSymbolData.contractSize)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-500">
                            Lot range
                          </p>
                          <p className="font-medium text-neutral-900 dark:text-white">
                            {customSymbolData.minLot} - {customSymbolData.maxLot}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-500">
                            Tick size
                          </p>
                          <p className="font-medium text-neutral-900 dark:text-white">
                            {customSymbolData.pipSize}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-500">
                            Tick value
                          </p>
                          <p className="font-medium text-neutral-900 dark:text-white">
                            ~ {formatTickValue(customTickValue)}
                          </p>
                        </div>
                        <div className="md:col-span-2 lg:col-span-2">
                          <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-500">
                            Leverage
                          </p>
                          <p className="font-medium text-neutral-900 dark:text-white">
                            {formatLeverageRange(customSymbolData.leverage)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <Button onClick={handleCustomSymbolSubmit} disabled={!customSymbol.trim()}>
                        Add symbol
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setCustomSymbol('');
                          setCustomSymbolData(createCustomDefaults());
                          setCustomLeverageInput('1');
                          setActiveCategory('forex');
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">
                          {activeCategoryOption.label}
                        </h3>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">
                          {activeCategoryOption.description}
                        </p>
                      </div>
                      {activeCategoryOption.symbols.length > 0 && (
                        <Badge variant="outline" className="text-xs">
                          {activeCategoryOption.symbols.length} symbols
                        </Badge>
                      )}
                    </div>

                    {activeCategoryOption.symbols.length > 0 ? (
                      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {activeCategoryOption.symbols.map(symbol => (
                          <SymbolCard key={symbol.symbol} symbol={symbol} />
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-neutral-300 p-8 text-center dark:border-neutral-700">
                        <p className="font-medium text-neutral-900 dark:text-white">
                          No presets available yet.
                        </p>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400">
                          Switch categories or add a custom instrument instead.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}