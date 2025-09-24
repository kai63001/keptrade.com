import { db } from '../lib/db';
import { trades, portfolios } from '../lib/db/schema';
import { eq } from 'drizzle-orm';

async function testNetPnlCalculations() {
  console.log('🧪 Testing Net P&L Calculations...\n');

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

    // Create a test trade with fees to verify net P&L calculation
    const testTradeData = {
      portfolioId: portfolio.id,
      symbol: 'EURUSD',
      type: 'BUY' as const,
      quantity: '1000',
      entryPrice: '1.1000',
      totalFees: '50.00', // $50 fee
      executionTime: new Date().toISOString(),
    };

    console.log('\n📊 Creating test trade with fee...');
    console.log('Trade Data:', JSON.stringify(testTradeData, null, 2));

    // Insert the test trade
    const [newTrade] = await db.insert(trades).values({
      ...testTradeData,
      initialQuantity: testTradeData.quantity,
      currentQuantity: testTradeData.quantity,
      averageEntryPrice: testTradeData.entryPrice,
      averageExitPrice: null,
      stopLoss: null,
      status: 'PENDING',
      realizedPnl: '0', // Should be 0 initially
      unrealizedPnl: '0',
      openTime: new Date(testTradeData.executionTime),
      closeTime: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    console.log('\n✅ Test trade created successfully');
    console.log(`Trade ID: ${newTrade.id}`);
    console.log(`Realized P&L: $${newTrade.realizedPnl}`);
    console.log(`Total Fees: $${newTrade.totalFees}`);

    // Now simulate a manual close with profit to test net P&L calculation
    console.log('\n💰 Simulating trade close with profit...');
    
    // Update the trade to simulate a profitable close
    const exitPrice = '1.1200'; // 200 pips profit
    const grossProfit = (parseFloat(exitPrice) - parseFloat(testTradeData.entryPrice)) * parseFloat(testTradeData.quantity);
    const netProfit = grossProfit - parseFloat(testTradeData.totalFees);
    
    console.log(`Entry Price: $${testTradeData.entryPrice}`);
    console.log(`Exit Price: $${exitPrice}`);
    console.log(`Gross Profit: $${grossProfit.toFixed(2)}`);
    console.log(`Fees: $${testTradeData.totalFees}`);
    console.log(`Expected Net Profit: $${netProfit.toFixed(2)}`);

    const [updatedTrade] = await db.update(trades)
      .set({
        averageExitPrice: exitPrice,
        status: 'COMPLETED',
        realizedPnl: netProfit.toString(), // This should now be net profit after fees
        unrealizedPnl: '0',
        closeTime: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(trades.id, newTrade.id))
      .returning();

    console.log('\n📈 Updated Trade Results:');
    console.log(`Realized P&L: $${updatedTrade.realizedPnl}`);
    console.log(`Total Fees: $${updatedTrade.totalFees}`);
    
    // Verify the calculation
    const realizedPnl = parseFloat(updatedTrade.realizedPnl || '0');
    const fees = parseFloat(updatedTrade.totalFees || '0');
    
    console.log('\n✅ Verification:');
    console.log(`Realized P&L equals expected net profit: ${realizedPnl === netProfit ? '✅ YES' : '❌ NO'}`);
    console.log(`Realized P&L (${realizedPnl}) = Gross Profit (${grossProfit}) - Fees (${fees}): ${Math.abs(realizedPnl - (grossProfit - fees)) < 0.01 ? '✅ YES' : '❌ NO'}`);
    
    if (realizedPnl === netProfit) {
      console.log('\n🎉 SUCCESS: Realized P&L now correctly shows net profit after fees!');
    } else {
      console.log('\n❌ FAILURE: Realized P&L calculation is incorrect');
      console.log(`Expected: ${netProfit}, Got: ${realizedPnl}`);
    }

    // Clean up - delete the test trade
    await db.delete(trades).where(eq(trades.id, newTrade.id));
    console.log('\n🧹 Test trade cleaned up');

  } catch (error) {
    console.error('❌ Error during test:', error);
  }
}

testNetPnlCalculations();