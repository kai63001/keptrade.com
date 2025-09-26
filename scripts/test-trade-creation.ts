#!/usr/bin/env tsx

// Test creating a USDJPY trade with stop loss
import { PnLCalculator } from '../lib/utils/pnl-calculator';

console.log('Testing USDJPY Trade Creation PnL');
console.log('=================================');

// Your example:
// USDJPY SELL 147.714, stop loss hit at 147.726, lot size 0.5
// Expected result: -$4.06

// Test the direct calculation first
console.log('1. Direct PnL Calculation:');
try {
  const directResult = PnLCalculator.calculatePnL({
    symbol: 'USDJPY',
    tradeType: 'SELL',
    lotSize: 0.5,
    entryPrice: 147.714,
    exitPrice: 147.726, // Stop loss hit
    fees: 0
  });

  console.log(`   Realized P&L: $${directResult.pnl.toFixed(2)}`);
  console.log(`   Pips: ${directResult.pips.toFixed(1)}`);
  console.log(`   Pip Value: $${directResult.pipValue.toFixed(2)}`);
  console.log(`   Contract Value: ${directResult.contractValue} USD`);
  console.log('');
  
} catch (error) {
  console.error('Direct calculation error:', error);
}

// Test with different scenarios
console.log('2. Additional Test Cases:');

// Test 1: USDJPY BUY (profit scenario)
try {
  const buyResult = PnLCalculator.calculatePnL({
    symbol: 'USDJPY',
    tradeType: 'BUY',
    lotSize: 0.5,
    entryPrice: 147.714,
    exitPrice: 147.764, // 5 pips profit
    fees: 0
  });

  console.log(`   USDJPY BUY (5 pips profit): $${buyResult.pnl.toFixed(2)}`);
  
} catch (error) {
  console.error('BUY test error:', error);
}

// Test 2: Different lot size
try {
  const largerLotResult = PnLCalculator.calculatePnL({
    symbol: 'USDJPY',
    tradeType: 'SELL',
    lotSize: 1.0, // 1 full lot
    entryPrice: 147.714,
    exitPrice: 147.726,
    fees: 0
  });

  console.log(`   USDJPY SELL 1.0 lot: $${largerLotResult.pnl.toFixed(2)}`);
  
} catch (error) {
  console.error('Large lot test error:', error);
}

// Test 3: EURUSD for comparison
try {
  const eurResult = PnLCalculator.calculatePnL({
    symbol: 'EURUSD',
    tradeType: 'SELL',
    lotSize: 0.5,
    entryPrice: 1.0850,
    exitPrice: 1.0862, // 1.2 pips loss
    fees: 0
  });

  console.log(`   EURUSD SELL (1.2 pips loss): $${eurResult.pnl.toFixed(2)}`);
  
} catch (error) {
  console.error('EURUSD test error:', error);
}

console.log('\n✅ All calculations completed!');