# API Contracts: Trade Entry Order Tab UI Redesign

## Trade Creation API

### POST /api/trades
Create a new trade with fee support

**Request Body**:
```typescript
interface CreateTradeRequest {
  symbol: string
  tradeType: 'BUY' | 'SELL'
  entryPrice: number
  quantity: number
  executionTime: string // ISO 8601 datetime
  fee?: number // New field
  stopLoss?: {
    price: number
    executionTime?: string
  }
  takeProfits?: Array<{
    price: number
    quantity: number
    executionTime?: string
  }>
  playbookId?: string
  emotions?: {
    before: string
    after: string
    confidence: number
    planning: 'PLANNED' | 'IMPROVISED'
    marketConditions: string
  }
  journal?: {
    notes: string
    screenshots?: string[]
  }
}
```

**Response**:
```typescript
interface CreateTradeResponse {
  success: boolean
  trade: {
    id: string
    symbol: string
    tradeType: 'BUY' | 'SELL'
    entryPrice: number
    quantity: number
    executionTime: string
    fee: number
    status: 'OPEN' | 'CLOSED'
    userId: string
    createdAt: string
    updatedAt: string
  }
  stopLoss?: {
    id: string
    price: number
    executed: boolean
    executionTime?: string
    createdAt: string
  }
  takeProfits: Array<{
    id: string
    price: number
    quantity: number
    executed: boolean
    executionTime?: string
    createdAt: string
  }>
}
```

**Error Responses**:
- `400 Bad Request`: Invalid input data
- `401 Unauthorized`: Authentication required
- `422 Unprocessable Entity`: Validation errors

## Trade Update API

### PUT /api/trades/[id]
Update existing trade with fee support

**Request Body**:
```typescript
interface UpdateTradeRequest {
  entryPrice?: number
  quantity?: number
  executionTime?: string
  fee?: number
  // ... other updatable fields
}
```

## Validation Rules

### Trade Validation
```typescript
const tradeValidation = {
  entryPrice: {
    required: true,
    type: 'number',
    min: 0.00001,
    message: 'Entry price must be positive'
  },
  quantity: {
    required: true,
    type: 'number',
    min: 0.01,
    message: 'Quantity must be positive'
  },
  executionTime: {
    required: true,
    type: 'datetime',
    message: 'Execution time is required'
  },
  fee: {
    required: false,
    type: 'number',
    min: 0,
    default: 0,
    message: 'Fee cannot be negative'
  }
}
```

### Stop Loss Validation
```typescript
const stopLossValidation = {
  price: {
    required: true,
    type: 'number',
    min: 0.00001,
    message: 'Stop loss price must be positive'
  },
  executionTime: {
    required: false,
    type: 'datetime',
    message: 'Execution time must be valid datetime'
  }
}
```

### Take Profit Validation
```typescript
const takeProfitValidation = {
  price: {
    required: true,
    type: 'number',
    min: 0.00001,
    message: 'Take profit price must be positive'
  },
  quantity: {
    required: true,
    type: 'number',
    min: 0.01,
    message: 'Take profit quantity must be positive'
  },
  executionTime: {
    required: false,
    type: 'datetime',
    message: 'Execution time must be valid datetime'
  }
}
```

## Frontend Component Contracts

### AddTradeModal Component Props
```typescript
interface AddTradeModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (trade: TradeFormData) => void
  symbols: Symbol[]
  playbooks?: Playbook[]
  isPremium?: boolean
}
```

### TradeFormData Interface
```typescript
interface TradeFormData {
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

  // Playbook
  playbookId?: string

  // Psychology (Premium)
  emotions?: {
    before: string
    after: string
    confidence: number
    planning: 'PLANNED' | 'IMPROVISED'
    marketConditions: string
  }

  // Journal
  journal?: {
    notes: string
    screenshots?: string[]
  }
}
```

## Form Validation Schema

```typescript
const tradeFormSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  tradeType: z.enum(['BUY', 'SELL']),
  fee: z.number().min(0, 'Fee cannot be negative'),
  entryPrice: z.string().min(1, 'Entry price is required'),
  quantity: z.string().min(1, 'Quantity is required'),
  executionTime: z.date(),
  stopLoss: z.object({
    price: z.string().optional(),
    executionTime: z.date().optional()
  }).optional(),
  takeProfits: z.array(z.object({
    price: z.string().min(1, 'Price is required'),
    quantity: z.string().min(1, 'Quantity is required'),
    executionTime: z.date().optional()
  })).optional()
})
```