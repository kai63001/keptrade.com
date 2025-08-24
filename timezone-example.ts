// Example usage of Day.js timezone utilities

import { 
  formatDateWithTimezone, 
  formatTradeTime, 
  getTradingSession,
  detectTimezoneOffset,
  getRelativeTime
} from './libs/timezone';

// Example: Format a trade entry time
const tradeEntry = new Date('2024-01-15T14:30:00Z'); // UTC time

console.log('🌍 Timezone Examples:');
console.log('Auto-detected timezone:', detectTimezoneOffset());
console.log('');

console.log('📊 Trade Entry Time:');
console.log('Bangkok (+7):', formatTradeTime(tradeEntry, '+7'));
console.log('New York (-5):', formatTradeTime(tradeEntry, '-5'));
console.log('London (+0):', formatTradeTime(tradeEntry, '+0'));
console.log('');

console.log('📈 Trading Sessions:');
console.log('Bangkok session:', getTradingSession(tradeEntry, '+7'));
console.log('New York session:', getTradingSession(tradeEntry, '-5'));
console.log('London session:', getTradingSession(tradeEntry, '+0'));
console.log('');

console.log('⏰ Relative Time:');
console.log('From Bangkok:', getRelativeTime(tradeEntry, '+7'));
console.log('From New York:', getRelativeTime(tradeEntry, '-5'));

// Example: Portfolio timezone setting
console.log('');
console.log('🏦 Portfolio Settings:');
console.log('Asian trader portfolio: timezone = "+8"');
console.log('European trader portfolio: timezone = "+1"'); 
console.log('American trader portfolio: timezone = "-5"');