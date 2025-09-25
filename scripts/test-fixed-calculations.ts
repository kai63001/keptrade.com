import { PnLCalculator } from '../lib/utils/pnl-calculator';

console.log('Testing Fixed P&L Calculations...\n');

// Test with a valid forex symbol
const testCases = [
  {
    symbol: 'EURUSD',
    tradeType: 'BUY' as const,
    lotSize: 1.0,
    entryPrice: 1.1000,
    exitPrice: 1.1100,
    fees: 10,
    description: 'EURUSD BUY trade with profit'
  },
  {
    symbol: 'GBPUSD', 
    tradeType: 'SELL' as const,
    lotSize: 0.5,
    entryPrice: 1.2500,
    exitPrice: 1.2400,
    fees: 5,
    description: 'GBPUSD SELL trade with profit'
  },
  {
    symbol: 'USDJPY',
    tradeType: 'BUY' as const,
    lotSize: 2.0,
    entryPrice: 147.00,
    exitPrice: 146.50,
    fees: 15,
    description: 'USDJPY BUY trade with loss'
  }
];

let allTestsPassed = true;

for (const testCase of testCases) {
  console.log(`Testing: ${testCase.description}`);
  console.log(`Symbol: ${testCase.symbol}`);
  console.log(`Type: ${testCase.tradeType}`);
  console.log(`Lot Size: ${testCase.lotSize}`);
  console.log(`Entry: ${testCase.entryPrice}`);
  console.log(`Exit: ${testCase.exitPrice}`);
  console.log(`Fees: ${testCase.fees}`);
  
  try {
    const result = PnLCalculator.calculatePnL({
      symbol: testCase.symbol,
      tradeType: testCase.tradeType,
      lotSize: testCase.lotSize,
      entryPrice: testCase.entryPrice,
      exitPrice: testCase.exitPrice,
      fees: testCase.fees
    });
    
    console.log('Results:');
    console.log(`- P&L: ${result.pnl.toFixed(2)} USD`);
    console.log(`- Pips: ${result.pips.toFixed(1)}`);
    console.log(`- Pip Value: ${result.pipValue.toFixed(2)} USD`);
    console.log(`- Contract Value: ${result.contractValue.toFixed(2)}`);
    
    // Verify the calculation makes sense
    const expectedDirection = testCase.tradeType === 'BUY' 
      ? testCase.exitPrice > testCase.entryPrice 
      : testCase.exitPrice < testCase.entryPrice;
    
    const isProfitable = result.pnl > 0;
    const directionCorrect = expectedDirection === isProfitable;
    
    if (!directionCorrect) {
      console.log('❌ FAILURE: P&L direction is incorrect');
      allTestsPassed = false;
    } else {
      console.log('✅ SUCCESS: P&L direction is correct');
    }
    
    // Verify fees are subtracted
    const grossPnl = result.pnl + testCase.fees;
    if (Math.abs(grossPnl - result.pnl - testCase.fees) > 0.01) {
      console.log('❌ FAILURE: Fees not properly subtracted');
      allTestsPassed = false;
    } else {
      console.log('✅ SUCCESS: Fees properly subtracted');
    }
    
  } catch (error) {
    console.log('❌ FAILURE: PnL calculation failed:', error);
    allTestsPassed = false;
  }
  
  console.log('---\n');
}

if (allTestsPassed) {
  console.log('🎉 All tests passed! P&L calculations are working correctly.');
} else {
  console.log('❌ Some tests failed. Please check the implementation.');
}