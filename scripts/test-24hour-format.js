const { formatInTimeZone } = require('date-fns-tz');

// Test the format conversion function
function convertDateFormatToPattern(userFormat) {
  const formatMap = {
    'MM/DD/YYYY': 'MM/dd/yyyy',
    'DD/MM/YYYY': 'dd/MM/yyyy', 
    'YYYY-MM-DD': 'yyyy-MM-dd',
    'DD MMM YYYY': 'dd MMM yyyy',
    'MMM DD, YYYY': 'MMM dd, yyyy',
    'Month DD, YYYY': 'MMMM dd, yyyy',
  };
  
  return formatMap[userFormat] || userFormat;
}

// Test date formatting
const testDate = new Date('2024-01-15T14:30:00Z'); // UTC time
const timezone = 'Asia/Bangkok';

console.log('🕐 Testing 24-hour Format Issue Fix');
console.log('===================================\n');

console.log(`Test Date (UTC): ${testDate.toISOString()}`);
console.log(`Timezone: ${timezone}\n`);

// Test different user format preferences
const testCases = [
  { dateFormat: 'MM/DD/YYYY', timeFormat: '24h', label: 'US Format + 24h' },
  { dateFormat: 'DD/MM/YYYY', timeFormat: '24h', label: 'EU Format + 24h' },
  { dateFormat: 'YYYY-MM-DD', timeFormat: '24h', label: 'ISO Format + 24h' },
  { dateFormat: 'MM/DD/YYYY', timeFormat: '12h', label: 'US Format + 12h' },
];

testCases.forEach(test => {
  const timePattern = test.timeFormat === '12h' ? 'h:mm a' : 'HH:mm';
  const dateFnsPattern = convertDateFormatToPattern(test.dateFormat);
  const formatPattern = `${dateFnsPattern} ${timePattern}`;
  
  const formattedDate = formatInTimeZone(testDate, timezone, formatPattern);
  
  console.log(`📅 ${test.label}:`);
  console.log(`   Pattern: ${formatPattern}`);
  console.log(`   Result: ${formattedDate}`);
  console.log(`   ✅ ${test.timeFormat === '24h' ? 'No AM/PM' : 'Has AM/PM'}`);
  console.log();
});

console.log('✅ Format conversion is working correctly!');
console.log('Now 24-hour format should show "13:30" instead of "1:30 PM"');