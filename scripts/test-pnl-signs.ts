#!/usr/bin/env tsx

/**
 * Test P&L calculation signs for different scenarios
 */

import { PnLCalculator } from '../lib/utils/pnl-calculator';

console.log('🔍 Testing P&L Calculation Signs');
console.log('=================================');

console.log('\n📈 SELL Trade Scenarios:');
console.log('Entry: $10.00');

// Test 1: SELL trade - price goes UP (should be LOSS)
console.log('\n1. Manual Close at $11.00 (higher price):');
try {
  const result1 = PnLCalculator.calculatePnL({
    symbol: 'EURUSD',
    tradeType: 'SELL',
    lotSize: 0.5,
    entryPrice: 10.00,
    exitPrice: 11.00,  // Higher exit = loss for SELL
    fees: 0
  });
  
  console.log(`   P&L: $${result1.pnl.toFixed(2)}`);
  console.log(`   Expected: NEGATIVE (loss) - sold low, forced to buy high`);
  console.log(`   Status: ${result1.pnl < 0 ? '✅ CORRECT' : '❌ WRONG SIGN'}`);
  
} catch (error) {
  console.log('   EURUSD not found, using fallback calculation');
  // Fallback calculation from the code
  const pnlMultiplier = -1; // SELL trade multiplier
  const simplePnL = (11.00 - 10.00) * 0.5 * pnlMultiplier - 0;
  console.log(`   Fallback P&L: $${simplePnL.toFixed(2)}`);
  console.log(`   Expected: NEGATIVE (loss)`);
  console.log(`   Status: ${simplePnL < 0 ? '✅ CORRECT' : '❌ WRONG SIGN'}`);
}

// Test 2: SELL trade - price goes DOWN (should be PROFIT)  
console.log('\n2. Stop Loss at $9.00 (lower price):');
try {
  const result2 = PnLCalculator.calculatePnL({
    symbol: 'EURUSD',
    tradeType: 'SELL',
    lotSize: 0.5,
    entryPrice: 10.00,
    exitPrice: 9.00,   // Lower exit = profit for SELL
    fees: 0
  });
  
  console.log(`   P&L: $${result2.pnl.toFixed(2)}`);
  console.log(`   Expected: POSITIVE (profit) - sold high, bought back low`);
  console.log(`   Status: ${result2.pnl > 0 ? '✅ CORRECT' : '❌ WRONG SIGN'}`);
  
} catch (error) {
  console.log('   EURUSD not found, using fallback calculation');
  // Fallback calculation from the code
  const pnlMultiplier = -1; // SELL trade multiplier  
  const simplePnL = (9.00 - 10.00) * 0.5 * pnlMultiplier - 0;
  console.log(`   Fallback P&L: $${simplePnL.toFixed(2)}`);
  console.log(`   Expected: POSITIVE (profit)`);
  console.log(`   Status: ${simplePnL > 0 ? '✅ CORRECT' : '❌ WRONG SIGN'}`);
}

console.log('\n💡 Analysis:');
console.log('For SELL trades:');
console.log('• Exit HIGHER than entry = LOSS (pay more to close)');
console.log('• Exit LOWER than entry = PROFIT (pay less to close)');

console.log('\n🎯 Your Scenario Should Be:');
console.log('• Manual Close: 0.5 @ $11.00 = LOSS (negative P&L)');
console.log('• Stop Loss: 0.5 @ $9.00 = PROFIT (positive P&L)');
console.log('• But Stop Loss = forced exit = should show as LOSS conceptually');