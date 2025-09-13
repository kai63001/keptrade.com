# PnL Calculation Fix Summary

## Problem
The realized PnL calculation for USDJPY forex trades was incorrect, returning -$0.01 instead of the expected -$4.06 for:
- Symbol: USDJPY SELL
- Lot Size: 0.5
- Entry Price: 147.714
- Exit Price: 147.726 (Stop Loss)

## Root Cause
The original calculation didn't account for:
1. **Contract Size**: Forex standard lot = 100,000 units of base currency
2. **Lot Size Multiplier**: 0.5 lot = 50,000 units (0.5 × 100,000)
3. **JPY Pair Pip Value**: For USDJPY, pip value must be converted from JPY to USD
4. **Proper Pip Size**: USDJPY pip size = 0.01 (not 0.0001 like other majors)

## Solution Implemented

### 1. Created New PnL Calculator (`/lib/utils/pnl-calculator.ts`)
- **Proper Contract Calculation**: Uses symbol data for contract sizes
- **Currency-Specific Logic**: Different pip value calculations for JPY vs non-JPY pairs
- **Accurate Conversion**: For USDJPY: `(contract_value × pip_size) / exchange_rate`
- **Multi-Asset Support**: Handles forex, crypto, indices, commodities

### 2. Updated Trade Processing
- **Trade Helpers**: `exitTrade()` function now uses PnLCalculator
- **API Routes**: All PnL calculations in `/app/api/trades/route.ts` updated
- **Fallback Logic**: Graceful fallback to simple calculation if symbol not found

### 3. Verification Results
```
Original Calculation: -$0.01 ❌
New Calculation: -$4.06 ✅

USDJPY Details:
- Contract Value: 50,000 USD (0.5 lot × 100,000)
- Pip Movement: 1.2 pips (0.012 ÷ 0.01)
- Pip Value: $3.38 USD (500 JPY ÷ 147.72)
- Total Loss: 1.2 × $3.38 = $4.06
```

### 4. Additional Test Cases
- **USDJPY BUY** (5 pips profit): $16.92 ✅
- **USDJPY SELL** (1.0 lot): $-8.12 ✅ (double the 0.5 lot loss)
- **EURUSD SELL** (1.2 pips): $-60.00 ✅ (different pip values)

## Files Modified
1. `/lib/utils/pnl-calculator.ts` - New comprehensive PnL calculator
2. `/lib/utils/trade-helpers.ts` - Updated exitTrade function
3. `/app/api/trades/route.ts` - Updated all PnL calculations
4. `/scripts/test-pnl.ts` - Test verification script

## Technical Implementation
- **Symbol Data Integration**: Uses existing symbol definitions for contract sizes
- **Type Safety**: Full TypeScript support with proper error handling
- **Backwards Compatibility**: Fallback to original calculation if needed
- **Performance**: Minimal overhead, reuses existing data structures

## Build Status
✅ Build successful - all TypeScript errors resolved
✅ PnL calculations verified accurate
✅ Existing functionality preserved