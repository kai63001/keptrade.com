# Data Model: Trade Entry Order Tab UI Redesign

## Entity: Trade

### Core Fields (Existing)
```typescript
interface Trade {
  id: string
  symbol: string
  tradeType: 'BUY' | 'SELL'
  entryPrice: number
  quantity: number
  executionTime: Date
  status: 'OPEN' | 'CLOSED'
  userId: string
  createdAt: Date
  updatedAt: Date
}
```

### New Fields
```typescript
interface Trade {
  // ... existing fields
  fee?: number  // New: Optional trade fee
}
```

## Entity: StopLoss
```typescript
interface StopLoss {
  id: string
  tradeId: string
  price: number
  executed?: boolean
  executionTime?: Date
  createdAt: Date
}
```

## Entity: TakeProfit
```typescript
interface TakeProfit {
  id: string
  tradeId: string
  price: number
  quantity: number
  executed?: boolean
  executionTime?: Date
  createdAt: Date
}
```

## Validation Rules

### Trade Entry Validation
```typescript
const tradeEntrySchema = z.object({
  entryPrice: z.number().positive("Entry price must be positive"),
  quantity: z.number().positive("Quantity must be positive"),
  executionTime: z.date(),
  fee: z.number().min(0).optional().default(0),
})
```

### Stop Loss Validation
```typescript
const stopLossSchema = z.object({
  price: z.number().positive("Stop loss price must be positive"),
  executionTime: z.date().optional(),
})
```

### Take Profit Validation
```typescript
const takeProfitSchema = z.object({
  price: z.number().positive("Take profit price must be positive"),
  quantity: z.number().positive("Quantity must be positive"),
  executionTime: z.date().optional(),
})
```

## State Transitions

### Trade Creation Flow
1. User enters Basic Info (symbol, trade type, fee)
2. User navigates to Order tab
3. User enters entry price, quantity, execution time
4. User configures stop loss and take profit targets
5. Form validation ensures all required fields complete
6. Trade created with associated stop loss and take profit records

### Form State Management
```typescript
interface TradeFormState {
  // Basic Info Tab
  symbol: string
  tradeType: 'BUY' | 'SELL'
  fee: number

  // Order Tab
  entryPrice: string
  quantity: string
  executionTime: Date

  // Stop Loss
  stopLoss: {
    price: string
    executionTime?: Date
  }

  // Take Profits
  takeProfits: Array<{
    id: string
    price: string
    quantity: string
    executionTime?: Date
  }>
}
```

## Relationships

```
Trade (1) -----> (0..1) StopLoss
Trade (1) -----> (0..n) TakeProfit
Trade (1) -----> (1) User
```

## Database Schema Changes

### Add Fee Column to Trades Table
```sql
ALTER TABLE trades ADD COLUMN fee DECIMAL(10, 2) DEFAULT 0;
```

### Migration Considerations
- Existing trades will have fee = 0
- Fee field is optional for backward compatibility
- Validation ensures fee cannot be negative