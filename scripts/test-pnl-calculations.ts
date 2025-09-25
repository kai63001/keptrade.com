import { prepareTradeComputation } from '../lib/trades/calculations';

// Test case: Trade with 100 P&L and 10 fees
// Expected: realizedPnl should be 100 (gross), not 90 (net)
console.log('Testing P&L calculations...\n');

const testTrade = {
  symbol: 'AAPL',
  type: 'BUY' as const,
  quantity: '100',
  entryPrice: '150',
  executionTime: new Date().toISOString(),
  totalFees: '10',
  manualCloses: [
    {
      price: '160',
      quantity: '100',
      executionTime: new Date().toISOString(),
    }
  ]
};

try {
  const result = prepareTradeComputation(testTrade);
  
  console.log('Trade Input:');
  console.log('- Symbol:', testTrade.symbol);
  console.log('- Type:', testTrade.type);
  console.log('- Quantity:', testTrade.quantity);
  console.log('- Entry Price:', testTrade.entryPrice);
  console.log('- Total Fees:', testTrade.totalFees);
  console.log('- Exit Price:', testTrade.manualCloses[0].price);
  console.log('');
  
  console.log('Calculation Results:');
  console.log('- Realized P&L:', result.realizedPnlNumber);
  console.log('- Trade Values Realized P&L:', result.tradeValues.realizedPnl);
  console.log('- Status:', result.tradeValues.status);
  console.log('');
  
  const expectedGrossPnl = (160 - 150) * 100; // 1000
  console.log('Expected gross P&L:', expectedGrossPnl);
  console.log('Actual P&L matches expected:', result.realizedPnlNumber === expectedGrossPnl);
  console.log('');
  
  if (result.realizedPnlNumber === expectedGrossPnl) {
    console.log('✅ SUCCESS: realizedPnl shows gross amount (1000), not net after fees');
  } else {
    console.log('❌ FAILURE: realizedPnl should show gross amount, not net after fees');
  }
  
  // Test that fees are still tracked
  const totalFeesFromResult = result.manualCloses.reduce((sum: number, close: { fees: string }) => sum + parseFloat(close.fees), 0);
  console.log('Total fees tracked:', totalFeesFromResult);
  console.log('Net P&L (for display):', result.realizedPnlNumber - totalFeesFromResult);
  
} catch (error) {
  console.error('❌ Error during calculation:', error);
}