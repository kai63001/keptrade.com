import { db } from '../lib/db';
import { trades, portfolios } from '../lib/db/schema';
import { eq } from 'drizzle-orm';

async function testApiNetPnl() {
  console.log('🧪 Testing API Net P&L Calculations...\n');

  try {
    // Get a sample portfolio
    const portfolio = await db.query.portfolios.findFirst({
      where: eq(portfolios.name, 'Main'),
    });

    if (!portfolio) {
      console.log('❌ No Main portfolio found');
      return;
    }

    console.log(`📋 Testing with portfolio: ${portfolio.name} (ID: ${portfolio.id})`);

    // Test trade data with manual close and fees
    const testTradePayload = {
      portfolioId: portfolio.id,
      symbol: 'GBPUSD',
      type: 'BUY',
      quantity: '0.01',
      entryPrice: '1.2500',
      totalFees: '25.00', // $25 fee
      executionTime: new Date().toISOString(),
      manualCloses: [{
        price: '1.2600',
quantity: '0.01',
        fees: '0', // No additional fees for manual close
        executionTime: new Date().toISOString(),
        reason: 'Take profit'
      }]
    };

    console.log('\n📊 Test trade payload:');
    console.log(JSON.stringify(testTradePayload, null, 2));

    // Calculate expected values
    const entryPrice = parseFloat(testTradePayload.entryPrice);
    const exitPrice = parseFloat(testTradePayload.manualCloses[0].price);
    const quantity = parseFloat(testTradePayload.quantity);
    const fees = parseFloat(testTradePayload.totalFees);
    
    // For GBPUSD with 0.01 lots (1000 units), each pip is worth $0.10
    // Price difference: 1.2600 - 1.2500 = 0.0100 = 100 pips
    // Gross profit: 100 pips × $0.10 per pip = $10.00
    const grossProfit = 10.00;
    const expectedNetProfit = grossProfit - fees;
    
    console.log('\n💰 Expected calculations:');
    console.log(`Entry: $${entryPrice}, Exit: $${exitPrice}, Quantity: ${quantity}`);
    console.log(`Gross Profit: $${grossProfit.toFixed(2)}`);
    console.log(`Fees: $${fees.toFixed(2)}`);
    console.log(`Expected Net Profit: $${expectedNetProfit.toFixed(2)}`);

    // Simulate what the API would do using the computation function
    const { prepareTradeComputation } = await import('../lib/trades/calculations');
    
    const computation = prepareTradeComputation({
      symbol: testTradePayload.symbol,
      type: testTradePayload.type as 'BUY' | 'SELL',
      quantity: testTradePayload.quantity,
      entryPrice: testTradePayload.entryPrice,
      executionTime: testTradePayload.executionTime,
      manualCloses: testTradePayload.manualCloses,
      totalFees: testTradePayload.totalFees,
    });

    console.log('\n📈 Computation Results:');
    console.log(`Realized P&L from computation: $${computation.tradeValues.realizedPnl}`);
    console.log(`Status: ${computation.tradeValues.status}`);
    
    const computedRealizedPnl = parseFloat(computation.tradeValues.realizedPnl);
    
    console.log('\n✅ Verification:');
    console.log(`Computed P&L matches expected net profit: ${Math.abs(computedRealizedPnl - expectedNetProfit) < 0.01 ? '✅ YES' : '❌ NO'}`);
    console.log(`Computed P&L (${computedRealizedPnl.toFixed(2)}) ≈ Expected (${expectedNetProfit.toFixed(2)})`);
    
    if (Math.abs(computedRealizedPnl - expectedNetProfit) < 0.01) {
      console.log('\n🎉 SUCCESS: API computation now correctly calculates net P&L after fees!');
      console.log(`✅ Realized P&L: $${computedRealizedPnl.toFixed(2)} (includes fee deduction)`);
    } else {
      console.log('\n❌ FAILURE: API computation is incorrect');
      console.log(`Expected: ${expectedNetProfit.toFixed(2)}, Got: ${computedRealizedPnl.toFixed(2)}`);
    }

  } catch (error) {
    console.error('❌ Error during test:', error);
  }
}

testApiNetPnl();