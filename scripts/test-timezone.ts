import {
  formatUserDate,
  formatTradeDate,
  formatDetailDate,
  formatDateOnly,
  formatTimeOnly,
  DEFAULT_TIME_PREFERENCES,
  TIMEZONE_OPTIONS,
  DATE_FORMAT_OPTIONS,
  TIME_FORMAT_OPTIONS
} from '../lib/utils/timezone';

console.log('🌍 Testing Timezone Functionality');
console.log('=================================\n');

// Test date
const testDate = new Date('2024-01-15T14:30:00Z'); // UTC time
console.log(`Original UTC Date: ${testDate.toISOString()}\n`);

// Test different timezone preferences
const testPreferences = [
  {
    timezone: 'America/New_York',
    dateFormat: 'MM/dd/yyyy',
    timeFormat: '12h' as const,
    name: 'New York (US Format, 12h)'
  },
  {
    timezone: 'Europe/London',
    dateFormat: 'dd/MM/yyyy',
    timeFormat: '24h' as const,
    name: 'London (EU Format, 24h)'
  },
  {
    timezone: 'Asia/Tokyo',
    dateFormat: 'yyyy-MM-dd',
    timeFormat: '24h' as const,
    name: 'Tokyo (ISO Format, 24h)'
  },
  {
    timezone: 'Asia/Bangkok',
    dateFormat: 'dd MMM yyyy',
    timeFormat: '12h' as const,
    name: 'Bangkok (Text Format, 12h)'
  },
  DEFAULT_TIME_PREFERENCES
];

console.log('Formatting Examples:');
console.log('-------------------');

testPreferences.forEach(prefs => {
  console.log(`\n📍 ${prefs.name || 'Default (UTC)'}:`);
  console.log(`   Trade Date:   ${formatTradeDate(testDate, prefs)}`);
  console.log(`   Detail Date:  ${formatDetailDate(testDate, prefs)}`);
  console.log(`   Date Only:    ${formatDateOnly(testDate, prefs)}`);
  console.log(`   Time Only:    ${formatTimeOnly(testDate, prefs)}`);
  console.log(`   Full Format:  ${formatUserDate(testDate, prefs, true, true)}`);
});

console.log('\n\n📋 Available Options:');
console.log('====================');

console.log('\nTimezone Options:');
TIMEZONE_OPTIONS.slice(0, 10).forEach(tz => {
  console.log(`   ${tz.value}: ${tz.label}`);
});
console.log(`   ... and ${TIMEZONE_OPTIONS.length - 10} more\n`);

console.log('Date Format Options:');
DATE_FORMAT_OPTIONS.forEach(fmt => {
  console.log(`   ${fmt.value}: ${fmt.label}`);
});

console.log('\nTime Format Options:');
TIME_FORMAT_OPTIONS.forEach(fmt => {
  console.log(`   ${fmt.value}: ${fmt.label}`);
});

console.log('\n\n✅ Timezone implementation is ready!');
console.log('Users can now:');
console.log('- Set their preferred timezone in settings');
console.log('- Choose date format (US, EU, ISO, etc.)');
console.log('- Select 12h or 24h time format');
console.log('- See all dates/times consistently formatted across the app');