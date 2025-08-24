import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import relativeTime from 'dayjs/plugin/relativeTime';

// Extend dayjs with plugins
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(relativeTime);

// Common timezone offsets for trading
export const COMMON_TIMEZONES = {
  '+0': 'UTC (London)',
  '+1': 'CET (Paris, Berlin)',
  '+2': 'EET (Cairo)',
  '+3': 'MSK (Moscow)',
  '+4': 'GST (Dubai)',
  '+5': 'PKT (Karachi)',
  '+5.5': 'IST (Mumbai)',
  '+6': 'BST (Dhaka)',
  '+7': 'ICT (Bangkok, Jakarta)',
  '+8': 'CST (Singapore, HK)',
  '+9': 'JST (Tokyo)',
  '+10': 'AEST (Sydney)',
  '+11': 'VUT (Vanuatu)',
  '+12': 'NZST (Auckland)',
  '-12': 'AoE (Baker Island)',
  '-11': 'SST (Samoa)',
  '-10': 'HST (Hawaii)',
  '-9': 'AKST (Alaska)',
  '-8': 'PST (Los Angeles)',
  '-7': 'MST (Denver)',
  '-6': 'CST (Chicago)',
  '-5': 'EST (New York)',
  '-4': 'AST (Santiago)',
  '-3': 'ART (Buenos Aires)',
  '-2': 'GST (South Georgia)',
  '-1': 'CVT (Cape Verde)',
} as const;

export type UTCOffset = keyof typeof COMMON_TIMEZONES;

/**
 * Convert UTC offset string to hours
 * @param offset - UTC offset like '+7', '-5', '+5.5'
 * @returns number of hours offset from UTC
 */
export function offsetToHours(offset: string): number {
  return parseFloat(offset);
}

/**
 * Convert hours to UTC offset string
 * @param hours - number of hours offset from UTC
 * @returns UTC offset string like '+7', '-5'
 */
export function hoursToOffset(hours: number): string {
  const sign = hours >= 0 ? '+' : '';
  return `${sign}${hours}`;
}

/**
 * Apply timezone offset to a date using dayjs
 * @param date - Date to convert
 * @param offset - UTC offset like '+7', '-5'
 * @returns dayjs object adjusted for timezone
 */
export function applyTimezoneOffset(date: Date | string, offset: string) {
  const hours = offsetToHours(offset);
  return dayjs(date).utc().add(hours, 'hour');
}

/**
 * Format date with timezone offset using dayjs
 * @param date - Date to format
 * @param offset - UTC offset like '+7', '-5'
 * @param format - dayjs format string
 * @returns Formatted date string
 */
export function formatDateWithTimezone(
  date: Date | string,
  offset: string,
  format: string = 'MMM D, YYYY h:mm A'
): string {
  const adjustedDate = applyTimezoneOffset(date, offset);
  const timezoneName = COMMON_TIMEZONES[offset as UTCOffset] || `UTC${offset}`;
  return `${adjustedDate.format(format)} (${timezoneName})`;
}

/**
 * Get current time in specified timezone offset
 * @param offset - UTC offset like '+7', '-5'
 * @returns dayjs object in specified timezone
 */
export function nowInTimezone(offset: string) {
  return applyTimezoneOffset(new Date(), offset);
}

/**
 * Check if a time is within market hours for a timezone
 * @param date - Date to check
 * @param offset - UTC offset
 * @param marketStart - Market start hour (24h format)
 * @param marketEnd - Market end hour (24h format)
 * @returns boolean
 */
export function isMarketHours(
  date: Date | string,
  offset: string,
  marketStart: number = 9,
  marketEnd: number = 17
): boolean {
  const localDate = applyTimezoneOffset(date, offset);
  const hour = localDate.hour();
  return hour >= marketStart && hour < marketEnd;
}

/**
 * Get relative time string using dayjs
 * @param date - Date to compare
 * @param offset - UTC offset for display
 * @param relativeTo - Date to compare against (default: now)
 * @returns Relative time string like '2h ago', 'in 30m'
 */
export function getRelativeTime(
  date: Date | string,
  offset: string,
  relativeTo?: Date
): string {
  const localDate = applyTimezoneOffset(date, offset);
  const compareDate = relativeTo ? applyTimezoneOffset(relativeTo, offset) : nowInTimezone(offset);
  
  return localDate.from(compareDate);
}

/**
 * Auto-detect user's timezone offset
 * @returns UTC offset string
 */
export function detectTimezoneOffset(): string {
  const offset = -(new Date().getTimezoneOffset() / 60);
  return hoursToOffset(offset);
}

/**
 * Convert trade time to different timezone for analysis
 * @param tradeTime - Original trade time
 * @param fromOffset - Original timezone offset
 * @param toOffset - Target timezone offset
 * @returns dayjs object in target timezone
 */
export function convertTradeTime(
  tradeTime: Date | string,
  fromOffset: string,
  toOffset: string
) {
  // Parse in source timezone, convert to UTC, then to target timezone
  const sourceDate = dayjs(tradeTime).utc().add(offsetToHours(fromOffset), 'hour');
  return sourceDate.add(offsetToHours(toOffset) - offsetToHours(fromOffset), 'hour');
}

/**
 * Format trade time for display
 * @param date - Date to format
 * @param offset - UTC offset
 * @returns Formatted string for trade display
 */
export function formatTradeTime(date: Date | string, offset: string): string {
  return applyTimezoneOffset(date, offset).format('MMM D, h:mm A');
}

/**
 * Get trading session for a given time and offset
 * @param date - Date to check
 * @param offset - UTC offset
 * @returns Trading session name
 */
export function getTradingSession(date: Date | string, offset: string): string {
  const localDate = applyTimezoneOffset(date, offset);
  const hour = localDate.hour();
  
  if (hour >= 21 || hour < 6) return 'Asian Session';
  if (hour >= 6 && hour < 14) return 'European Session';
  if (hour >= 14 && hour < 21) return 'American Session';
  
  return 'Off Hours';
}