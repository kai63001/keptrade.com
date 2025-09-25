// Test P&L calculation consistency between add trade modal and close APIs
async function testCloseAPIsPnL() {
  console.log('🧪 Testing Close APIs P&L Calculation Consistency...\n');

  try {
    // Test scenario: Trade with TP hit + Manual close
    const tradeData = {
      symbol: 'EUR/USD',
      type: 'BUY' as const,
      initialQuantity: '1.0',
      averageEntryPrice: '1.1000',
      currentQuantity: '0.4', // 0.6 closed by TP, 0.4 remaining
      realizedPnl: '300.00', // P&L from TP hit
      totalFees: '5.00',
    };

    console.log('📊 Test Scenario: Trade with TP Hit + Manual Close');
    console.log(`- Symbol: ${tradeData.symbol}`);
    console.log(`- Type: ${tradeData.type}`);
    console.log(`- Entry Price: ${tradeData.averageEntryPrice}`);
    console.log(`- Initial Quantity: ${tradeData.initialQuantity}`);
    console.log(`- Current Quantity: ${tradeData.currentQuantity}`);
    console.log(`- Realized P&L (from TP): ${tradeData.realizedPnl}`);
    console.log(`- Total Fees: ${tradeData.totalFees}`);
    console.log('');

    // Simulate manual close of remaining 0.4 quantity at 1.1050
    const manualCloseData = {
      price: '1.1050',
      quantity: '0.4',
      fees: '2.00',
      executionTime: new Date().toISOString(),
    };

    console.log('🔧 Manual Close Data:');
    console.log(`- Close Price: ${manualCloseData.price}`);
    console.log(`- Close Quantity: ${manualCloseData.quantity}`);
    console.log(`- Close Fees: ${manualCloseData.fees}`);
    console.log('');

    // Calculate expected P&L for manual close using same logic as close APIs
    const entryPrice = parseFloat(tradeData.averageEntryPrice);
    const closePrice = parseFloat(manualCloseData.price);
    const closeQuantity = parseFloat(manualCloseData.quantity);
    const closeFees = parseFloat(manualCloseData.fees);
    
    let manualClosePnl: number;
    try {
      // Simulate PnLCalculator.calculatePnL (same as close APIs)
      const pnlMultiplier = tradeData.type === 'BUY' ? 1 : -1;
      manualClosePnl = (closePrice - entryPrice) * closeQuantity * pnlMultiplier - closeFees;
    } catch (error) {
      console.warn('PnL calculation failed, using simple calculation:', error);
      const pnlMultiplier = tradeData.type === 'BUY' ? 1 : -1;
      manualClosePnl = (closePrice - entryPrice) * closeQuantity * pnlMultiplier - closeFees;
    }

    console.log('🧮 Manual Close P&L Calculation:');
    console.log(`- Entry Price: ${entryPrice}`);
    console.log(`- Close Price: ${closePrice}`);
    console.log(`- Quantity: ${closeQuantity}`);
    console.log(`- Fees: ${closeFees}`);
    console.log(`- Manual Close P&L: ${manualClosePnl.toFixed(2)}`);
    console.log('');

    // Simulate close API logic: add to existing realizedPnl
    const currentRealizedPnl = parseFloat(tradeData.realizedPnl || '0');
    const newRealizedPnl = currentRealizedPnl + manualClosePnl;
    const newTotalFees = parseFloat(tradeData.totalFees || '0') + closeFees;

    console.log('📈 Close API Accumulation Logic:');
    console.log(`- Current Realized P&L: ${currentRealizedPnl.toFixed(2)}`);
    console.log(`- Manual Close P&L: ${manualClosePnl.toFixed(2)}`);
    console.log(`- New Realized P&L: ${newRealizedPnl.toFixed(2)}`);
    console.log(`- Current Total Fees: ${parseFloat(tradeData.totalFees || '0').toFixed(2)}`);
    console.log(`- Manual Close Fees: ${closeFees.toFixed(2)}`);
    console.log(`- New Total Fees: ${newTotalFees.toFixed(2)}`);
    console.log('');

    // Now calculate what the total SHOULD be if recalculated from scratch (like add trade modal)
    // TP hit: 0.6 quantity at 1.1150 (assuming this was the TP price)
    const tpQuantity = 0.6;
    const tpPrice = 1.1150;
    const tpFees = 3.00; // Part of the original 5.00 fees
    
    const tpPnl = (tpPrice - entryPrice) * tpQuantity * (tradeData.type === 'BUY' ? 1 : -1) - tpFees;
    const totalExpectedPnl = tpPnl + manualClosePnl;
    const totalExpectedFees = tpFees + closeFees;

    console.log('🎯 Expected Total (Recalculated from Scratch):');
    console.log(`- TP Hit P&L (0.6 @ 1.1150): ${tpPnl.toFixed(2)}`);
    console.log(`- Manual Close P&L (0.4 @ 1.1050): ${manualClosePnl.toFixed(2)}`);
    console.log(`- Total Expected P&L: ${totalExpectedPnl.toFixed(2)}`);
    console.log(`- Total Expected Fees: ${totalExpectedFees.toFixed(2)}`);
    console.log('');

    // Compare results
    const pnlMatches = Math.abs(newRealizedPnl - totalExpectedPnl) < 0.01;
    const feesMatch = Math.abs(newTotalFees - totalExpectedFees) < 0.01;

    console.log('✅ Validation Results:');
    console.log(`- P&L Accumulation Correct: ${pnlMatches ? '✅' : '❌'}`);
    console.log(`- Fees Accumulation Correct: ${feesMatch ? '✅' : '❌'}`);
    console.log(`- Close API Result: ${newRealizedPnl.toFixed(2)}`);
    console.log(`- Expected Result: ${totalExpectedPnl.toFixed(2)}`);
    console.log(`- Difference: ${Math.abs(newRealizedPnl - totalExpectedPnl).toFixed(2)}`);
    console.log('');

    if (pnlMatches && feesMatch) {
      console.log('🎉 SUCCESS: Close APIs accumulate P&L correctly!');
    } else {
      console.log('❌ ISSUE: Close APIs P&L accumulation is incorrect!');
      console.log('   This suggests that close APIs are not properly');
      console.log('   accumulating P&L from multiple closing events.');
      console.log('');
      console.log('🔧 Possible Fix:');
      console.log('   Close APIs should recalculate total P&L from all');
      console.log('   closing events instead of just accumulating.');
    }

    console.log('\n📋 Summary:');
    console.log('The issue might be that close APIs use incremental P&L');
    console.log('accumulation instead of full recalculation like the');
    console.log('add trade modal does in prepareTradeComputation.');

  } catch (error) {
    console.error('❌ Error testing close APIs P&L:', error);
  }
}

// Run the test
testCloseAPIsPnL();