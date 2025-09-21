import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/nextjs';
import { 
  UserTimePreferences, 
  DEFAULT_TIME_PREFERENCES,
  getBrowserTimezone 
} from '@/lib/utils/timezone';

interface UseUserTimePreferencesResult {
  preferences: UserTimePreferences;
  loading: boolean;
  error: string | null;
  updatePreferences: (newPreferences: Partial<UserTimePreferences>) => Promise<boolean>;
  refreshPreferences: () => Promise<void>;
}

export function useUserTimePreferences(): UseUserTimePreferencesResult {
  const { user, isLoaded: userLoaded } = useUser();
  const [preferences, setPreferences] = useState<UserTimePreferences>(DEFAULT_TIME_PREFERENCES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch user preferences from the API
  const fetchPreferences = useCallback(async () => {
    if (!userLoaded) return;
    
    try {
      setLoading(true);
      setError(null);

      if (!user) {
        // If user is not logged in, use browser timezone as fallback
        setPreferences({
          ...DEFAULT_TIME_PREFERENCES,
          timezone: getBrowserTimezone(),
        });
        return;
      }

      const response = await fetch('/api/user/settings');
      
      if (!response.ok) {
        throw new Error(`Failed to fetch user preferences: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch user preferences');
      }

      // Extract timezone preferences from user data
      const userPrefs: UserTimePreferences = {
        timezone: data.user?.timezone || getBrowserTimezone(),
        dateFormat: data.user?.dateFormat || DEFAULT_TIME_PREFERENCES.dateFormat,
        timeFormat: data.user?.timeFormat || DEFAULT_TIME_PREFERENCES.timeFormat,
      };

      setPreferences(userPrefs);
    } catch (err) {
      console.error('Error fetching user time preferences:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch preferences');
      
      // Fallback to browser timezone on error
      setPreferences({
        ...DEFAULT_TIME_PREFERENCES,
        timezone: getBrowserTimezone(),
      });
    } finally {
      setLoading(false);
    }
  }, [user, userLoaded]);

  // Update user preferences
  const updatePreferences = useCallback(async (newPreferences: Partial<UserTimePreferences>): Promise<boolean> => {
    if (!user) {
      console.warn('Cannot update preferences: user not logged in');
      return false;
    }

    try {
      setError(null);

      const response = await fetch('/api/user/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          timezone: newPreferences.timezone,
          dateFormat: newPreferences.dateFormat,
          timeFormat: newPreferences.timeFormat,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to update preferences: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to update preferences');
      }

      // Update local state with new preferences
      setPreferences(prev => ({
        ...prev,
        ...newPreferences,
      }));

      return true;
    } catch (err) {
      console.error('Error updating user time preferences:', err);
      setError(err instanceof Error ? err.message : 'Failed to update preferences');
      return false;
    }
  }, [user]);

  // Refresh preferences (useful for cache invalidation)
  const refreshPreferences = useCallback(async () => {
    await fetchPreferences();
  }, [fetchPreferences]);

  // Initial load
  useEffect(() => {
    fetchPreferences();
  }, [fetchPreferences]);

  return {
    preferences,
    loading,
    error,
    updatePreferences,
    refreshPreferences,
  };
}

// Hook variant that only returns preferences (simplified for components that just need to read)
export function useUserTimePreferencesOnly(): UserTimePreferences {
  const { preferences } = useUserTimePreferences();
  return preferences;
}

// Hook variant that includes formatted date functions bound to user preferences
export function useUserTimePreferencesWithFormatters() {
  const { preferences, ...rest } = useUserTimePreferences();

  const formatters = {
    formatTradeDate: (date: Date | string | number) => {
      const { formatTradeDate } = require('@/lib/utils/timezone');
      return formatTradeDate(date, preferences);
    },
    formatDetailDate: (date: Date | string | number) => {
      const { formatDetailDate } = require('@/lib/utils/timezone');
      return formatDetailDate(date, preferences);
    },
    formatDateOnly: (date: Date | string | number) => {
      const { formatDateOnly } = require('@/lib/utils/timezone');
      return formatDateOnly(date, preferences);
    },
    formatTimeOnly: (date: Date | string | number) => {
      const { formatTimeOnly } = require('@/lib/utils/timezone');
      return formatTimeOnly(date, preferences);
    },
    formatUserDate: (date: Date | string | number, includeTime = true, includeSeconds = false) => {
      const { formatUserDate } = require('@/lib/utils/timezone');
      return formatUserDate(date, preferences, includeTime, includeSeconds);
    },
    formatRelativeTime: (date: Date | string | number) => {
      const { formatRelativeTime } = require('@/lib/utils/timezone');
      return formatRelativeTime(date, preferences.timezone);
    },
  };

  return {
    preferences,
    formatters,
    ...rest,
  };
}