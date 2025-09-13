'use client';

import { useState, useEffect } from 'react';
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
  Search
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  getTimezonesByRegion, 
  searchTimezones,
  getTimezoneByValue,
  type TimezoneData
} from '@/lib/data/timezones';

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
  });
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [timezoneSearch, setTimezoneSearch] = useState('');
  const [timezoneTab, setTimezoneTab] = useState('popular');

  // Load user settings
  useEffect(() => {
    if (isLoaded && user) {
      loadUserSettings();
    }
  }, [isLoaded, user]);

  const loadUserSettings = async () => {
    try {
      const response = await fetch('/api/user/settings');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setSettings(prev => ({ ...prev, ...data.settings }));
        }
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSettingChange = (key: keyof UserSettings, value: string | boolean) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const saveSettings = async () => {
    setIsSaving(true);
    try {
      const response = await fetch('/api/user/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        toast.success('Settings saved successfully!');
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

      <div className="space-y-6">
        {/* Time & Date Settings */}
        <Card>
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
            {/* Timezone */}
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
                      className={`flex items-center justify-between p-2 text-left hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded transition-colors ${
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
                    <div className="text-center py-4 text-muted-foreground">
                      No timezones found matching &quot;{timezoneSearch}&quot;
                    </div>
                  )}
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                Current time: {getCurrentTime()}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Date Format */}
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

              {/* Time Format */}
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

        {/* Theme Settings */}
        <Card>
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

        {/* Notifications */}
        <Card>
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

        {/* Trading Preferences */}
        <Card>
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

        {/* Account Information */}
        <Card>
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

      </div>
    </div>
  );
}