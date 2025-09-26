import { useState, useCallback } from 'react';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { useUserTimePreferencesOnly } from './useUserTimePreferences';

// Ensure dayjs plugins are loaded
dayjs.extend(utc);
dayjs.extend(timezone);

export interface UseDateTimeInputResult {
  // The actual UTC date that should be saved to the database
  utcDate: Date;
  // The display date in user's timezone for form inputs
  displayDate: Date;
  // Helper to set date from user's timezone (e.g., from datetime-local input)
  setFromUserTimezone: (date: Date | string) => void;
  // Helper to set date directly in UTC (e.g., from API response)
  setFromUtc: (date: Date | string) => void;
  // Formatted string for datetime-local input
  dateTimeLocalValue: string;
  // Formatted string for date input
  dateValue: string;
  // Formatted string for time input
  timeValue: string;
  // Set datetime-local input value (handles timezone conversion)
  setDateTimeLocal: (value: string) => void;
  // Set date and time separately
  setDate: (date: Date) => void;
  setTime: (hours: number, minutes: number) => void;
}

export function useDateTimeInput(initialDate?: Date | string): UseDateTimeInputResult {
  const userPrefs = useUserTimePreferencesOnly();
  
  // Initialize with current time if no initial date provided
  const initDate = initialDate ? new Date(initialDate) : new Date();
  
  // Store the actual UTC date (what gets saved to database)
  const [utcDate, setUtcDate] = useState<Date>(initDate);
  
  // Convert UTC date to user's timezone for display
  const displayDate = dayjs(utcDate).tz(userPrefs.timezone).toDate();
  
  // Set date from user's timezone (e.g., from form inputs)
  const setFromUserTimezone = useCallback((date: Date | string) => {
    const inputDate = typeof date === 'string' ? new Date(date) : date;
    // Convert from user's timezone to UTC for storage
    const utc = dayjs.tz(inputDate, userPrefs.timezone).utc().toDate();
    setUtcDate(utc);
  }, [userPrefs.timezone]);
  
  // Set date directly in UTC (e.g., from API responses)
  const setFromUtc = useCallback((date: Date | string) => {
    const inputDate = typeof date === 'string' ? new Date(date) : date;
    setUtcDate(inputDate);
  }, []);
  
  // Format for datetime-local input (browser expects local time format)
  const dateTimeLocalValue = dayjs(utcDate).tz(userPrefs.timezone).format('YYYY-MM-DDTHH:mm');
  
  // Format for date input
  const dateValue = dayjs(utcDate).tz(userPrefs.timezone).format('YYYY-MM-DD');
  
  // Format for time input
  const timeValue = dayjs(utcDate).tz(userPrefs.timezone).format('HH:mm');
  
  // Handle datetime-local input changes
  const setDateTimeLocal = useCallback((value: string) => {
    if (value) {
      // Parse the datetime-local value as if it's in user's timezone
      const localDateTime = new Date(value);
      setFromUserTimezone(localDateTime);
    }
  }, [setFromUserTimezone]);
  
  // Set date part only (preserve time)
  const setDate = useCallback((date: Date) => {
    const currentDisplay = dayjs(utcDate).tz(userPrefs.timezone).toDate();
    const newDateTime = new Date(date);
    newDateTime.setHours(currentDisplay.getHours());
    newDateTime.setMinutes(currentDisplay.getMinutes());
    newDateTime.setSeconds(currentDisplay.getSeconds());
    setFromUserTimezone(newDateTime);
  }, [utcDate, userPrefs.timezone, setFromUserTimezone]);
  
  // Set time part only (preserve date)
  const setTime = useCallback((hours: number, minutes: number) => {
    const currentDisplay = dayjs(utcDate).tz(userPrefs.timezone).toDate();
    const newDateTime = new Date(currentDisplay);
    newDateTime.setHours(hours);
    newDateTime.setMinutes(minutes);
    setFromUserTimezone(newDateTime);
  }, [utcDate, userPrefs.timezone, setFromUserTimezone]);
  
  return {
    utcDate,
    displayDate,
    setFromUserTimezone,
    setFromUtc,
    dateTimeLocalValue,
    dateValue,
    timeValue,
    setDateTimeLocal,
    setDate,
    setTime,
  };
}

// Simpler hook for cases where you just need to convert a single date
export function useConvertDateTime() {
  const userPrefs = useUserTimePreferencesOnly();
  
  const toUserTimezone = useCallback((utcDate: Date | string) => {
    const date = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
    return dayjs(date).tz(userPrefs.timezone).toDate();
  }, [userPrefs.timezone]);
  
  const toUtc = useCallback((userDate: Date | string) => {
    const date = typeof userDate === 'string' ? new Date(userDate) : userDate;
    return dayjs.tz(date, userPrefs.timezone).utc().toDate();
  }, [userPrefs.timezone]);
  
  const formatForDateTimeLocal = useCallback((utcDate: Date | string) => {
    const date = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
    return dayjs(date).tz(userPrefs.timezone).format('YYYY-MM-DDTHH:mm');
  }, [userPrefs.timezone]);
  
  return {
    toUserTimezone,
    toUtc,
    formatForDateTimeLocal,
    userTimezone: userPrefs.timezone
  };
}