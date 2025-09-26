#!/usr/bin/env tsx

// Test PnL calculation for USDJPY
import { PnLCalculator } from '../lib/utils/pnl-calculator';

console.log('Testing USDJPY PnL Calculation');
console.log('================================');

// Your example:
// USDJPY SELL 147.714, stop loss hit at 147.726, lot size 0.5
// Expected result: -$4.06

try {
  const result = PnLCalculator.calculatePnL({
    symbol: 'USDJPY',
    tradeType: 'SELL',
    lotSize: 0.5,
    entryPrice: 147.714,
    exitPrice: 147.726, // Stop loss hit
    fees: 0
  });

  console.log('Trade Details:');
  console.log(`Symbol: USDJPY`);
  console.log(`Type: SELL`);
  console.log(`Lot Size: 0.5`);
  console.log(`Entry Price: 147.714`);
  console.log(`Exit Price: 147.726 (Stop Loss)`);
  console.log('');
  
  console.log('Calculation Results:');
  console.log(`Contract Value: ${result.contractValue} USD`);
  console.log(`Pip Value: $${result.pipValue.toFixed(2)}`);
  console.log(`Price Difference: ${147.726 - 147.714} = 0.012`);
  console.log(`Pips: ${result.pips.toFixed(1)}`);
  console.log(`Realized P&L: $${result.pnl.toFixed(2)}`);
  console.log('');
  
  console.log('Verification:');
  console.log('For USDJPY SELL trade:');
  console.log('- Contract value: 0.5 lots × 100,000 = 50,000 USD');
  console.log('- Price moved against us: 147.726 - 147.714 = 0.012 JPY');
  console.log('- In pips: 0.012 ÷ 0.01 = 1.2 pips');
  console.log('- Pip value: 50,000 × 0.01 = 500 JPY per pip');
  console.log('- Total loss: 1.2 pips × 500 JPY = 600 JPY');
  console.log('- In USD: 600 JPY ÷ 147.72 ≈ $4.06');
  
  if (Math.abs(result.pnl + 4.06) < 0.10) {
    console.log('✅ Calculation looks correct!');
  } else {
    console.log('❌ Calculation might be wrong');
    console.log(`Expected: -$4.06, Got: $${result.pnl.toFixed(2)}`);
  }
  
} catch (error) {
  console.error('Error:', error);
}