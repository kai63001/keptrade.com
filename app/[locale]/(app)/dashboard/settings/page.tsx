'use client';

import { useState, useEffect, ChangeEvent } from 'react';
import { useUser } from '@clerk/nextjs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { 
  Clock, 
  Globe, 
  Bell, 
  Palette, 
  User, 
  Save,
  Monitor,
  Sun,
  Moon,
  Search,
  Target
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  getTimezonesByRegion, 
  searchTimezones,
  getTimezoneByValue,
  type TimezoneData
} from '@/lib/data/timezones';
import { DEFAULT_BREAKEVEN_SETTINGS, normalizeBreakevenSettings } from '@/lib/utils/breakeven';
import { cn } from '@/lib/utils';

const DATE_FORMATS = [
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY (US Format)' },
  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (EU Format)' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (ISO Format)' },
  { value: 'DD MMM YYYY', label: 'DD MMM YYYY (01 Jan 2024)' },
];

const TIME_FORMATS = [
  { value: '12h', label: '12-hour (1:30 PM)' },
  { value: '24h', label: '24-hour (13:30)' },
];

interface UserSettings {
  timezone: string;
  dateFormat: string;
  timeFormat: string;
  theme: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  tradeReminders: boolean;
  weekendMode: boolean;
  autoBackup: boolean;
  breakevenType: 'amount' | 'percent';
  breakevenFrom: number;
  breakevenTo: number;
}

export default function SettingsPage() {
  const { user, isLoaded } = useUser();
  const [settings, setSettings] = useState<UserSettings>({
    timezone: 'UTC',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: '12h',
    theme: 'system',
    emailNotifications: true,
    pushNotifications: true,
    tradeReminders: true,
    weekendMode: false,
    autoBackup: true,
    breakevenType: DEFAULT_BREAKEVEN_SETTINGS.type,
    breakevenFrom: DEFAULT_BREAKEVEN_SETTINGS.from,
    breakevenTo: DEFAULT_BREAKEVEN_SETTINGS.to,
  });
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [timezoneSearch, setTimezoneSearch] = useState('');
  const [timezoneTab, setTimezoneTab] = useState('popular');
  const [activeTab, setActiveTab] = useState('trade-settings');
  const [breakevenFromInput, setBreakevenFromInput] = useState(String(DEFAULT_BREAKEVEN_SETTINGS.from));
  const [breakevenToInput, setBreakevenToInput] = useState(String(DEFAULT_BREAKEVEN_SETTINGS.to));

  const tabGroups = [
    {
      label: 'User',
      items: [
        { label: 'Account', value: 'account-information' },
      ],
    },
    {
      label: 'General',
      items: [
        { label: 'Trade settings', value: 'trade-settings' },
        { label: 'Time & date', value: 'time-date' },
        { label: 'Appearance', value: 'appearance' },
        { label: 'Notifications', value: 'notifications' },
        { label: 'Trading preferences', value: 'trading-preferences' },
      ],
    },
  ];

  // Load user settings
  useEffect(() => {
    if (isLoaded && user) {
      loadUserSettings();
    }
  }, [isLoaded, user]);

  useEffect(() => {
    if (Number.isFinite(settings.breakevenFrom)) {
      setBreakevenFromInput(settings.breakevenFrom.toString());
    }
  }, [settings.breakevenFrom]);

  useEffect(() => {
    if (Number.isFinite(settings.breakevenTo)) {
      setBreakevenToInput(settings.breakevenTo.toString());
    }
  }, [settings.breakevenTo]);

  const loadUserSettings = async () => {
    try {
      const response = await fetch('/api/user/settings');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          const normalizedBreakeven = normalizeBreakevenSettings({
            breakevenType: data.settings?.breakevenType,
            breakevenFrom: data.settings?.breakevenFrom,
            breakevenTo: data.settings?.breakevenTo,
          });

          setSettings(prev => ({
            ...prev,
            ...data.settings,
            breakevenType: normalizedBreakeven.type,
            breakevenFrom: normalizedBreakeven.from,
            breakevenTo: normalizedBreakeven.to,
          }));
          setBreakevenFromInput(normalizedBreakeven.from.toString());
          setBreakevenToInput(normalizedBreakeven.to.toString());
        }
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSettingChange = (key: keyof UserSettings, value: string | boolean | number) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleBreakevenInputChange = (key: 'breakevenFrom' | 'breakevenTo') => (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;

    if (key === 'breakevenFrom') {
      setBreakevenFromInput(value);
    } else {
      setBreakevenToInput(value);
    }

    if (value.trim() === '') {
      setSettings(prev => ({ ...prev, [key]: Number.NaN }));
    } else {
      const numericValue = Number(value);
      setSettings(prev => ({ ...prev, [key]: Number.isNaN(numericValue) ? Number.NaN : numericValue }));
    }

    setHasChanges(true);
  };

  const resetBreakevenToDefaults = () => {
    setSettings(prev => ({
      ...prev,
      breakevenType: DEFAULT_BREAKEVEN_SETTINGS.type,
      breakevenFrom: DEFAULT_BREAKEVEN_SETTINGS.from,
      breakevenTo: DEFAULT_BREAKEVEN_SETTINGS.to,
    }));
    setBreakevenFromInput(String(DEFAULT_BREAKEVEN_SETTINGS.from));
    setBreakevenToInput(String(DEFAULT_BREAKEVEN_SETTINGS.to));
    setHasChanges(true);
  };

  const saveSettings = async () => {
    setIsSaving(true);
    try {
      const sanitizedBreakevenFrom = Number.isFinite(settings.breakevenFrom)
        ? settings.breakevenFrom
        : DEFAULT_BREAKEVEN_SETTINGS.from;
      const sanitizedBreakevenTo = Number.isFinite(settings.breakevenTo)
        ? settings.breakevenTo
        : DEFAULT_BREAKEVEN_SETTINGS.to;

      if (sanitizedBreakevenFrom > sanitizedBreakevenTo) {
        toast.error('Breakeven range is invalid. "From" must be less than or equal to "To".');
        setIsSaving(false);
        return;
      }

      const payload = {
        ...settings,
        breakevenFrom: sanitizedBreakevenFrom,
        breakevenTo: sanitizedBreakevenTo,
      };

      const response = await fetch('/api/user/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        toast.success('Settings saved successfully!');
        setSettings(prev => ({
          ...prev,
          breakevenFrom: sanitizedBreakevenFrom,
          breakevenTo: sanitizedBreakevenTo,
        }));
        setHasChanges(false);
      } else {
        throw new Error(data.error || 'Failed to save settings');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const getCurrentTime = () => {
    const now = new Date();
    // Validate timezone - if invalid, fall back to UTC
    let timezone = settings.timezone;
    const timezoneData = getTimezoneByValue(timezone);
    if (!timezone || !timezoneData) {
      timezone = 'UTC';
    }
    
    try {
      return now.toLocaleString('en-US', {
        timeZone: timezone,
        hour12: settings.timeFormat === '12h',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch {
      // Fallback to UTC if timezone is invalid
      return now.toLocaleString('en-US', {
        timeZone: 'UTC',
        hour12: settings.timeFormat === '12h',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    }
  };

  const getTimezoneOptions = (): TimezoneData[] => {
    if (timezoneSearch.trim()) {
      return searchTimezones(timezoneSearch);
    }
    return getTimezonesByRegion(timezoneTab);
  };

  const sanitizedBreakevenFrom = Number.isFinite(settings.breakevenFrom)
    ? settings.breakevenFrom
    : DEFAULT_BREAKEVEN_SETTINGS.from;
  const sanitizedBreakevenTo = Number.isFinite(settings.breakevenTo)
    ? settings.breakevenTo
    : DEFAULT_BREAKEVEN_SETTINGS.to;

  const breakevenSymbol = settings.breakevenType === 'percent' ? '%' : '$';
  const formatBreakevenValue = (value: number) =>
    settings.breakevenType === 'percent'
      ? `${value.toFixed(2)}%`
      : `$${value.toFixed(2)}`;

  const renderActiveTabContent = () => {
    switch (activeTab) {
      case 'trade-settings':
        return (
          <Card id="trade-settings" className="scroll-mt-24">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Trade Settings
              </CardTitle>
              <CardDescription>
                Define when a closed trade should be treated as breakeven across the dashboard and analytics.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 lg:grid-cols-[220px,1fr]">
                <div className="space-y-2">
                  <Label>Breakeven Type</Label>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={settings.breakevenType === 'amount' ? 'default' : 'outline'}
                      onClick={() => handleSettingChange('breakevenType', 'amount')}
                    >
                      $ Amount
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={settings.breakevenType === 'percent' ? 'default' : 'outline'}
                      onClick={() => handleSettingChange('breakevenType', 'percent')}
                    >
                      % Percent
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Amount compares against net profit after fees. Percent measures net profit relative to position size.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="breakeven-from">Range From</Label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                        {breakevenSymbol}
                      </span>
                      <Input
                        id="breakeven-from"
                        type="text"
                        inputMode="decimal"
                        pattern="^-?\\d*(\\.\\d{0,4})?$"
                        value={breakevenFromInput}
                        onChange={handleBreakevenInputChange('breakevenFrom')}
                        placeholder="-10.00"
                        className="pl-7"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Lowest net {settings.breakevenType === 'percent' ? 'percent change' : 'P&L amount'} still considered breakeven.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="breakeven-to">Range To</Label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                        {breakevenSymbol}
                      </span>
                      <Input
                        id="breakeven-to"
                        type="text"
                        inputMode="decimal"
                        pattern="^-?\\d*(\\.\\d{0,4})?$"
                        value={breakevenToInput}
                        onChange={handleBreakevenInputChange('breakevenTo')}
                        placeholder="10.00"
                        className="pl-7"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Highest net {settings.breakevenType === 'percent' ? 'percent change' : 'P&L amount'} still treated as breakeven.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-dashed border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900/40 dark:text-neutral-200">
                Closed trades with net results between <span className="font-medium">{formatBreakevenValue(sanitizedBreakevenFrom)}</span> and <span className="font-medium">{formatBreakevenValue(sanitizedBreakevenTo)}</span> will appear as breakeven on your dashboard and analytics.
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  Need a fresh start? Reset restores the default ±10 {settings.breakevenType === 'percent' ? 'percent' : 'unit'} window.
                </p>
                <Button type="button" variant="outline" size="sm" onClick={resetBreakevenToDefaults}>
                  Reset to defaults
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      case 'time-date':
        return (
          <Card id="time-date" className="scroll-mt-24">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Time & Date
              </CardTitle>
              <CardDescription>
                Configure how dates and times are displayed throughout the application
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-neutral-400" />
                    <Input
                      placeholder="Search timezones..."
                      value={timezoneSearch}
                      onChange={(e) => setTimezoneSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                {!timezoneSearch && (
                  <Tabs value={timezoneTab} onValueChange={setTimezoneTab} className="w-full">
                    <TabsList className="grid grid-cols-4 lg:grid-cols-6">
                      <TabsTrigger value="popular">Popular</TabsTrigger>
                      <TabsTrigger value="america">Americas</TabsTrigger>
                      <TabsTrigger value="europe">Europe</TabsTrigger>
                      <TabsTrigger value="asia">Asia</TabsTrigger>
                      <TabsTrigger value="africa">Africa</TabsTrigger>
                      <TabsTrigger value="pacific">Pacific</TabsTrigger>
                    </TabsList>
                  </Tabs>
                )}

                <div className="border rounded-lg max-h-60 overflow-y-auto">
                  <div className="grid gap-1 p-2">
                    {getTimezoneOptions().map((tz) => (
                      <button
                        key={tz.value}
                        onClick={() => {
                          handleSettingChange('timezone', tz.value);
                          setTimezoneSearch('');
                        }}
                        className={`flex items-center justify-between rounded p-2 text-left transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800 ${
                          settings.timezone === tz.value
                            ? 'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                            : 'text-neutral-900 dark:text-neutral-100'
                        }`}
                      >
                        <div className="flex flex-col">
                          <span className="font-medium">{tz.label}</span>
                          <span className="text-xs text-muted-foreground">{tz.value}</span>
                        </div>
                        <span className="text-xs font-mono text-muted-foreground">{tz.offset}</span>
                      </button>
                    ))}
                    {getTimezoneOptions().length === 0 && timezoneSearch && (
                      <div className="py-4 text-center text-muted-foreground">
                        No timezones found matching &quot;{timezoneSearch}&quot;
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">
                  Current time: {getCurrentTime()}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="dateFormat">Date Format</Label>
                  <Select
                    value={settings.dateFormat}
                    onValueChange={(value) => handleSettingChange('dateFormat', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select date format" />
                    </SelectTrigger>
                    <SelectContent>
                      {DATE_FORMATS.map((format) => (
                        <SelectItem key={format.value} value={format.value}>
                          {format.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="timeFormat">Time Format</Label>
                  <Select
                    value={settings.timeFormat}
                    onValueChange={(value) => handleSettingChange('timeFormat', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select time format" />
                    </SelectTrigger>
                    <SelectContent>
                      {TIME_FORMATS.map((format) => (
                        <SelectItem key={format.value} value={format.value}>
                          {format.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      case 'appearance':
        return (
          <Card id="appearance" className="scroll-mt-24">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Appearance
              </CardTitle>
              <CardDescription>
                Customize the look and feel of your trading interface
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="theme">Theme</Label>
                <Select
                  value={settings.theme}
                  onValueChange={(value) => handleSettingChange('theme', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select theme" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">
                      <div className="flex items-center gap-2">
                        <Sun className="h-4 w-4" />
                        Light
                      </div>
                    </SelectItem>
                    <SelectItem value="dark">
                      <div className="flex items-center gap-2">
                        <Moon className="h-4 w-4" />
                        Dark
                      </div>
                    </SelectItem>
                    <SelectItem value="system">
                      <div className="flex items-center gap-2">
                        <Monitor className="h-4 w-4" />
                        System
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        );
      case 'notifications':
        return (
          <Card id="notifications" className="scroll-mt-24">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notifications
              </CardTitle>
              <CardDescription>
                Control how and when you receive notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive trade alerts and updates via email
                  </p>
                </div>
                <Switch
                  checked={settings.emailNotifications}
                  onCheckedChange={(checked) => handleSettingChange('emailNotifications', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Push Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Get instant notifications in your browser
                  </p>
                </div>
                <Switch
                  checked={settings.pushNotifications}
                  onCheckedChange={(checked) => handleSettingChange('pushNotifications', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Trade Reminders</Label>
                  <p className="text-sm text-muted-foreground">
                    Reminders for open positions and pending orders
                  </p>
                </div>
                <Switch
                  checked={settings.tradeReminders}
                  onCheckedChange={(checked) => handleSettingChange('tradeReminders', checked)}
                />
              </div>
            </CardContent>
          </Card>
        );
      case 'trading-preferences':
        return (
          <Card id="trading-preferences" className="scroll-mt-24">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                Trading Preferences
              </CardTitle>
              <CardDescription>
                Settings specific to your trading workflow
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Weekend Mode</Label>
                  <p className="text-sm text-muted-foreground">
                    Hide market data and disable trading on weekends
                  </p>
                </div>
                <Switch
                  checked={settings.weekendMode}
                  onCheckedChange={(checked) => handleSettingChange('weekendMode', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Auto Backup</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically backup your trading data daily
                  </p>
                </div>
                <Switch
                  checked={settings.autoBackup}
                  onCheckedChange={(checked) => handleSettingChange('autoBackup', checked)}
                />
              </div>
            </CardContent>
          </Card>
        );
      case 'account-information':
        return (
          <Card id="account-information" className="scroll-mt-24">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Account Information
              </CardTitle>
              <CardDescription>
                Your account details and subscription status
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <Label>Email</Label>
                  <p className="text-sm text-muted-foreground">{user?.emailAddresses[0]?.emailAddress}</p>
                </div>
                <div>
                  <Label>Account Created</Label>
                  <p className="text-sm text-muted-foreground">
                    {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}
                  </p>
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div>
                  <Label>Subscription Plan</Label>
                  <p className="text-sm text-muted-foreground">Free Plan</p>
                </div>
                <Button variant="outline" size="sm">
                  Upgrade Plan
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      default:
        return null;
    }
  };

  if (!isLoaded || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">Settings</h1>
          <p className="text-neutral-600 dark:text-neutral-400 mt-1">
            Manage your account preferences and trading settings
          </p>
        </div>
        <Button 
          onClick={saveSettings} 
          disabled={!hasChanges || isSaving}
          className="min-w-[120px]"
        >
          <Save className="h-4 w-4 mr-2" />
          {isSaving ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>

      {hasChanges && (
        <Card className="border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-900/20">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-orange-800 dark:text-orange-200">
                You have unsaved changes
              </p>
              <Button onClick={saveSettings} disabled={isSaving} size="sm">
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="lg:hidden">
        <Label className="sr-only" htmlFor="mobile-section-select">Navigate settings</Label>
        <Select value={activeTab} onValueChange={setActiveTab}>
          <SelectTrigger id="mobile-section-select" className="w-full">
            <SelectValue placeholder="Navigate settings" />
          </SelectTrigger>
          <SelectContent>
            {tabGroups.map(group => (
              <div key={group.label}>
                <div className="px-3 py-1 text-xs font-semibold uppercase text-neutral-500 dark:text-neutral-400">
                  {group.label}
                </div>
                {group.items.map(item => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </div>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <nav className="hidden lg:flex w-full max-w-full flex-col gap-6 lg:w-60">
          {tabGroups.map(group => (
            <div key={group.label} className="space-y-2">
              <p className="px-1 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                {group.label}
              </p>
              <div className="flex flex-col gap-1">
                {group.items.map(item => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setActiveTab(item.value)}
                    className={cn(
                      'w-full rounded-md px-3 py-2 text-left text-sm font-medium transition-colors',
                      activeTab === item.value
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-neutral-600 hover:bg-neutral-100 focus-visible:outline-none dark:text-neutral-300 dark:hover:bg-neutral-800'
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-6 lg:flex-1">
          {renderActiveTabContent()}
        </div>
      </div>
    </div>
  );
}
