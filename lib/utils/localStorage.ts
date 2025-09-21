import { UserTimePreferences, DEFAULT_TIME_PREFERENCES } from './timezone';

// Keys for localStorage
const USER_TIME_PREFERENCES_KEY = 'userTimePreferences';
const USER_PREFERENCES_VERSION = '1.0'; // For future migrations if needed

interface StoredUserPreferences {
  version: string;
  preferences: UserTimePreferences;
  lastUpdated: number;
}

/**
 * Check if localStorage is available (handles SSR)
 */
function isLocalStorageAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  
  try {
    const test = '__localStorage_test__';
    window.localStorage.setItem(test, 'test');
    window.localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}

/**
 * Save user time preferences to localStorage
 */
export function saveUserTimePreferencesToLocalStorage(preferences: UserTimePreferences): void {
  if (!isLocalStorageAvailable()) {
    console.warn('localStorage is not available, cannot save user preferences');
    return;
  }

  try {
    const storedData: StoredUserPreferences = {
      version: USER_PREFERENCES_VERSION,
      preferences,
      lastUpdated: Date.now(),
    };

    window.localStorage.setItem(USER_TIME_PREFERENCES_KEY, JSON.stringify(storedData));
  } catch (error) {
    console.error('Failed to save user preferences to localStorage:', error);
  }
}

/**
 * Load user time preferences from localStorage
 */
export function loadUserTimePreferencesFromLocalStorage(): UserTimePreferences | null {
  if (!isLocalStorageAvailable()) {
    return null;
  }

  try {
    const stored = window.localStorage.getItem(USER_TIME_PREFERENCES_KEY);
    if (!stored) {
      return null;
    }

    const parsedData: StoredUserPreferences = JSON.parse(stored);
    
    // Check version compatibility (for future migrations)
    if (parsedData.version !== USER_PREFERENCES_VERSION) {
      console.warn('User preferences version mismatch, clearing localStorage');
      clearUserTimePreferencesFromLocalStorage();
      return null;
    }

    // Validate the preferences structure
    const { preferences } = parsedData;
    if (!preferences || typeof preferences !== 'object') {
      console.warn('Invalid preferences structure in localStorage');
      clearUserTimePreferencesFromLocalStorage();
      return null;
    }

    // Ensure all required fields exist with fallbacks
    return {
      timezone: preferences.timezone || DEFAULT_TIME_PREFERENCES.timezone,
      dateFormat: preferences.dateFormat || DEFAULT_TIME_PREFERENCES.dateFormat,
      timeFormat: preferences.timeFormat || DEFAULT_TIME_PREFERENCES.timeFormat,
    };
  } catch (error) {
    console.error('Failed to load user preferences from localStorage:', error);
    clearUserTimePreferencesFromLocalStorage();
    return null;
  }
}

/**
 * Clear user time preferences from localStorage
 */
export function clearUserTimePreferencesFromLocalStorage(): void {
  if (!isLocalStorageAvailable()) {
    return;
  }

  try {
    window.localStorage.removeItem(USER_TIME_PREFERENCES_KEY);
  } catch (error) {
    console.error('Failed to clear user preferences from localStorage:', error);
  }
}

/**
 * Check if localStorage preferences are fresh (within last 24 hours)
 */
export function areLocalStoragePreferencesFresh(): boolean {
  if (!isLocalStorageAvailable()) {
    return false;
  }

  try {
    const stored = window.localStorage.getItem(USER_TIME_PREFERENCES_KEY);
    if (!stored) {
      return false;
    }

    const parsedData: StoredUserPreferences = JSON.parse(stored);
    const twentyFourHours = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
    
    return (Date.now() - parsedData.lastUpdated) < twentyFourHours;
  } catch {
    return false;
  }
}

/**
 * Update specific preference fields in localStorage
 */
export function updateUserTimePreferencesInLocalStorage(updates: Partial<UserTimePreferences>): void {
  const currentPreferences = loadUserTimePreferencesFromLocalStorage();
  const updatedPreferences = {
    ...(currentPreferences || DEFAULT_TIME_PREFERENCES),
    ...updates,
  };
  
  saveUserTimePreferencesToLocalStorage(updatedPreferences);
}

/**
 * Get user preferences with localStorage as primary source and API as fallback
 */
export function getUserTimePreferencesWithFallback(): UserTimePreferences {
  // Try localStorage first
  const localPreferences = loadUserTimePreferencesFromLocalStorage();
  if (localPreferences) {
    return localPreferences;
  }

  // Fallback to defaults
  return DEFAULT_TIME_PREFERENCES;
}