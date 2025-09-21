import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/nextjs';
import { 
  UserTimePreferences, 
  DEFAULT_TIME_PREFERENCES,
  getBrowserTimezone,
  formatTradeDate,
  formatDetailDate,
  formatDateOnly,
  formatTimeOnly,
  formatUserDate,
  formatRelativeTime
} from '@/lib/utils/timezone';
import {
  saveUserTimePreferencesToLocalStorage,
  loadUserTimePreferencesFromLocalStorage,
  clearUserTimePreferencesFromLocalStorage,
  areLocalStoragePreferencesFresh,
  updateUserTimePreferencesInLocalStorage
} from '@/lib/utils/localStorage';

interface UseUserTimePreferencesResult {
  preferences: UserTimePreferences;
  loading: boolean;
  error: string | null;
  updatePreferences: (newPreferences: Partial<UserTimePreferences>) => Promise<boolean>;
  refreshPreferences: () => Promise<void>;
}

export function useUserTimePreferences(): UseUserTimePreferencesResult {
  const { user, isLoaded: userLoaded } = useUser();
  const [preferences, setPreferences] = useState<UserTimePreferences>(() => {
    // Initialize with localStorage if available, otherwise use defaults
    const localPreferences = loadUserTimePreferencesFromLocalStorage();
    return localPreferences || DEFAULT_TIME_PREFERENCES;
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch user preferences from the API
  const fetchPreferences = useCallback(async (forceRefresh = false) => {
    if (!userLoaded) return;
    
    try {
      setLoading(true);
      setError(null);

      if (!user) {
        // If user is not logged in, use browser timezone as fallback
        const guestPreferences = {
          ...DEFAULT_TIME_PREFERENCES,
          timezone: getBrowserTimezone(),
        };
        setPreferences(guestPreferences);
        saveUserTimePreferencesToLocalStorage(guestPreferences);
        return;
      }

      // Check if we have fresh localStorage data and don't need to force refresh
      if (!forceRefresh && areLocalStoragePreferencesFresh()) {
        const localPreferences = loadUserTimePreferencesFromLocalStorage();
        if (localPreferences) {
          setPreferences(localPreferences);
          setLoading(false);
          return;
        }
      }

      const response = await fetch('/api/user/settings');
      
      if (!response.ok) {
        throw new Error(`Failed to fetch user preferences: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch user preferences');
      }

      // Extract timezone preferences from settings data
      const userPrefs: UserTimePreferences = {
        timezone: data.settings?.timezone || getBrowserTimezone(),
        dateFormat: data.settings?.dateFormat || DEFAULT_TIME_PREFERENCES.dateFormat,
        timeFormat: data.settings?.timeFormat || DEFAULT_TIME_PREFERENCES.timeFormat,
      };

      // Convert uppercase date format to lowercase if needed
      const formatMap: Record<string, string> = {
        'MM/DD/YYYY': 'MM/dd/yyyy',
        'DD/MM/YYYY': 'dd/MM/yyyy',
        'YYYY-MM-DD': 'yyyy-MM-dd',
        'DD MMM YYYY': 'dd MMM yyyy',
        'MMM DD, YYYY': 'MMM dd, yyyy',
        'Month DD, YYYY': 'MMMM dd, yyyy',
      };
      
      if (formatMap[userPrefs.dateFormat]) {
        userPrefs.dateFormat = formatMap[userPrefs.dateFormat];
      }

      setPreferences(userPrefs);
      // Save to localStorage for future use
      saveUserTimePreferencesToLocalStorage(userPrefs);
    } catch (err) {
      console.error('Error fetching user time preferences:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch preferences');
      
      // Try to use localStorage as fallback
      const localPreferences = loadUserTimePreferencesFromLocalStorage();
      if (localPreferences) {
        setPreferences(localPreferences);
      } else {
        // Final fallback to browser timezone
        const fallbackPreferences = {
          ...DEFAULT_TIME_PREFERENCES,
          timezone: getBrowserTimezone(),
        };
        setPreferences(fallbackPreferences);
        saveUserTimePreferencesToLocalStorage(fallbackPreferences);
      }
    } finally {
      setLoading(false);
    }
  }, [user, userLoaded]);

  // Update user preferences
  const updatePreferences = useCallback(async (newPreferences: Partial<UserTimePreferences>): Promise<boolean> => {
    try {
      setError(null);

      // Update local state and localStorage immediately for better UX
      const updatedPreferences = {
        ...preferences,
        ...newPreferences,
      };
      setPreferences(updatedPreferences);
      saveUserTimePreferencesToLocalStorage(updatedPreferences);

      // If user is logged in, sync with the database
      if (user) {
        const response = await fetch('/api/user/settings', {
          method: 'PUT',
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
      } else {
        // For guest users, just save to localStorage
        console.log('Guest user preferences updated in localStorage');
      }

      return true;
    } catch (err) {
      console.error('Error updating user time preferences:', err);
      setError(err instanceof Error ? err.message : 'Failed to update preferences');
      
      // Revert local state on API error
      setPreferences(preferences);
      saveUserTimePreferencesToLocalStorage(preferences);
      
      return false;
    }
  }, [user, preferences]);

  // Refresh preferences (useful for cache invalidation)
  const refreshPreferences = useCallback(async () => {
    await fetchPreferences(true); // Force refresh from API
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
      return formatTradeDate(date, preferences);
    },
    formatDetailDate: (date: Date | string | number) => {
      return formatDetailDate(date, preferences);
    },
    formatDateOnly: (date: Date | string | number) => {
      return formatDateOnly(date, preferences);
    },
    formatTimeOnly: (date: Date | string | number) => {
      return formatTimeOnly(date, preferences);
    },
    formatUserDate: (date: Date | string | number, includeTime = true, includeSeconds = false) => {
      return formatUserDate(date, preferences, includeTime, includeSeconds);
    },
    formatRelativeTime: (date: Date | string | number) => {
      return formatRelativeTime(date, preferences.timezone);
    },
  };

  return {
    preferences,
    formatters,
    ...rest,
  };
}