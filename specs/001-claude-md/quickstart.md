# Quickstart Guide: Free User Image Upload Restrictions

**Feature**: Free User Image Upload Restrictions
**Date**: 2025-09-24
**Branch**: 001-claude-md

## Overview
This quickstart guide validates the implementation of image upload restrictions for free users in the trading journal platform.

## Prerequisites
- Node.js 18+ and Bun package manager
- Database connection (Neon PostgreSQL)
- Clerk authentication configured
- Cloudflare R2 storage configured

## Test Scenarios

### Test 1: Free User Cannot Upload Images (Add Trade)

**Objective**: Verify FREE users cannot upload images when creating new trades

```bash
# 1. Start development server
npm run dev

# 2. Navigate to application
open http://localhost:3000

# 3. Sign in as FREE user
# (Use test account or create new FREE user)

# 4. Attempt to create trade with image
# - Click "Add Trade" button
# - Fill in required trade fields
# - Look for image upload area
# - Expected: Image upload should be disabled or hidden
# - Expected: Should see upgrade prompt when trying to upload
```

**Success Criteria**:
- [ ] Image upload component is disabled for FREE user
- [ ] Upgrade modal appears when attempting to upload
- [ ] Form submission without images works normally
- [ ] No image upload functionality available

### Test 2: Free User Cannot Upload Images (Edit Trade)

**Objective**: Verify FREE users cannot upload images when updating existing trades

```bash
# 1. Navigate to existing trade
# - Select any trade from the list

# 2. Click "Edit Trade" button
# - Look for image upload/management area
# - Expected: Image upload should be disabled
# - Expected: Existing images should be viewable but not removable

# 3. Attempt to upload new image
# - Expected: Should be blocked with upgrade prompt
```

**Success Criteria**:
- [ ] Image upload disabled in edit modal for FREE user
- [ ] Existing images remain accessible
- [ ] Upgrade prompt appears on upload attempt
- [ ] Trade updates without images work normally

### Test 3: Paid User Can Upload Images

**Objective**: Verify STARTER/PRO users can upload images normally

```bash
# 1. Sign in as STARTER or PRO user
# (Use test account or upgrade existing user)

# 2. Create new trade with image
# - Click "Add Trade"
# - Fill trade details
# - Upload test image
# - Submit form
# - Expected: Trade created successfully with image

# 3. Edit trade with additional images
# - Open created trade
# - Click "Edit Trade"
# - Upload additional image
# - Expected: Image upload works normally
```

**Success Criteria**:
- [ ] Image upload enabled for paid users
- [ ] Images upload successfully
- [ ] Images display correctly in trade
- [ ] Multiple images per trade supported

### Test 4: Server-Side Validation

**Objective**: Verify backend API enforces restrictions regardless of client state

```bash
# 1. Test API directly with FREE user credentials
curl -X POST "http://localhost:3000/api/trades" \
  -H "Authorization: Bearer FREE_USER_TOKEN" \
  -F "symbol=AAPL" \
  -F "direction=LONG" \
  -F "entryPrice=150" \
  -F "quantity=100" \
  -F "images=@test-image.jpg"

# Expected Response:
# {
#   "success": false,
#   "error": {
#     "code": "PLAN_RESTRICTED",
#     "message": "Image upload is not available on your current plan.",
#     "upgradeUrl": "/dashboard/upgrade"
#   }
# }

# 2. Test with paid user credentials
curl -X POST "http://localhost:3000/api/trades" \
  -H "Authorization: Bearer PAID_USER_TOKEN" \
  -F "symbol=AAPL" \
  -F "direction=LONG" \
  -F "entryPrice=150" \
  -F "quantity=100" \
  -F "images=@test-image.jpg"

# Expected Response:
# {
#   "success": true,
#   "data": {
#     "id": "trade-id",
#     "images": [
#       {
#         "id": "image-id",
#         "fileName": "test-image.jpg",
#         "fileSize": 12345,
#         "uploadedAt": "2025-09-24T10:00:00Z"
#       }
#     ]
#   }
# }
```

**Success Criteria**:
- [ ] FREE user receives 403 PLAN_RESTRICTED error
- [ ] Paid user receives successful response
- [ ] Error message includes upgrade URL
- [ ] Server validation prevents client bypass

### Test 5: Edge Cases

**Objective**: Test edge cases and error conditions

```bash
# 1. Plan downgrade scenario
# - Create trade with images as paid user
# - Downgrade user to FREE plan
# - Verify existing images remain accessible
# - Verify new uploads blocked

# 2. Storage quota validation
# - Upload images until quota reached
# - Attempt upload beyond quota
# - Expected: STORAGE_QUOTA_EXCEEDED error

# 3. Invalid file types
# - Attempt upload of non-image files
# - Expected: INVALID_INPUT error

# 4. Large files
# - Attempt upload of oversized files
# - Expected: INVALID_INPUT error
```

**Success Criteria**:
- [ ] Existing images preserved after downgrade
- [ ] Storage quota properly enforced
- [ ] Invalid file types rejected
- [ ] File size limits enforced

## Automated Testing

### Unit Tests
```bash
# Run component tests
npm test -- ImageUploadComponent
npm test -- AddTradeModal
npm test -- EditTradeModal

# Run hook tests
npm test -- useUserPlan

# Run utility tests
npm test -- plan-helpers
npm test -- trade-validation
```

### Integration Tests
```bash
# Run API tests
npm test -- api/trades
npm test -- api/user/plan

# Run end-to-end tests
npm run test:e2e
```

### Contract Tests
```bash
# Run contract validation tests
npm test -- contracts/api-contracts
npm test -- contracts/client-contracts
```

## Validation Checklist

### Frontend Validation
- [ ] Add trade modal disables image upload for FREE users
- [ ] Edit trade modal disables image upload for FREE users
- [ ] Upgrade modal shows appropriate messaging
- [ ] Plan restrictions respected in all trade modals
- [ ] UI clearly indicates premium features
- [ ] Loading states handled properly

### Backend Validation
- [ ] API endpoints enforce plan restrictions
- [ ] Storage quota validation works correctly
- [ ] File validation prevents invalid uploads
- [ ] Error responses are consistent and informative
- [ ] Database transactions handle failures gracefully
- [ ] Authentication and authorization working

### Data Integrity
- [ ] Images properly associated with trades
- [ ] Storage cleanup on deletion
- [ ] User isolation maintained
- [ ] Plan changes handled correctly
- [ ] No data loss during upgrades/downgrades

### Performance
- [ ] Image upload performance acceptable
- [ ] UI response time < 200ms
- [ ] API response time < 500ms
- [ ] Memory usage reasonable
- [ ] Database queries optimized

## Troubleshooting

### Common Issues

**Issue**: Image upload not disabled for FREE users
**Solution**: Check `useUserPlan` hook integration and `canUploadImages` flag usage

**Issue**: Backend allows image upload for FREE users
**Solution**: Verify API validation logic and plan checking

**Issue**: Upgrade modal not appearing
**Solution**: Check event handlers and modal state management

**Issue**: Existing images not accessible after downgrade
**Solution**: Verify read-only access logic for downgraded users

### Debug Commands
```bash
# Check user plan data
curl -H "Authorization: Bearer TOKEN" "http://localhost:3000/api/user/plan"

# Check trade creation logs
npm run dev | grep "trade"

# Check storage usage
curl -H "Authorization: Bearer TOKEN" "http://localhost:3000/api/user/storage"
```

## Success Metrics

### Functional Requirements
- [ ] FR-001: FREE users cannot upload images
- [ ] FR-002: Add trade modal restricts image upload
- [ ] FR-003: Edit trade modal restricts image upload
- [ ] FR-004: Paid users can upload images
- [ ] FR-005: Server-side validation prevents bypass
- [ ] FR-006: Clear premium feature indication
- [ ] FR-007: Plan changes handled appropriately

### User Experience
- [ ] Clear visual indication of restricted features
- [ ] Smooth upgrade flow
- [ ] No breaking changes for existing users
- [ ] Consistent with existing restriction patterns
- [ ] Helpful error messages

### Technical Quality
- [ ] All tests passing
- [ ] No console errors
- [ ] Proper error handling
- [ ] Performance within acceptable limits
- [ ] Code follows existing patterns

---
**Quickstart Complete**: All test scenarios and validation criteria defined
**Ready for Implementation**: Tasks can be generated from this guide
**Success Criteria Clear**: Measurable objectives established