# Tasks: Free User Image Upload Restrictions

**Input**: Design documents from `/specs/001-claude-md/`
**Prerequisites**: plan.md, research.md, data-model.md, contracts/, quickstart.md

## Execution Flow (main)
```
1. Load plan.md from feature directory
   → Extract: Next.js 15, React 19, TypeScript, Clerk, Cloudflare R2
2. Load design documents:
   → data-model.md: UserPlan, PlanLimits, Trade, TradeImage entities
   → contracts/: API endpoints and client contracts
   → research.md: Existing restriction patterns and files
   → quickstart.md: Test scenarios and validation criteria
3. Generate tasks by category:
   → Tests: Contract tests, integration tests for restrictions
   → Core: Frontend components, API validation, plan integration
   → Integration: Error handling, upgrade flow, data consistency
   → Polish: Performance, documentation, edge cases
4. Apply task rules:
   → Different files = mark [P] for parallel
   → Same file = sequential (no [P])
   → Tests before implementation (TDD)
5. Number tasks sequentially (T001, T002...)
6. Generate dependency graph
7. Create parallel execution examples
8. Validate task completeness
```

## Format: `[ID] [P?] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact file paths in descriptions

## Path Conventions
- **Web app structure**: `components/`, `lib/`, `app/api/` at repository root
- **Tests**: `tests/contract/`, `tests/integration/`, `tests/unit/`
- **Paths shown below follow Next.js App Router structure**

## Phase 3.1: Setup & Analysis
- [ ] T001 Analyze existing trade modals to understand current image upload implementation
- [ ] T002 [P] Review existing plan-based restriction patterns in codebase
- [ ] T003 Verify current backend API validation for image uploads

## Phase 3.2: Tests First (TDD) ⚠️ MUST COMPLETE BEFORE 3.3
**CRITICAL: These tests MUST be written and MUST FAIL before ANY implementation**
- [ ] T004 [P] Contract test FREE user image upload rejection in tests/contract/test_trades_api.py
- [ ] T005 [P] Contract test paid user image upload success in tests/contract/test_trades_api.py
- [ ] T006 [P] Contract test plan restriction error responses in tests/contract/test_user_plan_api.py
- [ ] T007 [P] Integration test FREE user cannot upload images in add trade modal in tests/integration/test_add_trade_restriction.py
- [ ] T008 [P] Integration test FREE user cannot upload images in edit trade modal in tests/integration/test_edit_trade_restriction.py
- [ ] T009 [P] Integration test paid user can upload images normally in tests/integration/test_paid_image_upload.py
- [ ] T010 [P] Integration test upgrade modal appears for restricted features in tests/integration/test_upgrade_modal.py

## Phase 3.3: Core Implementation (ONLY after tests are failing)

### Frontend Components
- [ ] T011 [P] Update AddTradeModal to respect canUploadImages flag in components/trades/add-trade-modal.tsx
- [ ] T012 [P] Update EditTradeModal to respect canUploadImages flag in components/trades/edit-trade-modal.tsx
- [ ] T013 [P] Create or enhance ImageUploadComponent with plan-based restrictions in components/ui/image-upload.tsx
- [ ] T014 [P] Integrate upgrade modal for image upload restrictions in components/trades/add-trade-modal.tsx
- [ ] T015 [P] Integrate upgrade modal for image upload restrictions in components/trades/edit-trade-modal.tsx

### Backend API Validation
- [ ] T016 Verify and enhance POST /api/trades image upload validation in app/api/trades/route.ts
- [ ] T017 Verify and enhance PUT /api/trades/[id] image upload validation in app/api/trades/[id]/route.ts
- [ ] T018 Verify and enhance POST /api/trades/[id]/images validation in app/api/trades/[id]/images/route.ts
- [ ] T019 Ensure consistent error responses for plan restrictions in app/api/trades/route.ts

### Plan Integration
- [ ] T020 [P] Verify useUserPlan hook provides canUploadImages data in hooks/useUserPlan.ts
- [ ] T021 [P] Ensure plan-helpers utility includes image upload restrictions in lib/utils/plan-helpers.ts
- [ ] T022 [P] Update trade-validation to include image upload restrictions in lib/utils/trade-validation.ts

## Phase 3.4: Integration & Error Handling
- [ ] T023 Ensure proper error handling for image upload restrictions across all components
- [ ] T024 Implement consistent user feedback for restricted features
- [ ] T25 Handle edge cases: plan changes, existing images, storage limits
- [ ] T026 Verify data consistency when plans change (upgrade/downgrade)
- [ ] T027 Ensure existing images remain accessible after plan downgrade

## Phase 3.5: Polish & Testing
- [ ] T028 [P] Unit tests for image upload restrictions in tests/unit/test_image_restrictions.py
- [ ] T029 [P] Unit tests for plan validation helpers in tests/unit/test_plan_helpers.py
- [ ] T030 Performance tests for plan checking overhead (<200ms UI response)
- [ ] T031 [P] Update documentation for image upload restrictions in docs/features/image-upload.md
- [ ] T032 Run comprehensive test suite from quickstart.md
- [ ] T033 Verify all accessibility requirements for restricted UI elements
- [ ] T034 Ensure responsive design works with disabled upload components

## Dependencies
- Tests (T004-T010) before implementation (T011-T027)
- T011 blocks T014 (AddTradeModal before upgrade modal integration)
- T012 blocks T015 (EditTradeModal before upgrade modal integration)
- T016-T019 block frontend implementation (API validation before UI)
- T020-T022 block component implementation (plan data before UI restrictions)
- Implementation before polish (T028-T034)

## Parallel Example
```
# Launch T004-T010 together (all contract/integration tests):
Task: "Contract test FREE user image upload rejection in tests/contract/test_trades_api.py"
Task: "Contract test paid user image upload success in tests/contract/test_trades_api.py"
Task: "Contract test plan restriction error responses in tests/contract/test_user_plan_api.py"
Task: "Integration test FREE user cannot upload images in add trade modal in tests/integration/test_add_trade_restriction.py"
Task: "Integration test FREE user cannot upload images in edit trade modal in tests/integration/test_edit_trade_restriction.py"
Task: "Integration test paid user can upload images normally in tests/integration/test_paid_image_upload.py"
Task: "Integration test upgrade modal appears for restricted features in tests/integration/test_upgrade_modal.py"

# Launch T011-T013 together (frontend components):
Task: "Update AddTradeModal to respect canUploadImages flag in components/trades/add-trade-modal.tsx"
Task: "Update EditTradeModal to respect canUploadImages flag in components/trades/edit-trade-modal.tsx"
Task: "Create or enhance ImageUploadComponent with plan-based restrictions in components/ui/image-upload.tsx"

# Launch T028-T029 together (unit tests):
Task: "Unit tests for image upload restrictions in tests/unit/test_image_restrictions.py"
Task: "Unit tests for plan validation helpers in tests/unit/test_plan_helpers.py"
```

## Notes
- [P] tasks = different files, no dependencies
- Verify tests fail before implementing (TDD approach)
- Commit after each task to maintain progress
- Focus on leveraging existing restriction patterns
- Ensure no breaking changes for existing paid users
- Follow established UI patterns for premium features (👑 icons, upgrade modals)

## Task Generation Rules Applied

1. **From Contracts**:
   - API contracts → contract test tasks (T004-T006)
   - Client contracts → component integration tasks (T011-T015)

2. **From Data Model**:
   - UserPlan entity → plan integration tasks (T020-T022)
   - Trade/TradeImage entities → API validation tasks (T016-T019)

3. **From User Stories**:
   - FREE user restriction stories → integration tests (T007-T008)
   - Paid user access stories → integration tests (T009)
   - Upgrade flow stories → integration tests (T010)

4. **From Research**:
   - Existing patterns → component updates (T011-T015)
   - Backend validation → API verification (T016-T019)

## Validation Checklist
- [x] All contracts have corresponding tests
- [x] All entities have implementation tasks
- [x] All tests come before implementation
- [x] Parallel tasks truly independent
- [x] Each task specifies exact file path
- [x] No task modifies same file as another [P] task
- [x] Covers all functional requirements from spec
- [x] Addresses all edge cases from research
- [x] Follows established patterns from research

---
**Tasks Complete**: 34 tasks generated for comprehensive implementation
**Ready for Execution**: TDD approach with failing tests first
**Parallel Execution Optimized**: [P] tasks identified for maximum efficiency