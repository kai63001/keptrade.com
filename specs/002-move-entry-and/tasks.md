# Implementation Tasks: Trade Entry Order Tab UI Redesign

**Branch**: `002-move-entry-and` | **Date**: 2025-09-24
**Feature**: Move entry and quantity and date time to second tab and rename to Order tab, add fee field, improve visual consistency

## Task Generation Strategy
- Database migration first (fee column)
- Backend updates for fee handling
- Frontend component restructuring
- Form validation updates
- Visual improvements and styling
- Testing and validation

---

## Setup Tasks

### T001: Database Schema Migration
**File**: `/lib/db/schema.ts`
**Description**: Add fee column to trades table with proper data type and default value
**Dependencies**: None
**Task**: Update Drizzle schema to include fee field with DECIMAL(10, 2) type and DEFAULT 0

### T002: Database Migration Generation
**File**: `/drizzle/` (migration files)
**Description**: Generate and run database migration for fee column
**Dependencies**: T001
**Task**: Run `bun run db:generate` to create migration files and apply to database

### T003: API Schema Updates [P]
**File**: `/lib/api/trades.ts`
**Description**: Update API validation schemas to include fee field
**Dependencies**: T002
**Task**: Add fee field to CreateTradeRequest and UpdateTradeRequest interfaces with validation

### T004: Backend Service Updates [P]
**File**: `/lib/services/trade-service.ts`
**Description**: Update trade service to handle fee field in CRUD operations
**Dependencies**: T003
**Task**: Modify service methods to process and validate fee field

## Frontend Component Tasks

### T005: Add Trade Modal - Basic Info Tab
**File**: `/components/trades/add-trade-modal.tsx`
**Description**: Restructure Basic Info tab to add fee field and remove moved fields
**Dependencies**: T004
**Task**: Add fee input field to Basic Info tab, remove entry price, quantity, and execution time

### T006: Add Trade Modal - Order Tab Creation
**File**: `/components/trades/add-trade-modal.tsx`
**Description**: Create Order tab (renamed from Targets & SL) with moved fields
**Dependencies**: T005
**Task**: Rename second tab to "Order", add entry price, quantity, and execution time fields

### T007: Form State Management Updates
**File**: `/components/trades/add-trade-modal.tsx`
**Description**: Update form state interface to include fee field and reorganize tab data
**Dependencies**: T006
**Task**: Update TradeFormState interface with fee field and reorganize tab-specific state

### T008: Form Validation Schema Updates
**File**: `/components/trades/add-trade-modal.tsx`
**Description**: Update Zod validation schema to include fee field validation
**Dependencies**: T007
**Task**: Add fee field validation with min(0) constraint and proper error messages

### T009: Tab Navigation Updates
**File**: `/components/trades/add-trade-modal.tsx`
**Description**: Update tab labels and navigation to reflect new structure
**Dependencies**: T008
**Task**: Update TabsTrigger components to show "Basic Info" and "Order" labels

## Visual Consistency Tasks

### T010: Input Field Width Standardization
**File**: `/components/trades/add-trade-modal.tsx`
**Description**: Ensure all input fields use consistent width classes
**Dependencies**: T009
**Task**: Apply consistent width classes (w-full or grid) to all input fields

### T011: Layout Spacing Alignment
**File**: `/components/trades/add-trade-modal.tsx`
**Description**: Fix spacing inconsistencies between single and multiple input fields
**Dependencies**: T010
**Task**: Adjust spacing using Tailwind classes to match date/time fields with other inputs

### T012: Visual Divider Implementation
**File**: `/components/trades/add-trade-modal.tsx`
**Description**: Replace border colors with clean visual dividers between sections
**Dependencies**: T011
**Task**: Remove border colors, add proper separator components or border-t classes

### T013: Responsive Design Maintenance
**File**: `/components/trades/add-trade-modal.tsx`
**Description**: Ensure all changes maintain responsive design on different screen sizes
**Dependencies**: T012
**Task**: Test and adjust responsive breakpoints for new layout

## Testing Tasks

### T014: Database Migration Tests [P]
**File**: `/tests/unit/db/trades.test.ts`
**Description**: Create unit tests for database migration and fee field handling
**Dependencies**: T002
**Task**: Write tests to verify fee column is added correctly with default values

### T015: API Contract Tests [P]
**File**: `/tests/contract/api/trades.test.ts`
**Description**: Create contract tests for updated API endpoints with fee field
**Dependencies**: T004
**Task**: Write tests to verify API accepts and validates fee field correctly

### T016: Form Validation Tests [P]
**File**: `/tests/unit/components/trades.test.ts`
**Description**: Create unit tests for form validation with fee field
**Dependencies**: T008
**Task**: Write tests to verify fee field validation works correctly

### T017: Component Integration Tests [P]
**File**: `/tests/integration/trades.test.ts`
**Description**: Create integration tests for the updated trade creation flow
**Dependencies**: T013
**Task**: Write tests to verify tab navigation and form submission work correctly

### T018: Visual Regression Tests [P]
**File**: `/tests/visual/trades.test.ts`
**Description**: Create visual regression tests for layout consistency
**Dependencies**: T013
**Task**: Write tests to verify visual consistency across different screen sizes

## Polish and Documentation Tasks

### T019: TypeScript Type Updates
**File**: `/types/trade.ts`
**Description**: Update TypeScript interfaces to include fee field
**Dependencies**: T004
**Task**: Add fee field to Trade interface and related types

### T020: Error Message Updates
**File**: `/components/trades/add-trade-modal.tsx`
**Description**: Update error messages to include fee field validation
**Dependencies**: T008
**Task**: Add user-friendly error messages for fee field validation

### T021: Accessibility Verification
**File**: `/components/trades/add-trade-modal.tsx`
**Description**: Ensure all changes maintain accessibility standards
**Dependencies**: T013
**Task**: Verify ARIA labels, keyboard navigation, and screen reader compatibility

### T022: Performance Optimization
**File**: `/components/trades/add-trade-modal.tsx`
**Description**: Optimize component performance after restructuring
**Dependencies**: T013
**Task**: Check for and resolve any performance issues introduced by changes

## Final Testing Tasks

### T023: End-to-End Testing
**File**: `/tests/e2e/trades.test.ts`
**Description**: Create E2E tests for complete trade creation workflow
**Dependencies**: T022
**Task**: Write comprehensive E2E tests covering all tabs and validation

### T024: Manual Testing Verification
**File**: `/specs/002-move-entry-and/quickstart.md`
**Description**: Execute manual testing steps from quickstart guide
**Dependencies**: T023
**Task**: Follow quickstart manual testing steps to verify all requirements are met

### T025: Documentation Updates
**File**: `/docs/` (if applicable)
**Description**: Update any documentation affected by the changes
**Dependencies**: T024
**Task**: Update user guides or API documentation to reflect new trade entry flow

---

## Parallel Execution Groups

### Group 1: Backend Preparation (can run in parallel)
```bash
# Tasks T001-T004
Task "Database schema migration"
Task "Database migration generation"
Task "API schema updates"
Task "Backend service updates"
```

### Group 2: Testing Setup (can run in parallel)
```bash
# Tasks T014-T018
Task "Database migration tests"
Task "API contract tests"
Task "Form validation tests"
Task "Component integration tests"
Task "Visual regression tests"
```

### Group 3: Polish Tasks (can run in parallel)
```bash
# Tasks T019-T022
Task "TypeScript type updates"
Task "Error message updates"
Task "Accessibility verification"
Task "Performance optimization"
```

---

## Task Dependencies Summary

- **Critical Path**: T001 → T002 → T003 → T004 → T005 → T006 → T007 → T008 → T009 → T010 → T011 → T012 → T013 → T023 → T024 → T025
- **Testing Tasks**: Can run in parallel after their dependencies are complete
- **Visual Tasks**: T010-T013 must run sequentially after form structure is complete
- **Final Tasks**: T023-T025 must run last to verify complete functionality

**Total Estimated Tasks**: 25
**Parallel Execution Groups**: 3 groups with 4-5 tasks each
**Critical Path Length**: 16 tasks sequential