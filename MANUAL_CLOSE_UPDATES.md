# Manual Close Support Updates

This document summarizes all the changes made to properly support manual closes in the trades list and trade detail pages.

## 🔧 **Changes Made**

### **1. Trades List Component** (`components/trades/trades-list.tsx`)
- **Added PARTIAL status**: Updated `TradeStatus` type to include `'MANUAL'` filter option
- **Updated status filtering**: Added case for `'MANUAL'` → `'PARTIAL'` trades
- **Enhanced status badges**: Added blue badge for `'PARTIAL'` status showing "Manual Close"
- **Updated filter dropdown**: Added "Manual Close" option in status filter

### **2. Trade Detail Page** (`app/[locale]/(app)/dashboard/trades/[id]/page.tsx`)
- **Updated interface**: Added `manualCloses` array to `TradeDetail` interface
- **Enhanced status display**: Added `'PARTIAL'` status badge support
- **New Manual Closes section**: Added dedicated display section showing:
  - Manual close price and quantity
  - Execution time
  - Individual P&L for each close
  - Close reason (if provided)

### **3. API Updates** (`app/api/trades/[id]/close/route.ts`)
- **Fixed import naming**: Renamed import to avoid collision (`manualCloses → manualClosesTable`)
- **Status logic**: Trades now get `'PARTIAL'` status when partially closed via manual close
- **P&L calculation**: Manual closes calculate and store individual P&L

### **4. Main Trades API** (`app/api/trades/route.ts`)
- **Import naming**: Fixed collision between table name and request parameter
- **Validation**: Added proper validation for manual close data
- **Status calculation**: Proper handling of executed manual closes in trade status calculation

## ✅ **Features Added**

### **Trades List**
- **Manual Close Filter**: Users can filter to see only manually closed trades
- **Status Badge**: Distinct blue badge for manual close status
- **Proper Status Types**: Support for `PARTIAL` status in TypeScript interfaces

### **Trade Detail Page**
- **Manual Closes Display**: Dedicated section showing all manual closes for a trade
- **Individual P&L**: Each manual close shows its calculated P&L
- **Execution Details**: Shows when each manual close was executed
- **Close Reasons**: Displays reason for each manual close (if provided)

### **Status Logic**
- **PENDING**: Trade is open with no closes
- **PARTIAL**: Trade has been partially closed via manual close
- **COMPLETED**: Trade is fully closed (via TP, manual close, or combination)
- **CANCELLED**: Trade was closed via stop loss

## 🎯 **Benefits**

1. **Clear Status Tracking**: Users can easily see which trades were manually closed
2. **Detailed P&L Breakdown**: Individual manual close P&L calculations
3. **Better Filtering**: Separate filter for manual close trades
4. **Complete Trade History**: Full visibility into all closing actions
5. **Consistent UI**: Manual closes follow the same design pattern as TP levels

## 📋 **Technical Implementation**

### **Status Flow**
```
PENDING → (Manual Close - Partial) → PARTIAL
PENDING → (Manual Close - Full) → COMPLETED
PENDING → (Take Profit Hit) → COMPLETED  
PENDING → (Stop Loss Hit) → CANCELLED
```

### **Data Structure**
```typescript
interface ManualClose {
  id: string;
  price: string;
  quantity: string;
  pnl: string | null;
  executionTime: string;
  reason: string | null;
  notes: string | null;
}
```

### **API Behavior**
- Manual closes always require datetime (never pending)
- P&L is calculated automatically based on entry vs exit price
- Trade status is updated based on remaining quantity
- All manual closes are stored with individual records

The implementation ensures that manual closes are treated as first-class closing actions alongside take profits and stop losses, with full tracking and display capabilities.