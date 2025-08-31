"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  TrendingUp, 
  Search,
  Wallet, 
  ArrowUp,
  ArrowDown,
  DollarSign,
  Target,
  StopCircle,
  Calendar,
  Clock,
  Plus,
  Minus,
  Upload,
  FileImage,
  BookOpen,
  Star,
  X,
  CheckCircle2,
  Zap
} from "lucide-react";

interface AddTradeModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface OrderEntry {
  id: string;
  price: string;
  amount: string;
  datetime: string;
  isPending: boolean;
}

interface Target {
  id: string;
  price: string;
  amount: string;
  datetime: string;
  isPending: boolean;
}

interface ManualClose {
  id: string;
  price: string;
  amount: string;
  datetime: string;
  isPending: boolean;
}

// Mock portfolios data - in real app this would come from API
const MOCK_PORTFOLIOS = [
  { id: "1", name: "Main Portfolio", currency: "USD" },
  { id: "2", name: "Crypto Portfolio", currency: "USD" },
  { id: "3", name: "Demo Account", currency: "USD" },
];

// Mock symbols for search
const MOCK_SYMBOLS = [
  { symbol: "BTCUSD", name: "Bitcoin", type: "Crypto" },
  { symbol: "ETHUSD", name: "Ethereum", type: "Crypto" },
  { symbol: "EURUSD", name: "Euro/US Dollar", type: "Forex" },
  { symbol: "GBPUSD", name: "British Pound/US Dollar", type: "Forex" },
  { symbol: "AAPL", name: "Apple Inc.", type: "Stock" },
  { symbol: "TSLA", name: "Tesla Inc.", type: "Stock" },
  { symbol: "XAUUSD", name: "Gold", type: "Commodity" },
  { symbol: "CRUDE", name: "Crude Oil", type: "Commodity" },
];

const CONFIDENCE_LEVELS = [
  { value: 1, label: "Very Low", color: "bg-red-500" },
  { value: 2, label: "Low", color: "bg-orange-500" },
  { value: 3, label: "Medium", color: "bg-yellow-500" },
  { value: 4, label: "High", color: "bg-blue-500" },
  { value: 5, label: "Very High", color: "bg-green-500" },
];

export function AddTradeModal({ open, onClose, onSuccess }: AddTradeModalProps) {
  const { user } = useUser();
  const [isCreating, setIsCreating] = useState(false);
  const [activeTab, setActiveTab] = useState("details");
  const [symbolSearch, setSymbolSearch] = useState("");
  const [showSymbolDropdown, setShowSymbolDropdown] = useState(false);
  const [showDateTimeModal, setShowDateTimeModal] = useState(false);
  const [currentDateTimeEdit, setCurrentDateTimeEdit] = useState<{
    type: 'entry' | 'target' | 'manualClose' | 'stopLoss';
    id?: string;
    currentValue: string;
  } | null>(null);
  
  const [formData, setFormData] = useState({
    // Tab 1: Trade Details
    symbol: "",
    portfolio: "",
    type: "buy", // buy (long) or sell (short)
    fee: "0",
    contractSize: "1",
    
    // Tab 2: Orders
    entries: [{ id: "1", price: "", amount: "", datetime: new Date().toISOString().slice(0, 16), isPending: true }] as OrderEntry[],
    stopLoss: { price: "", datetime: new Date().toISOString().slice(0, 16), isPending: true },
    targets: [{ id: "1", price: "", amount: "", datetime: new Date().toISOString().slice(0, 16), isPending: true }] as Target[],
    manualCloses: [] as ManualClose[],
    
    // Tab 3: Journal
    image: null as File | null,
    strategy: "",
    notes: "",
    confidenceLevel: 3,
  });

  const filteredSymbols = MOCK_SYMBOLS.filter(s => 
    s.symbol.toLowerCase().includes(symbolSearch.toLowerCase()) ||
    s.name.toLowerCase().includes(symbolSearch.toLowerCase())
  );

  const handleSymbolSelect = (symbol: string) => {
    setFormData({ ...formData, symbol });
    setSymbolSearch(symbol);
    setShowSymbolDropdown(false);
  };

  const addEntry = () => {
    const newEntry: OrderEntry = {
      id: Date.now().toString(),
      price: "",
      amount: "",
      datetime: new Date().toISOString().slice(0, 16),
      isPending: true
    };
    setFormData({ ...formData, entries: [...formData.entries, newEntry] });
  };

  const removeEntry = (id: string) => {
    if (formData.entries.length > 1) {
      setFormData({ ...formData, entries: formData.entries.filter(e => e.id !== id) });
    }
  };

  const updateEntry = (id: string, field: keyof OrderEntry, value: string) => {
    setFormData({
      ...formData,
      entries: formData.entries.map(e => e.id === id ? { ...e, [field]: field === 'isPending' ? value === 'true' : value } : e)
    });
  };

  const addTarget = () => {
    const newTarget: Target = {
      id: Date.now().toString(),
      price: "",
      amount: "",
      datetime: new Date().toISOString().slice(0, 16),
      isPending: true
    };
    setFormData({ ...formData, targets: [...formData.targets, newTarget] });
  };

  const removeTarget = (id: string) => {
    if (formData.targets.length > 1) {
      setFormData({ ...formData, targets: formData.targets.filter(t => t.id !== id) });
    }
  };

  const updateTarget = (id: string, field: keyof Target, value: string) => {
    setFormData({
      ...formData,
      targets: formData.targets.map(t => t.id === id ? { ...t, [field]: field === 'isPending' ? value === 'true' : value } : t)
    });
  };

  const addManualClose = () => {
    const newClose: ManualClose = {
      id: Date.now().toString(),
      price: "",
      amount: "",
      datetime: new Date().toISOString().slice(0, 16),
      isPending: true
    };
    setFormData({ ...formData, manualCloses: [...formData.manualCloses, newClose] });
  };

  const removeManualClose = (id: string) => {
    setFormData({ ...formData, manualCloses: formData.manualCloses.filter(c => c.id !== id) });
  };

  const updateManualClose = (id: string, field: keyof ManualClose, value: string) => {
    setFormData({
      ...formData,
      manualCloses: formData.manualCloses.map(c => c.id === id ? { ...c, [field]: field === 'isPending' ? value === 'true' : value } : c)
    });
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setFormData({ ...formData, image: file });
    }
  };

  const handleDateTimeToggle = (type: 'entry' | 'target' | 'manualClose' | 'stopLoss', id?: string, currentValue?: string) => {
    if (type === 'entry' && id) {
      const entry = formData.entries.find(e => e.id === id);
      if (entry) {
        if (entry.isPending) {
          setCurrentDateTimeEdit({ type, id, currentValue: entry.datetime });
          setShowDateTimeModal(true);
        } else {
          updateEntry(id, 'isPending', 'true');
        }
      }
    } else if (type === 'target' && id) {
      const target = formData.targets.find(t => t.id === id);
      if (target) {
        if (target.isPending) {
          setCurrentDateTimeEdit({ type, id, currentValue: target.datetime });
          setShowDateTimeModal(true);
        } else {
          updateTarget(id, 'isPending', 'true');
        }
      }
    } else if (type === 'manualClose' && id) {
      const close = formData.manualCloses.find(c => c.id === id);
      if (close) {
        if (close.isPending) {
          setCurrentDateTimeEdit({ type, id, currentValue: close.datetime });
          setShowDateTimeModal(true);
        } else {
          updateManualClose(id, 'isPending', 'true');
        }
      }
    } else if (type === 'stopLoss') {
      if (formData.stopLoss.isPending) {
        setCurrentDateTimeEdit({ type, currentValue: formData.stopLoss.datetime });
        setShowDateTimeModal(true);
      } else {
        setFormData({ 
          ...formData, 
          stopLoss: { ...formData.stopLoss, isPending: true } 
        });
      }
    }
  };

  const handleDateTimeConfirm = (newDateTime: string) => {
    if (!currentDateTimeEdit) return;

    const { type, id } = currentDateTimeEdit;
    
    if (type === 'entry' && id) {
      updateEntry(id, 'datetime', newDateTime);
      updateEntry(id, 'isPending', 'false');
    } else if (type === 'target' && id) {
      updateTarget(id, 'datetime', newDateTime);
      updateTarget(id, 'isPending', 'false');
    } else if (type === 'manualClose' && id) {
      updateManualClose(id, 'datetime', newDateTime);
      updateManualClose(id, 'isPending', 'false');
    } else if (type === 'stopLoss') {
      setFormData({ 
        ...formData, 
        stopLoss: { ...formData.stopLoss, datetime: newDateTime, isPending: false } 
      });
    }

    setShowDateTimeModal(false);
    setCurrentDateTimeEdit(null);
  };

  const validateForm = () => {
    const errors: string[] = [];
    
    // Tab 1 validation
    if (!formData.symbol) errors.push("Symbol is required");
    if (!formData.portfolio) errors.push("Portfolio is required");
    if (!formData.contractSize || parseFloat(formData.contractSize) <= 0) {
      errors.push("Contract size must be greater than 0");
    }
    
    // Tab 2 validation
    const hasValidEntry = formData.entries.some(entry => 
      entry.price && parseFloat(entry.price) > 0 && 
      entry.amount && parseFloat(entry.amount) > 0
    );
    if (!hasValidEntry) {
      errors.push("At least one valid entry order is required");
    }
    
    return errors;
  };

  const handleCreate = async () => {
    if (!user?.id) return;

    const validationErrors = validateForm();
    if (validationErrors.length > 0) {
      alert("Please fix the following errors:\n" + validationErrors.join("\n"));
      return;
    }

    try {
      setIsCreating(true);

      const tradeData = {
        symbol: formData.symbol,
        portfolio: formData.portfolio,
        type: formData.type,
        fee: formData.fee,
        contractSize: formData.contractSize,
        entries: formData.entries.filter(entry => 
          entry.price && parseFloat(entry.price) > 0 && 
          entry.amount && parseFloat(entry.amount) > 0
        ),
        stopLoss: formData.stopLoss,
        targets: formData.targets.filter(target => 
          target.price && parseFloat(target.price) > 0 && 
          target.amount && parseFloat(target.amount) > 0
        ),
        manualCloses: formData.manualCloses.filter(close => 
          close.price && parseFloat(close.price) > 0 && 
          close.amount && parseFloat(close.amount) > 0
        ),
        strategy: formData.strategy,
        notes: formData.notes,
        confidenceLevel: formData.confidenceLevel,
        // image would be uploaded separately in real implementation
      };

      // In real implementation, this would be an API call
      console.log("Creating trade:", tradeData);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      onSuccess();
      onClose();
    } catch (error) {
      console.error("Error creating trade:", error);
    } finally {
      setIsCreating(false);
    }
  };

  const renderOrders = () => (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <ArrowUp className="h-4 w-4" />
            Entry Orders
          </Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addEntry}
            className="h-8"
          >
            <Plus className="h-3 w-3 mr-1" />
            Add Entry
          </Button>
        </div>
        
        <div className="space-y-3">
          {formData.entries.map((entry, index) => (
            <Card key={entry.id} className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">Entry {index + 1}</Badge>
                </div>
                {formData.entries.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeEntry(entry.id)}
                    className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Price</Label>
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={entry.price}
                    onChange={(e) => updateEntry(entry.id, "price", e.target.value)}
                    className="h-9"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Amount (Lots)</Label>
                  <Input
                    type="number"
                    placeholder="1.00"
                    value={entry.amount}
                    onChange={(e) => updateEntry(entry.id, "amount", e.target.value)}
                    className="h-9"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Date & Time
                  </Label>
                  <div className="flex items-center gap-2 p-2 rounded-lg border cursor-pointer" onClick={() => handleDateTimeToggle('entry', entry.id)}>
                 <div className="relative">
                   <div className={`w-12 h-6 rounded-full ${entry.isPending ? 'bg-orange-400' : 'bg-green-500'}`}>
                     <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full flex items-center justify-center ${entry.isPending ? 'left-0.5' : 'left-6'}`}>
                       {entry.isPending ? (
                         <Clock className="h-3 w-3 text-orange-600" />
                       ) : (
                         <CheckCircle2 className="h-3 w-3 text-green-600" />
                       )}
                     </div>
                   </div>
                 </div>
                 <div className="flex-1 min-w-0">
                   {entry.isPending ? (
                     <span className="text-sm text-orange-600">Pending</span>
                   ) : (
                     <span className="text-sm text-green-700 truncate">
                       {new Date(entry.datetime).toLocaleString('en-US', {
                         month: 'short',
                         day: 'numeric',
                         hour: '2-digit',
                         minute: '2-digit'
                       })}
                     </span>
                   )}
                 </div>
               </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Stop Loss Section */}
      <div className="space-y-4">
        <Label className="flex items-center gap-2 text-sm font-medium">
          <StopCircle className="h-4 w-4" />
          Stop Loss
        </Label>
        
        <Card className="p-4 bg-gradient-to-r from-red-50 to-red-100 dark:from-red-950 dark:to-red-900 border-red-200 dark:border-red-800">
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1 col-span-2">
              <Label className="text-xs text-muted-foreground">Price</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={formData.stopLoss.price}
                onChange={(e) => setFormData({ 
                  ...formData, 
                  stopLoss: { ...formData.stopLoss, price: e.target.value } 
                })}
                className="h-9"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Date & Time
              </Label>
              <div className="flex items-center gap-2 p-2 rounded-lg border cursor-pointer" onClick={() => handleDateTimeToggle('stopLoss')}>
                 <div className="relative">
                   <div className={`w-12 h-6 rounded-full ${formData.stopLoss.isPending ? 'bg-orange-400' : 'bg-green-500'}`}>
                     <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full flex items-center justify-center ${formData.stopLoss.isPending ? 'left-0.5' : 'left-6'}`}>
                       {formData.stopLoss.isPending ? (
                         <Clock className="h-3 w-3 text-orange-600" />
                       ) : (
                         <CheckCircle2 className="h-3 w-3 text-green-600" />
                       )}
                     </div>
                   </div>
                 </div>
                 <div className="flex-1 min-w-0">
                   {formData.stopLoss.isPending ? (
                     <span className="text-sm text-orange-600">Pending</span>
                   ) : (
                     <span className="text-sm text-green-700 truncate">
                       {new Date(formData.stopLoss.datetime).toLocaleString('en-US', {
                         month: 'short',
                         day: 'numeric',
                         hour: '2-digit',
                         minute: '2-digit'
                       })}
                     </span>
                   )}
                 </div>
               </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Targets Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Target className="h-4 w-4" />
            Take Profit Targets
          </Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addTarget}
            className="h-8"
          >
            <Plus className="h-3 w-3 mr-1" />
            Add Target
          </Button>
        </div>
        
        <div className="space-y-3">
          {formData.targets.map((target, index) => (
            <Card key={target.id} className="p-4 bg-gradient-to-r from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 border-green-200 dark:border-green-800">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="border-green-300 text-green-700 dark:border-green-700 dark:text-green-300">
                    Target {index + 1}
                  </Badge>
                </div>
                {formData.targets.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeTarget(target.id)}
                    className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Price</Label>
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={target.price}
                    onChange={(e) => updateTarget(target.id, "price", e.target.value)}
                    className="h-9"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Amount (Lots)</Label>
                  <Input
                    type="number"
                    placeholder="1.00"
                    value={target.amount}
                    onChange={(e) => updateTarget(target.id, "amount", e.target.value)}
                    className="h-9"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Date & Time
                  </Label>
                  <div className="flex items-center gap-2 p-2 rounded-lg border cursor-pointer" onClick={() => handleDateTimeToggle('target', target.id)}>
                     <div className="relative">
                       <div className={`w-12 h-6 rounded-full ${target.isPending ? 'bg-orange-400' : 'bg-green-500'}`}>
                         <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full flex items-center justify-center ${target.isPending ? 'left-0.5' : 'left-6'}`}>
                           {target.isPending ? (
                             <Clock className="h-3 w-3 text-orange-600" />
                           ) : (
                             <CheckCircle2 className="h-3 w-3 text-green-600" />
                           )}
                         </div>
                       </div>
                     </div>
                     <div className="flex-1 min-w-0">
                       {target.isPending ? (
                         <span className="text-sm text-orange-600">Pending</span>
                       ) : (
                         <span className="text-sm text-green-700 truncate">
                           {new Date(target.datetime).toLocaleString('en-US', {
                             month: 'short',
                             day: 'numeric',
                             hour: '2-digit',
                             minute: '2-digit'
                           })}
                         </span>
                       )}
                     </div>
                   </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Manual Closes Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <X className="h-4 w-4" />
            Manual Closes
          </Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addManualClose}
            className="h-8"
          >
            <Plus className="h-3 w-3 mr-1" />
            Add Close
          </Button>
        </div>
        
        {formData.manualCloses.length > 0 && (
          <div className="space-y-3">
            {formData.manualCloses.map((close, index) => (
              <Card key={close.id} className="p-4 bg-gradient-to-r from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900 border-orange-200 dark:border-orange-800">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="border-orange-300 text-orange-700 dark:border-orange-700 dark:text-orange-300">
                      Close {index + 1}
                    </Badge>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeManualClose(close.id)}
                    className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Price</Label>
                    <Input
                      type="number"
                      placeholder="0.00"
                      value={close.price}
                      onChange={(e) => updateManualClose(close.id, "price", e.target.value)}
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Amount (Lots)</Label>
                    <Input
                      type="number"
                      placeholder="1.00"
                      value={close.amount}
                      onChange={(e) => updateManualClose(close.id, "amount", e.target.value)}
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Date & Time
                    </Label>
                    <div className="flex items-center gap-2 p-2 rounded-lg border cursor-pointer" onClick={() => handleDateTimeToggle('manualClose', close.id)}>
                       <div className="relative">
                         <div className={`w-12 h-6 rounded-full ${close.isPending ? 'bg-orange-400' : 'bg-green-500'}`}>
                           <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full flex items-center justify-center ${close.isPending ? 'left-0.5' : 'left-6'}`}>
                             {close.isPending ? (
                               <Clock className="h-3 w-3 text-orange-600" />
                             ) : (
                               <CheckCircle2 className="h-3 w-3 text-green-600" />
                             )}
                           </div>
                         </div>
                       </div>
                       <div className="flex-1 min-w-0">
                         {close.isPending ? (
                           <span className="text-sm text-orange-600">Pending</span>
                         ) : (
                           <span className="text-sm text-green-700 truncate">
                             {new Date(close.datetime).toLocaleString('en-US', {
                               month: 'short',
                               day: 'numeric',
                               hour: '2-digit',
                               minute: '2-digit'
                             })}
                           </span>
                         )}
                       </div>
                     </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
        
        {formData.manualCloses.length === 0 && (
          <Card className="p-6 border-dashed">
            <div className="text-center text-muted-foreground">
              <X className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No manual closes added</p>
              <p className="text-xs">Click &quot;Add Close&quot; to record manual position closures</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );

  const renderJournal = () => (
    <div className="space-y-6">
      <div className="space-y-4">
        <Label className="flex items-center gap-2 text-sm font-medium">
          <FileImage className="h-4 w-4" />
          Chart Screenshot
        </Label>
        
        <Card className="p-6 border-dashed border-2 hover:border-primary/50 transition-colors">
          <div className="text-center">
            {formData.image ? (
              <div className="space-y-4">
                <div className="flex items-center justify-center">
                  <div className="p-3 rounded-lg bg-green-100 dark:bg-green-900">
                    <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
                  </div>
                </div>
                <div>
                  <p className="font-medium text-green-700 dark:text-green-300">
                    {formData.image.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {(formData.image.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFormData({ ...formData, image: null })}
                >
                  Remove Image
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-center">
                  <div className="p-3 rounded-lg bg-muted">
                    <Upload className="h-8 w-8 text-muted-foreground" />
                  </div>
                </div>
                <div>
                  <p className="font-medium">Upload Chart Screenshot</p>
                  <p className="text-sm text-muted-foreground">
                    Drag and drop or click to select an image
                  </p>
                </div>
                <div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    id="image-upload"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('image-upload')?.click()}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Choose Image
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Strategy */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2 text-sm font-medium">
          <Target className="h-4 w-4" />
          Trading Strategy
        </Label>
        <Input
          placeholder="e.g., Breakout, Support/Resistance, Moving Average Crossover..."
          value={formData.strategy}
          onChange={(e) => setFormData({ ...formData, strategy: e.target.value })}
          className="h-12 text-base"
        />
      </div>

      {/* Notes */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2 text-sm font-medium">
          <BookOpen className="h-4 w-4" />
          Trade Notes
        </Label>
        <Textarea
          placeholder="Document your analysis, market conditions, reasoning for the trade, lessons learned, etc..."
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          rows={6}
          className="resize-none text-base"
        />
      </div>

      {/* Confidence Level */}
      <div className="space-y-4">
        <Label className="flex items-center gap-2 text-sm font-medium">
          <Star className="h-4 w-4" />
          Confidence Level
        </Label>
        
        <Card className="p-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">How confident are you in this trade?</span>
              <div className="flex items-center gap-2">
                <Badge 
                  variant="outline" 
                  className={`${CONFIDENCE_LEVELS[formData.confidenceLevel - 1].color} text-white border-transparent`}
                >
                  {formData.confidenceLevel}/5
                </Badge>
                <span className="text-sm font-medium">
                  {CONFIDENCE_LEVELS[formData.confidenceLevel - 1].label}
                </span>
              </div>
            </div>
            
            <div className="grid grid-cols-5 gap-2">
              {CONFIDENCE_LEVELS.map((level) => (
                <Button
                  key={level.value}
                  type="button"
                  variant={formData.confidenceLevel === level.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFormData({ ...formData, confidenceLevel: level.value })}
                  className={`h-12 flex flex-col gap-1 ${
                    formData.confidenceLevel === level.value 
                      ? `${level.color} text-white border-transparent hover:${level.color}/90` 
                      : "hover:bg-accent"
                  }`}
                >
                  <div className="flex">
                    {Array.from({ length: level.value }, (_, i) => (
                      <Star key={i} className="h-3 w-3 fill-current" />
                    ))}
                  </div>
                  <span className="text-xs">{level.label}</span>
                </Button>
              ))}
            </div>
            
            <div className="bg-muted/50 rounded-lg p-3">
              <div className="text-xs font-medium text-muted-foreground mb-1">Confidence Guide:</div>
              <div className="text-xs text-muted-foreground space-y-1">
                <div><strong>1-2:</strong> Low confidence, small position size</div>
                <div><strong>3:</strong> Moderate confidence, standard position</div>
                <div><strong>4-5:</strong> High confidence, consider larger position</div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );

  const renderTradeDetails = () => (
    <div className="space-y-6">
      <div className="space-y-2 relative">
        <Label className="flex items-center gap-2 text-label">
          <Search className="h-4 w-4" />
          Symbol
        </Label>
        <div className="relative">
          <Input
            placeholder="Search for symbol (e.g., BTCUSD, EURUSD)..."
            value={symbolSearch}
            onChange={(e) => {
              setSymbolSearch(e.target.value);
              setShowSymbolDropdown(true);
            }}
            onFocus={() => setShowSymbolDropdown(true)}
            className="h-12 text-base"
          />
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        </div>
        
        {showSymbolDropdown && symbolSearch && (
          <Card className="absolute top-full left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto">
            <CardContent className="p-2">
              {filteredSymbols.length > 0 ? (
                filteredSymbols.map((symbol) => (
                  <div
                    key={symbol.symbol}
                    className="flex items-center justify-between p-3 hover:bg-accent rounded-lg cursor-pointer"
                    onClick={() => handleSymbolSelect(symbol.symbol)}
                  >
                    <div>
                      <div className="font-semibold">{symbol.symbol}</div>
                      <div className="text-sm text-muted-foreground">{symbol.name}</div>
                    </div>
                    <Badge variant="outline">{symbol.type}</Badge>
                  </div>
                ))
              ) : (
                <div className="p-3 text-center text-muted-foreground">
                  No symbols found
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Portfolio Selection */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2 text-label">
          <Wallet className="h-4 w-4" />
          Portfolio
        </Label>
        <Select
          value={formData.portfolio}
          onValueChange={(value) => setFormData({ ...formData, portfolio: value })}
        >
          <SelectTrigger className="h-12">
            <SelectValue placeholder="Select portfolio" />
          </SelectTrigger>
          <SelectContent>
            {MOCK_PORTFOLIOS.map((portfolio) => (
              <SelectItem key={portfolio.id} value={portfolio.id}>
                <div className="flex items-center gap-2">
                  <span>{portfolio.name}</span>
                  <Badge variant="outline">{portfolio.currency}</Badge>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Trade Type */}
      <div className="space-y-2">
        <Label className="text-label">Trade Type</Label>
        <div className="grid grid-cols-2 gap-3">
          <Card 
            className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
              formData.type === "buy"
                ? "ring-2 ring-green-500 bg-green-50 dark:bg-green-950"
                : "hover:bg-accent/50"
            }`}
            onClick={() => setFormData({ ...formData, type: "buy" })}
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900">
                    <ArrowUp className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <div className="font-semibold">Buy (Long)</div>
                    <div className="text-xs text-muted-foreground">Bullish position</div>
                  </div>
                </div>
                {formData.type === "buy" && (
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                )}
              </div>
            </CardContent>
          </Card>

          <Card 
            className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
              formData.type === "sell"
                ? "ring-2 ring-red-500 bg-red-50 dark:bg-red-950"
                : "hover:bg-accent/50"
            }`}
            onClick={() => setFormData({ ...formData, type: "sell" })}
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900">
                    <ArrowDown className="h-5 w-5 text-red-600 dark:text-red-400" />
                  </div>
                  <div>
                    <div className="font-semibold">Sell (Short)</div>
                    <div className="text-xs text-muted-foreground">Bearish position</div>
                  </div>
                </div>
                {formData.type === "sell" && (
                  <CheckCircle2 className="h-5 w-5 text-red-500" />
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Fee and Contract Size */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <DollarSign className="h-4 w-4" />
            Fee
          </Label>
          <Input
            type="number"
            placeholder="0.00"
            value={formData.fee}
            onChange={(e) => setFormData({ ...formData, fee: e.target.value })}
            className="h-12 text-base"
          />
        </div>
        
        <div className="space-y-2">
          <Label className="text-sm font-medium">Contract Size</Label>
          <Input
            type="number"
            placeholder="1.00"
            value={formData.contractSize}
            onChange={(e) => setFormData({ ...formData, contractSize: e.target.value })}
            className="h-12 text-base"
          />
        </div>
      </div>
    </div>
  );

  return (
    <>
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto bg-card border border-border rounded-lg shadow-lg">

        <DialogHeader className="pb-2 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-lg bg-primary flex items-center justify-center">
                <Plus className="h-6 w-6 text-white" />
              </div>
              <div>
                <DialogTitle className="text-2xl font-semibold text-foreground flex items-center gap-2">
                  Add Trade
                </DialogTitle>
                <DialogDescription className="text-base text-muted-foreground">
                  Record your trading activity with detailed information
                </DialogDescription>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="py-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-6 bg-muted">
              <TabsTrigger value="details" className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Trade Details
              </TabsTrigger>
              <TabsTrigger value="orders" className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                Orders
              </TabsTrigger>
              <TabsTrigger value="journal" className="flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                Journal
              </TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="space-y-6">
              {renderTradeDetails()}
            </TabsContent>

            <TabsContent value="orders" className="space-y-6">
              {renderOrders()}
            </TabsContent>

            <TabsContent value="journal" className="space-y-6">
              {renderJournal()}
            </TabsContent>
          </Tabs>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-6 border-t border-border">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          
          <Button 
            onClick={handleCreate}
            disabled={isCreating || !formData.symbol || !formData.portfolio}
            className="min-w-[120px]"
          >
            {isCreating ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Creating...
              </>
            ) : (
              <>
                <Zap className="h-4 w-4 mr-2" />
                Add Trade
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>

    {/* DateTime Selection Modal */}
    <Dialog open={showDateTimeModal} onOpenChange={setShowDateTimeModal}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-medium">
            Choose date and time
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 pt-4">
          <Input
            type="datetime-local"
            value={currentDateTimeEdit?.currentValue || ''}
            onChange={(e) => {
              if (currentDateTimeEdit) {
                setCurrentDateTimeEdit({
                  ...currentDateTimeEdit,
                  currentValue: e.target.value
                });
              }
            }}
            className="h-10"
          />
          
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowDateTimeModal(false);
                setCurrentDateTimeEdit(null);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (currentDateTimeEdit?.currentValue) {
                  handleDateTimeConfirm(currentDateTimeEdit.currentValue);
                }
              }}
              disabled={!currentDateTimeEdit?.currentValue}
            >
              Confirm
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}