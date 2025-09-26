# Quickstart: Trade Entry Order Tab UI Redesign

## Feature Overview

This feature redesigns the trade entry interface by:
1. Moving entry price, quantity, and execution time to a dedicated "Order" tab
2. Adding a fee field to the "Basic Info" tab
3. Improving visual consistency with proper spacing and dividers

## Setup Instructions

### Prerequisites
- Node.js 18+ and Bun package manager
- Existing Keptrade development environment
- Database access (Neon PostgreSQL)

### Database Migration
```bash
# Add fee column to trades table
bun run db:generate
# This will generate the migration for adding the fee column
```

### Development Setup
```bash
# Install dependencies
bun install

# Start development server
npm run dev
```

## Testing the Feature

### Manual Testing Steps

1. **Open Trade Creation Modal**
   - Navigate to the trades page
   - Click "Add Trade" button
   - Verify the modal opens with the new tab structure

2. **Basic Info Tab Testing**
   - Confirm fee field is present and accepts numeric input
   - Test validation for negative values (should reject)
   - Verify symbol and trade type selection still works

3. **Order Tab Testing**
   - Navigate to the second tab (now labeled "Order")
   - Verify entry price, quantity, and execution time fields are present
   - Confirm stop loss and take profit sections are still available
   - Test that all input fields have consistent widths

4. **Form Validation**
   - Try submitting with empty required fields
   - Test date/time validation
   - Verify error messages appear appropriately

5. **Visual Consistency**
   - Check that field widths are consistent across single and multiple inputs
   - Verify dividers are used instead of border colors
   - Ensure responsive design works on different screen sizes

### Automated Testing

```bash
# Run unit tests
npm test

# Run integration tests
npm run test:integration

# Run E2E tests
npm run test:e2e
```

## Key Changes

### File Modifications
- `/components/trades/add-trade-modal.tsx` - Main form restructure
- `/lib/db/schema.ts` - Add fee column to trades table
- `/components/ui/` - Potential component updates for consistency

### New Components
- Updated order tab layout with consistent field widths
- Fee input component in Basic Info tab
- Visual divider components for section separation

### Database Schema Changes
```sql
ALTER TABLE trades ADD COLUMN fee DECIMAL(10, 2) DEFAULT 0;
```

## Rollback Plan

If issues occur, revert by:
1. Restoring original `add-trade-modal.tsx` from version control
2. Rolling back database migration
3. Removing fee-related form validation

## Success Criteria

✅ Entry price, quantity, and execution time moved to Order tab
✅ Fee field added to Basic Info tab
✅ All input fields have consistent widths
✅ Visual dividers replace border colors
✅ Form validation works correctly
✅ Responsive design maintained
✅ Existing functionality preserved