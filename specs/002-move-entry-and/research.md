# Research: Trade Entry Order Tab UI Redesign

## Clarification Analysis

**Primary Uncertainty**: FR-002 needs clarification - whether stop loss and take profit fields should remain on the Order tab or move to a different tab.

**Research Finding**: Based on the current codebase structure in `/components/trades/add-trade-modal.tsx`:
- Current second tab is "Targets & SL"
- It contains stop loss configuration and take profit targets
- The user request specifically mentions moving "entry and quantity and date time" to the "sec tab" and renaming it to "order tab"
- This suggests the stop loss and take profit fields should remain on the same tab since it's being renamed, not split

**Decision**: Stop loss and take profit fields will remain on the Order tab alongside the moved entry/quantity/datetime fields.

## Technical Research

### Current Form Structure
**File**: `/components/trades/add-trade-modal.tsx`
- Tab 1: "Basic Info" - symbol, trade type, entry price, quantity, execution time
- Tab 2: "Targets & SL" - stop loss, take profit targets, manual closes
- Tab 3: "Playbook Rules" - trading strategy compliance
- Tab 4: "Psychology" - emotional tracking (premium)
- Tab 5: "Journal" - trade journaling with images

### UI Components Analysis
- **Tabs**: Using shadcn/ui Radix-based tabs component
- **Forms**: Number inputs with validation, date/time with timezone handling
- **Layout**: Grid-based layouts with responsive design
- **Styling**: Tailwind CSS with consistent spacing patterns

### Data Model Impact
**Existing Fields**:
- `entryPrice`: number with validation
- `quantity`: number with lot size validation
- `executionTime`: datetime with timezone conversion
- **New**: `fee`: number to be added to trade data

### Design Pattern Consistency
- Input widths: `w-full` for consistency
- Spacing: `space-y-4` for sections, `space-y-2` for form groups
- Dividers: `border-t` or custom separator components
- Validation: Existing patterns using Zod schemas

## Implementation Approach

**Tab Reorganization**:
1. Move entry price, quantity, execution time from Basic Info to Order tab
2. Rename "Targets & SL" to "Order"
3. Add fee field to Basic Info tab
4. Ensure all input fields use consistent width classes
5. Replace border colors with visual dividers
6. Maintain existing validation and timezone functionality

**Visual Improvements**:
- Consistent input field widths using `w-full` or grid system
- Proper spacing alignment between single and multiple input fields
- Clean section separators instead of colored borders
- Responsive layout maintenance

## Dependencies and Constraints

**Dependencies**:
- shadcn/ui components
- Existing trade form validation
- Date/time timezone handling
- Database schema for fee field

**Constraints**:
- Must maintain existing functionality
- Follow established UI patterns
- Preserve premium feature gating
- Maintain data integrity during migration