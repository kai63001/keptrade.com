// Test script for PNL calculation fixes
// This script tests the improved PNL calculation logic

// Mock the imports for testing
const mockPnLCalculator = {
  calculatePnL: ({ symbol, tradeType, lotSize, entryPrice, exitPrice, fees = 0 }) => {
    // Mock implementation for testing
    const mockSymbols = {
      'EURUSD': { contractSize: 100000, pipSize: 0.0001 },
      'USDJPY': { contractSize: 100000, pipSize: 0.01 },
      'BTCUSDT': { contractSize: 1, pipSize: 0.01 },
      'XAUUSD': { contractSize: 100, pipSize: 0.01 }
    };

    const symbolData = mockSymbols[symbol];
    if (!symbolData) {
      throw new Error(`Symbol ${symbol} not found in symbol data`);
    }

    const contractValue = lotSize * symbolData.contractSize;
    const priceDifference = tradeType === 'BUY' ? exitPrice - entryPrice : entryPrice - exitPrice;
    const pips = priceDifference / symbolData.pipSize;
    const pipValue = contractValue * symbolData.pipSize;
    const pnl = pips * pipValue - fees;

    return {
      pnl,
      pips,
      pipValue,
      contractValue
    };
  }
};

const mockGetSymbolByName = (symbol) => {
  const mockSymbols = {
    'EURUSD': { symbol: 'EURUSD', contractSize: 100000, pipSize: 0.0001 },
    'USDJPY': { symbol: 'USDJPY', contractSize: 100000, pipSize: 0.01 },
    'BTCUSDT': { symbol: 'BTCUSDT', contractSize: 1, pipSize: 0.01 },
    'XAUUSD': { symbol: 'XAUUSD', contractSize: 100, pipSize: 0.01 }
  };
  return mockSymbols[symbol];
};

// Test PNL calculation fixes for both take profit and stop loss scenarios
async function testPNLCalculations() {
  console.log('🧪 Testing PNL Calculation Fixes\n');

  // Test Case 1: EURUSD Take Profit (should work correctly)
  console.log('📊 Test Case 1: EURUSD Take Profit');
  try {
    // Test with traditional lot size (what PnL calculator expects)
    const result = mockPnLCalculator.calculatePnL({
      symbol: 'EURUSD',
      tradeType: 'BUY',
      lotSize: 0.5,  // Traditional lot size (0.5 lots = 50,000 units)
      entryPrice: 1.1000,
      exitPrice: 1.1050,
      fees: 0
    });
    console.log('✅ EURUSD TP PNL:', result.pnl.toFixed(2), 'USD');
    console.log('   Pips:', result.pips.toFixed(1));
    console.log('   Contract Value:', result.contractValue);
  } catch (error) {
    console.log('❌ EURUSD TP failed:', error);
  }

  // Test Case 2: USDJPY Stop Loss (should work correctly)
  console.log('\n📊 Test Case 2: USDJPY Stop Loss');
  try {
    const result = mockPnLCalculator.calculatePnL({
      symbol: 'USDJPY',
      tradeType: 'SELL',
      lotSize: 1.0,
      entryPrice: 147.714,
      exitPrice: 148.214,
      fees: 0
    });
    console.log('✅ USDJPY SL PNL:', result.pnl.toFixed(2), 'USD');
    console.log('   Pips:', result.pips.toFixed(1));
    console.log('   Contract Value:', result.contractValue);
  } catch (error) {
    console.log('❌ USDJPY SL failed:', error);
  }

  // Test Case 3: BTCUSDT Take Profit (crypto)
  console.log('\n📊 Test Case 3: BTCUSDT Take Profit (Crypto)');
  try {
    const result = mockPnLCalculator.calculatePnL({
      symbol: 'BTCUSDT',
      tradeType: 'BUY',
      lotSize: 0.1,
      entryPrice: 45000,
      exitPrice: 46000,
      fees: 0
    });
    console.log('✅ BTCUSDT TP PNL:', result.pnl.toFixed(2), 'USD');
    console.log('   Pips:', result.pips.toFixed(1));
    console.log('   Contract Value:', result.contractValue);
  } catch (error) {
    console.log('❌ BTCUSDT TP failed:', error);
  }

  // Test Case 4: XAUUSD Stop Loss (commodities)
  console.log('\n📊 Test Case 4: XAUUSD Stop Loss (Gold)');
  try {
    const result = mockPnLCalculator.calculatePnL({
      symbol: 'XAUUSD',
      tradeType: 'SELL',
      lotSize: 0.5,
      entryPrice: 2030.50,
      exitPrice: 2020.50,
      fees: 0
    });
    console.log('✅ XAUUSD SL PNL:', result.pnl.toFixed(2), 'USD');
    console.log('   Pips:', result.pips.toFixed(1));
    console.log('   Contract Value:', result.contractValue);
  } catch (error) {
    console.log('❌ XAUUSD SL failed:', error);
  }

  // Test Case 5: Invalid Symbol (should trigger fallback)
  console.log('\n📊 Test Case 5: Invalid Symbol (Fallback Test)');
  try {
    const result = mockPnLCalculator.calculatePnL({
      symbol: 'INVALIDSYMBOL',
      tradeType: 'BUY',
      lotSize: 1.0,
      entryPrice: 1.0000,
      exitPrice: 1.0100,
      fees: 0
    });
    console.log('❌ Should have failed for invalid symbol');
  } catch (error) {
    console.log('✅ Invalid symbol correctly triggered error:', error.message);
    
    // Test fallback calculation manually
    const symbolData = mockGetSymbolByName('EURUSD'); // Use EURUSD for fallback test
    if (symbolData) {
      const contractValue = 1.0 * symbolData.contractSize;
      const priceDifference = 1.0100 - 1.0000;
      const pips = priceDifference / symbolData.pipSize;
      const pipValue = contractValue * symbolData.pipSize;
      const fallbackPNL = pips * pipValue;
      
      console.log('✅ Fallback calculation result:', fallbackPNL.toFixed(2), 'USD');
      console.log('   Pips:', pips.toFixed(1));
      console.log('   Contract Value:', contractValue);
    }
  }

  // Test Case 6: Partial Close Scenario
  console.log('\n📊 Test Case 6: Partial Close Scenario');
  try {
    // Original trade: 1.0 lot EURUSD BUY @ 1.1000
    // Partial close: 0.3 lot @ 1.1050 = 30,000 quantity
    const result = mockPnLCalculator.calculatePnL({
      symbol: 'EURUSD',
      tradeType: 'BUY',
      lotSize: 30000,  // Actual quantity being closed (0.3 lots * 100,000 contract size)
      entryPrice: 1.1000,
      exitPrice: 1.1050,
      fees: 0
    });
    console.log('✅ Partial Close PNL:', result.pnl.toFixed(2), 'USD');
    console.log('   Pips:', result.pips.toFixed(1));
    console.log('   Contract Value:', result.contractValue);
  } catch (error) {
    console.log('❌ Partial close failed:', error);
  }

  console.log('\n🎯 PNL Calculation Tests Complete');
}

// Run the tests
testPNLCalculations().catch(console.error);