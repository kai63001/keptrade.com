# Data Model: Free User Image Upload Restrictions

**Feature**: Free User Image Upload Restrictions
**Date**: 2025-09-24
**Branch**: 001-claude-md

## Entity Relationships

### Core Entities (Existing)

#### 1. UserPlan
```typescript
interface UserPlan {
  id: string;
  userId: string;
  planType: 'FREE' | 'STARTER' | 'PRO';
  limits: PlanLimits;
  updatedAt: Date;
}
```

#### 2. PlanLimits
```typescript
interface PlanLimits {
  canUseAdvancedFeatures: boolean;  // Multi-entry/exit, manual closes
  canUsePsychologyTracking: boolean; // Emotion tracking
  canUploadImages: boolean;         // Image upload functionality
  storageQuotaMB: number;           // Storage limit in MB
  monthlyTradeLimit: number;        // Monthly trade count limit
  portfolioLimit: number;           // Number of portfolios
  playbookLimit: number;            // Number of playbook rules
}
```

#### 3. Trade
```typescript
interface Trade {
  id: string;
  userId: string;
  // ... existing trade fields
  images: TradeImage[];             // Array of uploaded images
  createdAt: Date;
  updatedAt: Date;
}
```

#### 4. TradeImage
```typescript
interface TradeImage {
  id: string;
  tradeId: string;
  userId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  storageKey: string;               // Cloudflare R2 key
  uploadedAt: Date;
}
```

## Data Flow for Image Upload Restrictions

### 1. Frontend Data Flow
```
User opens trade modal
↓
useUserPlan hook fetches user plan
↓
Check canUploadImages flag
↓
IF canUploadImages = false:
  - Disable/hide image upload UI
  - Show upgrade modal on interaction
IF canUploadImages = true:
  - Enable image upload functionality
```

### 2. Backend Data Flow
```
API request with image upload
↓
Fetch user plan from database
↓
Validate canUploadImages permission
↓
IF canUploadImages = false:
  - Return 403 Forbidden
  - Include upgrade suggestion
IF canUploadImages = true:
  - Check storage quota
  - Process image upload
  - Save to Cloudflare R2
  - Update database
```

## State Transitions

### User Plan Changes
```
User upgrades: FREE → STARTER
  ↓
  canUploadImages: false → true
  ↓
  Image upload becomes available
  ↓
  Storage quota: 0MB → 500MB
```

```
User downgrades: STARTER → FREE
  ↓
  canUploadImages: true → false
  ↓
  Image upload disabled
  ↓
  Existing images preserved (read-only)
```

## Validation Rules

### Frontend Validation
1. **Plan Permission Check**: Verify `canUploadImages` before enabling upload
2. **UI State Management**: Disable upload components for restricted users
3. **User Feedback**: Show clear upgrade prompts for premium features

### Backend Validation
1. **Authentication**: Verify user is authenticated
2. **Plan Verification**: Check `canUploadImages` flag from database
3. **Storage Quota**: Verify available storage space
4. **File Validation**: Validate file type, size, and format
5. **Rate Limiting**: Prevent abuse of upload endpoints

### Edge Case Handling
1. **Plan Downgrade**: Preserve existing images but prevent new uploads
2. **Expired Plans**: Gracefully handle subscription expiration
3. **API Bypass**: Server-side validation prevents client-side bypass
4. **Concurrent Uploads**: Handle multiple simultaneous upload attempts

## Data Consistency

### Transaction Management
1. **Upload Transaction**: Ensure storage upload and database record are atomic
2. **Plan Changes**: Handle plan changes without data loss
3. **Error Recovery**: Rollback partial uploads on failure

### Data Retention
1. **Existing Images**: Preserve images when user downgrades
2. **Storage Cleanup**: Remove orphaned files when trades are deleted
3. **Backup Strategy**: Ensure images are backed up appropriately

## Security Considerations

### Access Control
1. **File Ownership**: Verify user owns files they're accessing
2. **Plan Enforcement**: Server-side validation of all upload attempts
3. **Session Validation**: Ensure user session is valid for operations

### Data Protection
1. **File Sanitization**: Validate file types and scan for malware
2. **Size Limits**: Enforce maximum file sizes
3. **Storage Encryption**: Ensure files are stored encrypted

## Performance Considerations

### Optimization Strategies
1. **Caching**: Cache user plan data to reduce database queries
2. **Lazy Loading**: Load image upload components only when needed
3. **Progressive Enhancement**: Basic functionality for all users
4. **Image Optimization**: Optimize images before upload

### Scalability
1. **Storage Scaling**: Cloudflare R2 provides scalable storage
2. **Database Scaling**: Plan data is efficiently queried
3. **CDN Distribution**: Images served from edge locations

---
**Data Model Complete**: All entities and relationships defined
**Validation Rules**: Comprehensive frontend and backend validation
**Edge Cases**: All major edge cases addressed