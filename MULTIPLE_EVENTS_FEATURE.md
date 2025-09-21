# Multiple Events Feature

## 🎯 **Feature Overview**
Added a new "Multiple Events" tag that appears when a trade has been closed through multiple different methods (e.g., manual close + stop loss, take profit + manual close, etc.).

## 📊 **How It Works**

### **Detection Logic**
The system automatically detects when a trade has multiple closing events by counting:

1. **Manual Closes**: `hasManualCloses` - Any manual close actions
2. **Take Profit Hits**: `hasHitTakeProfits` - Any executed take profit levels  
3. **Stop Loss**: `hasStopLoss` - Stop loss execution (trade status = CANCELLED)

If **2 or more** of these conditions are true, the trade gets marked with `hasMultipleEvents: true`.

### **Examples of Multiple Events**
- ✅ Manual close 0.5 lot + Stop loss hits remaining 0.5 lot
- ✅ Take profit hits 0.3 lot + Manual close remaining 0.7 lot
- ✅ Take profit hits + Manual close + Stop loss (complex scenario)
- ❌ Only manual close (single event)
- ❌ Only take profit hit (single event)
- ❌ Only stop loss hit (single event)

## 🎨 **UI Implementation**

### **Badges Display**
- **Primary Badge**: Shows the main trade status (TP Hit, SL Hit, Manual Close, etc.)
- **Multiple Events Badge**: Purple-bordered badge that appears alongside the primary badge

```jsx
// Example display:
[TP Hit] [Multiple Events]  // Take profit + something else
[Manual Close] [Multiple Events]  // Manual close + something else  
[SL Hit] [Multiple Events]  // Stop loss + something else
```

### **Locations**
1. **Trades List**: Shows both badges in the status column
2. **Trade Detail Page**: Shows both badges in the header
3. **Modal/Popups**: Consistent badge display across all trade views

## 🔧 **Technical Implementation**

### **API Changes**
```typescript
// Added to trade response objects
interface TradeResponse {
  // ... existing fields
  hasMultipleEvents?: boolean;
}
```

### **Detection Code**
```typescript
// In both trades API and individual trade API
const hasManualCloses = trade.manualCloses && trade.manualCloses.length > 0;
const hasHitTakeProfits = trade.takeProfitLevels && trade.takeProfitLevels.some(tp => tp.isHit);
const hasStopLoss = trade.status === 'CANCELLED';

const closingEventCount = [hasManualCloses, hasHitTakeProfits, hasStopLoss].filter(Boolean).length;
const hasMultipleEvents = closingEventCount > 1;
```

### **Files Modified**
1. `/app/api/trades/route.ts` - Added multiple events detection to trades list
2. `/app/api/trades/[id]/route.ts` - Added multiple events detection to individual trade
3. `/components/trades/trades-list.tsx` - Updated interface and status badge display
4. `/app/[locale]/(app)/dashboard/trades/[id]/page.tsx` - Updated interface and status badge display

## ✅ **Benefits**

1. **Clear Visual Indicator**: Users immediately know when a trade involved complex closing strategies
2. **Better Trade Analysis**: Helps identify sophisticated trading patterns vs simple single-exit trades
3. **Enhanced Filtering**: Potential future feature to filter by single vs multiple event trades
4. **Professional UI**: Shows attention to detail in trade complexity tracking

## 🎯 **User Experience**

### **Hover Tooltip**
The "Multiple Events" badge includes a tooltip: **"Multiple closing events"** to explain its meaning.

### **Color Coding**
- **Purple Border**: Distinctive purple color distinguishes multiple events from other status indicators
- **Outline Style**: Uses outline variant to complement (not compete with) the primary status badge

## 🚀 **Future Enhancements**

Potential future features that could build on this foundation:
- Filter trades by "Multiple Events" in the trades list
- Analytics dashboard showing % of trades with multiple events
- Advanced trade complexity scoring
- Strategy pattern recognition based on closing event combinations