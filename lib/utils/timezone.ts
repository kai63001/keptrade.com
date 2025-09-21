import { formatInTimeZone, toZonedTime, fromZonedTime } from 'date-fns-tz';
import { isValid } from 'date-fns';

export interface UserTimePreferences {
  timezone: string;
  dateFormat: string;
  timeFormat: '12h' | '24h';
}

// Default preferences if user preferences are not available
export const DEFAULT_TIME_PREFERENCES: UserTimePreferences = {
  timezone: 'UTC',
  dateFormat: 'MM/dd/yyyy',
  timeFormat: '12h',
};

// Common timezone options for select dropdowns
export const TIMEZONE_OPTIONS = [
  { value: 'UTC', label: 'UTC (GMT+0)' },
  { value: 'America/New_York', label: 'New York (EST/EDT)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles (PST/PDT)' },
  { value: 'America/Chicago', label: 'Chicago (CST/CDT)' },
  { value: 'America/Denver', label: 'Denver (MST/MDT)' },
  { value: 'Europe/London', label: 'London (GMT/BST)' },
  { value: 'Europe/Berlin', label: 'Berlin (CET/CEST)' },
  { value: 'Europe/Paris', label: 'Paris (CET/CEST)' },
  { value: 'Europe/Rome', label: 'Rome (CET/CEST)' },
  { value: 'Europe/Zurich', label: 'Zurich (CET/CEST)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Asia/Hong_Kong', label: 'Hong Kong (HKT)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
  { value: 'Asia/Shanghai', label: 'Shanghai (CST)' },
  { value: 'Asia/Bangkok', label: 'Bangkok (ICT)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEDT/AEST)' },
  { value: 'Australia/Melbourne', label: 'Melbourne (AEDT/AEST)' },
  { value: 'Pacific/Auckland', label: 'Auckland (NZDT/NZST)' },
];

// Common date format options
export const DATE_FORMAT_OPTIONS = [
  { value: 'MM/dd/yyyy', label: 'MM/DD/YYYY (US)' },
  { value: 'dd/MM/yyyy', label: 'DD/MM/YYYY (EU)' },
  { value: 'yyyy-MM-dd', label: 'YYYY-MM-DD (ISO)' },
  { value: 'MMM dd, yyyy', label: 'MMM DD, YYYY' },
  { value: 'dd MMM yyyy', label: 'DD MMM YYYY' },
  { value: 'MMMM dd, yyyy', label: 'Month DD, YYYY' },
];

/**
 * Convert user-friendly date format to date-fns format pattern
 */
export function convertDateFormatToPattern(userFormat: string): string {
  // Map user-friendly format names to date-fns patterns
  const formatMap: Record<string, string> = {
    'MM/DD/YYYY': 'MM/dd/yyyy',
    'DD/MM/YYYY': 'dd/MM/yyyy', 
    'YYYY-MM-DD': 'yyyy-MM-dd',
    'DD MMM YYYY': 'dd MMM yyyy',
    'MMM DD, YYYY': 'MMM dd, yyyy',
    'Month DD, YYYY': 'MMMM dd, yyyy',
    // Also handle the correct patterns if they're already in the right format
    'MM/dd/yyyy': 'MM/dd/yyyy',
    'dd/MM/yyyy': 'dd/MM/yyyy',
    'yyyy-MM-dd': 'yyyy-MM-dd',
    'dd MMM yyyy': 'dd MMM yyyy',
    'MMM dd, yyyy': 'MMM dd, yyyy',
    'MMMM dd, yyyy': 'MMMM dd, yyyy',
  };
  
  return formatMap[userFormat] || userFormat;
}

// Time format options
export const TIME_FORMAT_OPTIONS = [
  { value: '12h', label: '12-hour (AM/PM)' },
  { value: '24h', label: '24-hour' },
];

/**
 * Converts a date format pattern to include time based on user preferences
 */
export function getDateTimeFormat(dateFormat: string, timeFormat: '12h' | '24h'): string {
  const timePattern = timeFormat === '12h' ? 'h:mm a' : 'HH:mm';
  const dateFnsPattern = convertDateFormatToPattern(dateFormat);
  return `${dateFnsPattern} ${timePattern}`;
}

/**
 * Converts a date format pattern to include time with seconds based on user preferences
 */
export function getDateTimeFormatWithSeconds(dateFormat: string, timeFormat: '12h' | '24h'): string {
  const timePattern = timeFormat === '12h' ? 'h:mm:ss a' : 'HH:mm:ss';
  const dateFnsPattern = convertDateFormatToPattern(dateFormat);
  return `${dateFnsPattern} ${timePattern}`;
}

/**
 * Formats a date according to user timezone and format preferences
 */
export function formatUserDate(
  date: Date | string | number,
  userPreferences: UserTimePreferences,
  includeTime: boolean = true,
  includeSeconds: boolean = false
): string {
  try {
    // Convert to Date object if needed
    const dateObj = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
    
    // Validate date
    if (!isValid(dateObj)) {
      return 'Invalid date';
    }

    // Determine format pattern
    let formatPattern: string;
    if (includeTime) {
      formatPattern = includeSeconds 
        ? getDateTimeFormatWithSeconds(userPreferences.dateFormat, userPreferences.timeFormat)
        : getDateTimeFormat(userPreferences.dateFormat, userPreferences.timeFormat);
    } else {
      formatPattern = convertDateFormatToPattern(userPreferences.dateFormat);
    }

    // Format in user's timezone
    return formatInTimeZone(dateObj, userPreferences.timezone, formatPattern);
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Invalid date';
  }
}

/**
 * Formats a date for display in trades list (compact format)
 */
export function formatTradeDate(
  date: Date | string | number,
  userPreferences: UserTimePreferences
): string {
  try {
    const dateObj = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
    
    if (!isValid(dateObj)) {
      return 'Invalid date';
    }

    // Use user's preferred date and time format
    const timePattern = userPreferences.timeFormat === '12h' ? 'h:mm a' : 'HH:mm';
    const dateFnsPattern = convertDateFormatToPattern(userPreferences.dateFormat);
    const formatPattern = `${dateFnsPattern} ${timePattern}`;
    
    return formatInTimeZone(dateObj, userPreferences.timezone, formatPattern);
  } catch (error) {
    console.error('Error formatting trade date:', error);
    return 'Invalid date';
  }
}

/**
 * Formats a date for detailed view (full format)
 */
export function formatDetailDate(
  date: Date | string | number,
  userPreferences: UserTimePreferences
): string {
  return formatUserDate(date, userPreferences, true, true);
}

/**
 * Formats only the date part (no time)
 */
export function formatDateOnly(
  date: Date | string | number,
  userPreferences: UserTimePreferences
): string {
  return formatUserDate(date, userPreferences, false);
}

/**
 * Formats only the time part
 */
export function formatTimeOnly(
  date: Date | string | number,
  userPreferences: UserTimePreferences
): string {
  try {
    const dateObj = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
    
    if (!isValid(dateObj)) {
      return 'Invalid time';
    }

    const timePattern = userPreferences.timeFormat === '12h' ? 'h:mm a' : 'HH:mm';
    return formatInTimeZone(dateObj, userPreferences.timezone, timePattern);
  } catch (error) {
    console.error('Error formatting time:', error);
    return 'Invalid time';
  }
}

/**
 * Converts user timezone date to UTC for storage
 */
export function convertToUTC(
  date: Date | string,
  userTimezone: string
): Date {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    if (!isValid(dateObj)) {
      throw new Error('Invalid date');
    }

    // If the date is already in UTC or doesn't need conversion
    return fromZonedTime(dateObj, userTimezone);
  } catch (error) {
    console.error('Error converting to UTC:', error);
    return new Date();
  }
}

/**
 * Converts UTC date to user timezone
 */
export function convertFromUTC(
  utcDate: Date | string,
  userTimezone: string
): Date {
  try {
    const dateObj = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
    
    if (!isValid(dateObj)) {
      throw new Error('Invalid date');
    }

    return toZonedTime(dateObj, userTimezone);
  } catch (error) {
    console.error('Error converting from UTC:', error);
    return new Date();
  }
}

/**
 * Gets the current time in user's timezone
 */
export function getCurrentTimeInUserTimezone(userTimezone: string): Date {
  return convertFromUTC(new Date(), userTimezone);
}

/**
 * Validates if a timezone string is valid
 */
export function isValidTimezone(timezone: string): boolean {
  try {
    // Try to format a date with the timezone
    formatInTimeZone(new Date(), timezone, 'yyyy-MM-dd');
    return true;
  } catch {
    return false;
  }
}

/**
 * Gets user's browser timezone as fallback
 */
export function getBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
}

/**
 * Formats relative time (e.g., "2 hours ago") in user timezone
 */
export function formatRelativeTime(
  date: Date | string | number,
  userTimezone: string = 'UTC'
): string {
  try {
    const dateObj = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
    
    if (!isValid(dateObj)) {
      return 'Invalid date';
    }

    const now = getCurrentTimeInUserTimezone(userTimezone);
    const diffMs = now.getTime() - dateObj.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 1) {
      return 'Just now';
    } else if (diffMinutes < 60) {
      return `${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
    } else if (diffDays < 30) {
      return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
    } else {
      // For older dates, show formatted date
      return formatDateOnly(dateObj, {
        timezone: userTimezone,
        dateFormat: 'MMM dd, yyyy',
        timeFormat: '12h',
      });
    }
  } catch (error) {
    console.error('Error formatting relative time:', error);
    return 'Unknown';
  }
}