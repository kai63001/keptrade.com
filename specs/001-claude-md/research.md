# Research Summary: Free User Image Upload Restrictions

**Feature**: Free User Image Upload Restrictions
**Date**: 2025-09-24
**Branch**: 001-claude-md

## Research Findings

### Current Implementation Analysis

#### 1. Trade Modals with Image Upload
**Files Identified**:
- `components/trades/add-trade-modal.tsx` - Main add trade modal
- `components/trades/edit-trade-modal.tsx` - Edit/update trade modal
- `components/trades/close-trade-modal.tsx` - Close trade modal

**Current Image Upload Implementation**:
- Add trade modal has comprehensive sections including image upload
- Edit trade modal allows managing images with upload functionality
- Uses Cloudflare R2 for storage with automatic image optimization
- Supports multiple file uploads per trade

#### 2. Plan-Based Restriction System
**Files Identified**:
- `hooks/useUserPlan.ts` - React hook for plan data retrieval
- `lib/utils/plan-helpers.ts` - Plan utility functions
- `lib/utils/trade-validation.ts` - Trade validation with plan limits
- `app/api/user/plan/route.ts` - API endpoint for user plan

**Current Plan Structure**:
```typescript
interface PlanLimits {
  canUseAdvancedFeatures: boolean;  // FREE: false, STARTER/PRO: true
  canUsePsychologyTracking: boolean; // FREE: false, STARTER/PRO: true
  canUploadImages: boolean;         // FREE: false, STARTER/PRO: true
  storageQuotaMB: number;           // FREE: 0, STARTER: 500, PRO: 2048
}
```

#### 3. Existing Restriction Patterns
**Current Implementation Pattern**:
```typescript
// Example from EmotionTracker component
const { data: userPlan } = useUserPlan();
const canUseFeature = userPlan?.limits?.canUseFeatureName || false;

// UI Pattern
const handleFeatureInteraction = () => {
  if (!canUseFeature && !isLoading) {
    setShowUpgradeModal(true);
  }
};

// Server-side validation in API routes
if (!userPlan?.limits?.canUploadImages) {
  return new Response("Image upload not available on your plan", { status: 403 });
}
```

#### 4. Storage and File Upload System
**Files Identified**:
- `lib/storage/trade-files.ts` - Core file upload/storage logic
- `app/api/trades/route.ts` - API endpoint for trade creation
- `app/api/trades/[id]/route.ts` - API endpoint for trade updates

**Current Storage Implementation**:
- Cloudflare R2 for file storage
- Storage quota checking per user plan
- Automatic image optimization
- File deletion with storage cleanup
- Plan-based upload restrictions already implemented

## Research Decisions

### Decision: Leverage Existing `canUploadImages` Flag
**Rationale**: The `canUploadImages` flag already exists in the plan system and is set to `false` for FREE users. This means the backend restrictions are likely already implemented.
**Alternatives Considered**: Creating a new image-specific restriction flag
**Decision**: Use existing flag to maintain consistency

### Decision: Follow Existing UI Restriction Pattern
**Rationale**: The codebase has a consistent pattern for restricting features:
1. Check plan permission using `useUserPlan` hook
2. Disable UI elements conditionally
3. Show upgrade modal when restricted feature is accessed
4. Use crown icon (👑) and "STARTER+" badges for premium features
**Alternatives Considered**: Creating a new restriction system
**Decision**: Follow existing pattern for consistency

### Decision: Focus on Frontend Implementation
**Rationale**: Research shows the backend restrictions (`canUploadImages: false` for FREE) and storage validation already exist. The primary gap is in the frontend UI components not respecting these restrictions.
**Alternatives Considered**: Full-stack implementation
**Decision**: Focus on frontend components, verify backend coverage

### Decision: Server-Side Validation Verification
**Rationale**: Need to confirm backend APIs properly enforce image upload restrictions for FREE users.
**Alternatives Considered**: Assuming backend is complete
**Decision**: Verify and enhance backend validation if needed

## Key Integration Points

### 1. Add Trade Modal (`components/trades/add-trade-modal.tsx`)
- Contains image upload functionality
- Needs plan-based restriction checks
- Should disable/hide image upload for FREE users

### 2. Edit Trade Modal (`components/trades/edit-trade-modal.tsx`)
- Contains image management functionality
- Needs plan-based restriction checks
- Should disable/hide image upload for FREE users

### 3. Plan Integration
- Use `useUserPlan` hook to get user plan data
- Leverage existing `canUploadImages` flag
- Follow existing upgrade modal pattern

### 4. API Validation
- Verify `app/api/trades/route.ts` enforces image upload restrictions
- Verify `app/api/trades/[id]/route.ts` enforces image upload restrictions
- Ensure consistent error handling

## Risk Assessment

### Low Risk Areas
- UI restriction patterns are well-established
- Plan system is mature and stable
- Upgrade modal functionality exists

### Medium Risk Areas
- Backend API validation may need enhancement
- Image upload components may need refactoring
- Edge cases around existing images for downgraded users

### High Risk Areas
- Breaking existing paid user functionality
- Data consistency issues
- Performance impact of additional checks

## Success Criteria

1. ✅ FREE users cannot upload images in add trade modal
2. ✅ FREE users cannot upload images in edit trade modal
3. ✅ PAID users retain full image upload functionality
4. ✅ Clear visual indication of premium feature
5. ✅ Server-side validation prevents bypass attempts
6. ✅ Existing functionality preserved for paid users
7. ✅ Consistent with existing restriction patterns

## Next Steps

Based on research, the implementation should focus on:
1. Updating frontend trade modals to respect `canUploadImages` flag
2. Verifying backend API validation
3. Testing edge cases and existing data preservation
4. Following established UI patterns for restrictions

---
**Research Complete**: No NEEDS CLARIFICATION markers remain
**Constitution Compliance**: ✅ Verified - leverages existing patterns and maintains simplicity