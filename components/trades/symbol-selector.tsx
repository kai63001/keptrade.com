'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Search, Plus, TrendingUp, Bitcoin, BarChart3, Zap } from 'lucide-react';
import { 
  FOREX_SYMBOLS, 
  CRYPTO_SYMBOLS, 
  INDICES_SYMBOLS, 
  COMMODITIES_SYMBOLS,
  getSymbolByName,
  searchSymbols,
  formatContractSize,
  type SymbolData 
} from '@/lib/data/symbols';

interface SymbolSelectorProps {
  value: string;
  onChange: (symbol: string, symbolData: SymbolData) => void;
}

export function SymbolSelector({ value, onChange }: SymbolSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [customSymbol, setCustomSymbol] = useState('');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customSymbolData, setCustomSymbolData] = useState<Partial<SymbolData>>({
    category: 'custom',
    contractSize: 100000,
    minLot: 0.01,
    maxLot: 100,
    pipSize: 0.0001,
  });

  const currentSymbol = getSymbolByName(value);
  const searchResults = searchQuery ? searchSymbols(searchQuery) : [];

  const handleSymbolSelect = (symbolData: SymbolData) => {
    onChange(symbolData.symbol, symbolData);
    setIsOpen(false);
    setSearchQuery('');
  };

  const handleCustomSymbolSubmit = () => {
    if (!customSymbol.trim()) return;
    
    const newSymbolData: SymbolData = {
      symbol: customSymbol.toUpperCase(),
      name: `Custom Symbol: ${customSymbol.toUpperCase()}`,
      category: 'custom',
      contractSize: customSymbolData.contractSize || 100000,
      minLot: customSymbolData.minLot || 0.01,
      maxLot: customSymbolData.maxLot || 100,
      leverage: [1],
      pipSize: customSymbolData.pipSize || 0.0001,
    };

    onChange(newSymbolData.symbol, newSymbolData);
    setIsOpen(false);
    setShowCustomForm(false);
    setCustomSymbol('');
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'forex': return <TrendingUp className="h-4 w-4" />;
      case 'crypto': return <Bitcoin className="h-4 w-4" />;
      case 'indices': return <BarChart3 className="h-4 w-4" />;
      case 'commodities': return <Zap className="h-4 w-4" />;
      default: return <TrendingUp className="h-4 w-4" />;
    }
  };

  const SymbolCard = ({ symbol }: { symbol: SymbolData }) => (
    <div
      className="p-3 border border-neutral-200 dark:border-neutral-700 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer transition-colors"
      onClick={() => handleSymbolSelect(symbol)}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {getCategoryIcon(symbol.category)}
          <span className="font-semibold text-neutral-900 dark:text-white">
            {symbol.symbol}
          </span>
          <Badge variant="outline" className="text-xs">
            {formatContractSize(symbol.contractSize)}
          </Badge>
        </div>
      </div>
      <p className="text-sm text-neutral-600 dark:text-neutral-400 truncate">
        {symbol.name}
      </p>
    </div>
  );

  return (
    <div className="space-y-2">
      <Label htmlFor="symbol">Symbol</Label>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            className="w-full justify-between h-12 px-4"
            type="button"
          >
            <div className="flex items-center gap-2">
              {currentSymbol && getCategoryIcon(currentSymbol.category)}
              <span className="font-medium">
                {value || 'Select Symbol'}
              </span>
              {currentSymbol && (
                <Badge variant="outline" className="text-xs">
                  {formatContractSize(currentSymbol.contractSize)}
                </Badge>
              )}
            </div>
            <Search className="h-4 w-4" />
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle>Select Trading Symbol</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <Input
                placeholder="Search symbols (e.g., EURUSD, BTCUSDT, GOLD)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Search Results */}
            {searchQuery && (
              <div className="space-y-3">
                <h3 className="font-medium text-neutral-900 dark:text-white">
                  Search Results ({searchResults.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto">
                  {searchResults.map((symbol) => (
                    <SymbolCard key={symbol.symbol} symbol={symbol} />
                  ))}
                  {searchResults.length === 0 && (
                    <div className="col-span-2 text-center py-8 text-neutral-500 dark:text-neutral-400">
                      <p>No symbols found matching &quot;{searchQuery}&quot;</p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-2"
                        onClick={() => {
                          setCustomSymbol(searchQuery);
                          setShowCustomForm(true);
                          setSearchQuery('');
                        }}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add &quot;{searchQuery}&quot; as custom symbol
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Category Tabs */}
            {!searchQuery && (
              <Tabs defaultValue="forex" className="w-full">
                <TabsList className="grid w-full grid-cols-5">
                  <TabsTrigger value="forex" className="flex items-center gap-1">
                    <TrendingUp className="h-4 w-4" />
                    Forex
                  </TabsTrigger>
                  <TabsTrigger value="crypto" className="flex items-center gap-1">
                    <Bitcoin className="h-4 w-4" />
                    Crypto
                  </TabsTrigger>
                  <TabsTrigger value="indices" className="flex items-center gap-1">
                    <BarChart3 className="h-4 w-4" />
                    Indices
                  </TabsTrigger>
                  <TabsTrigger value="commodities" className="flex items-center gap-1">
                    <Zap className="h-4 w-4" />
                    Metals
                  </TabsTrigger>
                  <TabsTrigger value="custom" className="flex items-center gap-1">
                    <Plus className="h-4 w-4" />
                    Custom
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="forex" className="mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                    {FOREX_SYMBOLS.map((symbol) => (
                      <SymbolCard key={symbol.symbol} symbol={symbol} />
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="crypto" className="mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                    {CRYPTO_SYMBOLS.map((symbol) => (
                      <SymbolCard key={symbol.symbol} symbol={symbol} />
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="indices" className="mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                    {INDICES_SYMBOLS.map((symbol) => (
                      <SymbolCard key={symbol.symbol} symbol={symbol} />
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="commodities" className="mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                    {COMMODITIES_SYMBOLS.map((symbol) => (
                      <SymbolCard key={symbol.symbol} symbol={symbol} />
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="custom" className="mt-4">
                  <div className="space-y-4">
                    <div className="text-center py-8">
                      <p className="text-neutral-600 dark:text-neutral-400 mb-4">
                        Can&apos;t find your symbol? Create a custom one.
                      </p>
                      <Button onClick={() => setShowCustomForm(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Custom Symbol
                      </Button>
                    </div>

                    {showCustomForm && (
                      <div className="border border-neutral-200 dark:border-neutral-700 rounded-lg p-4 space-y-4">
                        <h4 className="font-medium">Create Custom Symbol</h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="customSymbol">Symbol</Label>
                            <Input
                              id="customSymbol"
                              placeholder="CUSTOM"
                              value={customSymbol}
                              onChange={(e) => setCustomSymbol(e.target.value.toUpperCase())}
                            />
                          </div>
                          <div>
                            <Label htmlFor="contractSize">Contract Size</Label>
                            <Input
                              id="contractSize"
                              type="number"
                              value={customSymbolData.contractSize}
                              onChange={(e) => setCustomSymbolData(prev => ({
                                ...prev,
                                contractSize: parseInt(e.target.value) || 100000
                              }))}
                            />
                          </div>
                          <div>
                            <Label htmlFor="minLot">Min Lot</Label>
                            <Input
                              id="minLot"
                              type="number"
                              step="0.01"
                              value={customSymbolData.minLot}
                              onChange={(e) => setCustomSymbolData(prev => ({
                                ...prev,
                                minLot: parseFloat(e.target.value) || 0.01
                              }))}
                            />
                          </div>
                          <div>
                            <Label htmlFor="maxLot">Max Lot</Label>
                            <Input
                              id="maxLot"
                              type="number"
                              value={customSymbolData.maxLot}
                              onChange={(e) => setCustomSymbolData(prev => ({
                                ...prev,
                                maxLot: parseFloat(e.target.value) || 100
                              }))}
                            />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={handleCustomSymbolSubmit}>
                            Add Symbol
                          </Button>
                          <Button variant="outline" onClick={() => setShowCustomForm(false)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            )}
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}