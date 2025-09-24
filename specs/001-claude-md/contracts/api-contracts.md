# API Contracts: Free User Image Upload Restrictions

**Feature**: Free User Image Upload Restrictions
**Date**: 2025-09-24
**Branch**: 001-claude-md

## API Contract: User Plan Endpoint

### GET /api/user/plan
**Purpose**: Retrieve user plan information including image upload permissions

#### Request
```typescript
interface GetUserPlanRequest {
  // No request body required
  // Authentication via Clerk session
}
```

#### Response
```typescript
interface GetUserPlanResponse {
  success: boolean;
  data: {
    planType: 'FREE' | 'STARTER' | 'PRO';
    limits: {
      canUseAdvancedFeatures: boolean;
      canUsePsychologyTracking: boolean;
      canUploadImages: boolean;
      storageQuotaMB: number;
      monthlyTradeLimit: number;
      portfolioLimit: number;
      playbookLimit: number;
    };
    storageUsedMB: number;
  };
}
```

#### Error Response
```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: 'UNAUTHORIZED' | 'INTERNAL_ERROR';
    message: string;
  };
}
```

## API Contract: Create Trade with Images

### POST /api/trades
**Purpose**: Create a new trade with optional image uploads

#### Request
```typescript
interface CreateTradeRequest {
  // Trade data fields
  symbol: string;
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  quantity: number;
  // ... other trade fields

  // Optional: Array of image files
  images?: File[];
}
```

#### Response
```typescript
interface CreateTradeResponse {
  success: boolean;
  data: {
    id: string;
    // ... trade data
    images: Array<{
      id: string;
      fileName: string;
      fileSize: number;
      uploadedAt: string;
    }>;
  };
}
```

#### Error Response
```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: 'UNAUTHORIZED' | 'INVALID_INPUT' | 'PLAN_RESTRICTED' | 'STORAGE_QUOTA_EXCEEDED';
    message: string;
    upgradeUrl?: string; // Provided for PLAN_RESTRICTED errors
  };
}
```

#### Plan Restriction Error (403)
```typescript
{
  success: false,
  error: {
    code: 'PLAN_RESTRICTED',
    message: 'Image upload is not available on your current plan. Upgrade to STARTER or PRO to upload images.',
    upgradeUrl: '/dashboard/upgrade'
  }
}
```

## API Contract: Update Trade with Images

### PUT /api/trades/[id]
**Purpose**: Update an existing trade with optional image uploads

#### Request
```typescript
interface UpdateTradeRequest {
  // Updated trade fields
  // ... trade data fields

  // Optional: Array of new image files
  newImages?: File[];

  // Optional: Array of image IDs to remove
  removeImageIds?: string[];
}
```

#### Response
```typescript
interface UpdateTradeResponse {
  success: boolean;
  data: {
    id: string;
    // ... updated trade data
    images: Array<{
      id: string;
      fileName: string;
      fileSize: number;
      uploadedAt: string;
    }>;
  };
}
```

#### Error Response
Same as Create Trade endpoint, including plan restriction errors.

## API Contract: Upload Trade Images

### POST /api/trades/[id]/images
**Purpose**: Upload additional images to an existing trade

#### Request
```typescript
interface UploadTradeImagesRequest {
  images: File[];
}
```

#### Response
```typescript
interface UploadTradeImagesResponse {
  success: boolean;
  data: {
    uploadedImages: Array<{
      id: string;
      fileName: string;
      fileSize: number;
      uploadedAt: string;
    }>;
  };
}
```

#### Error Response
Same as Create Trade endpoint, including plan restriction errors.

## API Contract: Delete Trade Image

### DELETE /api/trades/[id]/images/[imageId]
**Purpose**: Delete a specific image from a trade

#### Request
```typescript
interface DeleteTradeImageRequest {
  // No request body - authentication via Clerk session
}
```

#### Response
```typescript
interface DeleteTradeImageResponse {
  success: boolean;
  data: {
    message: 'Image deleted successfully';
  };
}
```

#### Error Response
```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: 'UNAUTHORIZED' | 'NOT_FOUND' | 'FORBIDDEN';
    message: string;
  };
}
```

## Client-Side Contracts

### React Hook: useUserPlan
```typescript
interface UseUserPlanResult {
  data: UserPlanData | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

interface UserPlanData {
  planType: 'FREE' | 'STARTER' | 'PRO';
  limits: {
    canUseAdvancedFeatures: boolean;
    canUsePsychologyTracking: boolean;
    canUploadImages: boolean;
    storageQuotaMB: number;
    monthlyTradeLimit: number;
    portfolioLimit: number;
    playbookLimit: number;
  };
  storageUsedMB: number;
}
```

### Component Props: ImageUploadComponent
```typescript
interface ImageUploadComponentProps {
  tradeId?: string; // Optional for new trades
  onUploadComplete?: (uploadedImages: TradeImage[]) => void;
  onError?: (error: Error) => void;
  disabled?: boolean; // Override plan-based disabling
  className?: string;
}
```

### Component Props: UpgradeModal
```typescript
interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  featureName: string;
  requiredPlan: 'STARTER' | 'PRO';
  currentPlan: 'FREE' | 'STARTER' | 'PRO';
}
```

## WebSocket Events (if applicable)

### Plan Updated Event
```typescript
interface PlanUpdatedEvent {
  type: 'PLAN_UPDATED';
  data: {
    userId: string;
    oldPlan: 'FREE' | 'STARTER' | 'PRO';
    newPlan: 'FREE' | 'STARTER' | 'PRO';
    timestamp: string;
  };
}
```

## Testing Contracts

### Test Case: Free User Image Upload Attempt
```typescript
// Given: User on FREE plan
// When: Attempting to upload image
// Then: Should receive 403 PLAN_RESTRICTED error
// And: Error should include upgrade URL
```

### Test Case: Paid User Image Upload Success
```typescript
// Given: User on STARTER/PRO plan
// When: Uploading valid image
// Then: Should receive 200 success response
// And: Image should be accessible in trade data
```

### Test Case: Storage Quota Exceeded
```typescript
// Given: User with insufficient storage
// When: Attempting to upload image
// Then: Should receive 403 STORAGE_QUOTA_EXCEEDED error
```

### Test Case: Unauthorized Image Access
```typescript
// Given: User attempting to access another user's image
// When: Making request to image endpoint
// Then: Should receive 403 FORBIDDEN error
```

---
**API Contracts Complete**: All endpoints and interfaces defined
**Testing Contracts**: Comprehensive test scenarios included
**Error Handling**: Detailed error responses for all scenarios