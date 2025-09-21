import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import relativeTime from 'dayjs/plugin/relativeTime';
import customParseFormat from 'dayjs/plugin/customParseFormat';

// Initialize dayjs plugins
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(relativeTime);
dayjs.extend(customParseFormat);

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
 * Convert user-friendly date format to dayjs format pattern
 */
export function convertDateFormatToPattern(userFormat: string): string {
  // Map user-friendly format names to dayjs patterns
  const formatMap: Record<string, string> = {
    'MM/DD/YYYY': 'MM/DD/YYYY',
    'DD/MM/YYYY': 'DD/MM/YYYY', 
    'YYYY-MM-DD': 'YYYY-MM-DD',
    'DD MMM YYYY': 'DD MMM YYYY',
    'MMM DD, YYYY': 'MMM DD, YYYY',
    'Month DD, YYYY': 'MMMM DD, YYYY',
    // Also handle lowercase patterns
    'MM/dd/yyyy': 'MM/DD/YYYY',
    'dd/MM/yyyy': 'DD/MM/YYYY',
    'yyyy-MM-dd': 'YYYY-MM-DD',
    'dd MMM yyyy': 'DD MMM YYYY',
    'MMM dd, yyyy': 'MMM DD, YYYY',
    'MMMM dd, yyyy': 'MMMM DD, YYYY',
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
  const timePattern = timeFormat === '12h' ? 'h:mm A' : 'HH:mm';
  const dayjsPattern = convertDateFormatToPattern(dateFormat);
  return `${dayjsPattern} ${timePattern}`;
}

/**
 * Converts a date format pattern to include time with seconds based on user preferences
 */
export function getDateTimeFormatWithSeconds(dateFormat: string, timeFormat: '12h' | '24h'): string {
  const timePattern = timeFormat === '12h' ? 'h:mm:ss A' : 'HH:mm:ss';
  const dayjsPattern = convertDateFormatToPattern(dateFormat);
  return `${dayjsPattern} ${timePattern}`;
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
    const dayjsDate = dayjs(date);
    
    if (!dayjsDate.isValid()) {
      return 'Invalid Date';
    }

    let formatPattern: string;
    if (includeTime) {
      formatPattern = includeSeconds 
        ? getDateTimeFormatWithSeconds(userPreferences.dateFormat, userPreferences.timeFormat)
        : getDateTimeFormat(userPreferences.dateFormat, userPreferences.timeFormat);
    } else {
      formatPattern = convertDateFormatToPattern(userPreferences.dateFormat);
    }

    return dayjsDate.tz(userPreferences.timezone).format(formatPattern);
  } catch (error) {
    console.error('Error formatting user date:', error);
    return 'Invalid Date';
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
    const dayjsDate = dayjs(date);
    
    if (!dayjsDate.isValid()) {
      return 'Invalid Date';
    }

    const formatPattern = getDateTimeFormat(userPreferences.dateFormat, userPreferences.timeFormat);
    return dayjsDate.tz(userPreferences.timezone).format(formatPattern);
  } catch (error) {
    console.error('Error formatting trade date:', error);
    return 'Invalid Date';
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
 * Formats a date to show only the date part (no time)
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
    const dayjsDate = dayjs(date);
    
    if (!dayjsDate.isValid()) {
      return 'Invalid time';
    }

    const timePattern = userPreferences.timeFormat === '12h' ? 'h:mm A' : 'HH:mm';
    return dayjsDate.tz(userPreferences.timezone).format(timePattern);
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
    const dayjsDate = dayjs(date);
    
    if (!dayjsDate.isValid()) {
      throw new Error('Invalid date');
    }

    return dayjs.tz(date, userTimezone).utc().toDate();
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
    const dayjsDate = dayjs(utcDate);
    
    if (!dayjsDate.isValid()) {
      throw new Error('Invalid date');
    }

    return dayjsDate.utc().tz(userTimezone).toDate();
  } catch (error) {
    console.error('Error converting from UTC:', error);
    return new Date();
  }
}

/**
 * Gets the current time in user's timezone
 */
export function getCurrentTimeInUserTimezone(userTimezone: string): Date {
  return dayjs().tz(userTimezone).toDate();
}

/**
 * Validates if a timezone string is valid
 */
export function isValidTimezone(timezone: string): boolean {
  try {
    // Try to format a date with the timezone
    dayjs().tz(timezone).format('YYYY-MM-DD');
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
    const dayjsDate = dayjs(date);
    
    if (!dayjsDate.isValid()) {
      return 'Invalid date';
    }

    const now = dayjs().tz(userTimezone);
    const targetDate = dayjsDate.tz(userTimezone);
    
    return targetDate.from(now);
  } catch (error) {
    console.error('Error formatting relative time:', error);
    return 'Unknown';
  }
}