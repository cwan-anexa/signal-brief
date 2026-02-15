# WatchForm Component Implementation

## Overview

Implemented the shared WatchForm component for Plan A, Workstream A2. This is the most complex component in the watch creation/editing flow, supporting 3 distinct modes with different behaviors.

**Implementation Date**: 2026-02-14
**Milestone**: Plan A - Workstream A2
**Status**: ✅ Complete

## Files Created

### Primary Component
- **`src/components/watch/WatchForm.tsx`** (393 lines)
  - Universal form component supporting onboarding, create, and edit modes
  - 6 conditional sections based on props
  - Full TypeScript type safety
  - Comprehensive validation and state management

### Tests
- **`src/components/watch/__tests__/WatchForm.test.tsx`** (348 lines)
  - 23 passing tests covering all scenarios
  - Tests all three modes (onboarding, create, edit)
  - Tests validation, pre-filling, and submission
  - Tests conditional rendering and tier integration

### Documentation
- **`src/components/watch/WatchForm.example.tsx`** (165 lines)
  - 4 complete usage examples
  - Demonstrates all three modes
  - Includes free user scenario

- **`src/components/watch/README.md`** (updated)
  - Complete API documentation
  - Props interface
  - Form field specifications
  - Styling details
  - Integration examples

### Dependencies Installed
- **`@/components/ui/textarea`** (via shadcn)
  - Installed using `pnpm dlx shadcn@latest add textarea`

## Component Features

### 1. Three Usage Modes

| Mode | Title Field | Brief Preview | Cadence Picker | Use Case |
|------|-------------|---------------|----------------|----------|
| **onboarding** | ❌ No | ✅ Yes | ❌ No | First-time user creating initial watch |
| **create** | ✅ Yes | ✅ Yes | ✅ Yes | Existing user creating additional watch |
| **edit** | ✅ Yes | ❌ No | ✅ Yes | Modifying existing watch settings |

### 2. Form Fields

1. **Title** (conditional) - Watch name
2. **What to Watch For** (required) - 10-200 chars with counter
3. **Why It Matters** (required) - 10-200 chars with counter
4. **Context Section** (grouped):
   - Industry select (pre-filled from profile)
   - Actions For select (role-based options)
   - Geographic Focus select (grouped optgroups)
5. **Cadence Picker** (conditional) - Tier-aware automation
6. **Brief Preview** (conditional) - Live preview (placeholder)

### 3. Smart Pre-filling

The form intelligently pre-fills fields from two sources:

**initialValues** (edit mode):
```typescript
{
  title: "AI in Healthcare",
  watchFor: "Track when...",
  whyItMatters: "Important because...",
  industry: "Healthcare",
  actionsFor: "Analyst",
  geographicFocus: "US",
  cadence: "weekly"
}
```

**profileDefaults** (create/onboarding modes):
```typescript
{
  industry: "Technology",      // → Industry field
  role: "Executive",          // → Actions For options
  primaryMarket: "US"         // → Geographic Focus
}
```

### 4. Progressive Validation

- ✅ Character counters update in real-time
- ✅ Validation only shows errors after blur (touched fields)
- ✅ Submit button disabled until both required fields valid
- ✅ Red border only on invalid touched fields
- ✅ Loading state during submission

### 5. Tier Integration

When `showCadencePicker={true}` and `tierContext` provided:
- Embeds CadencePicker component
- Passes tier context for slot enforcement
- Includes cadence in form submission data
- Handles free users (manual only) and paid users (all options)

## Props Interface

```typescript
interface WatchFormProps {
  mode: "onboarding" | "create" | "edit";
  initialValues?: {
    title?: string;
    watchFor?: string;
    whyItMatters?: string;
    industry?: string | null;
    actionsFor?: string | null;
    geographicFocus?: string | null;
    cadence?: CadenceType;
  };
  profileDefaults?: {
    industry?: string | null;
    role?: string | null;
    primaryMarket?: string | null;
  };
  tierContext?: {
    tier: SubscriptionTier;
    dailySlotsUsed: number;
    dailySlotsMax: number;
    weeklySlotsUsed: number;
    weeklySlotsMax: number;
    creditsRemaining: number;
  };
  onSubmit: (data: WatchFormData) => Promise<void>;
  submitLabel: string;
  showTitleField: boolean;
  showBriefPreview: boolean;
  showCadencePicker: boolean;
}
```

## Integration Points

### Dependencies
- ✅ `@/contracts/watch` - CadenceType, WatchSettings
- ✅ `@/contracts/user-profile` - INDUSTRY_OPTIONS, Industry, Role
- ✅ `@/lib/tier/limits` - SubscriptionTier
- ✅ `@/lib/onboarding/actions-for-mapping` - getActionsForOptions()
- ✅ `@/lib/onboarding/geographic-focus-options` - GEOGRAPHIC_FOCUS_OPTIONS
- ✅ `@/components/watch/CadencePicker` - Tier-aware cadence selection
- ✅ `@/components/ui/input` - shadcn Input
- ✅ `@/components/ui/textarea` - shadcn Textarea (newly installed)
- ✅ `@/components/ui/select` - shadcn Select
- ✅ `@/components/ui/button` - shadcn Button

### Consumers (Future)
- 🔜 Onboarding flow (Step 2)
- 🔜 Create watch page
- 🔜 Edit watch page

## Test Coverage

**23 tests, 100% passing**

### Test Categories
1. **Rendering** (6 tests)
   - Required fields presence
   - Conditional field visibility
   - All three modes

2. **Pre-filling** (3 tests)
   - initialValues
   - profileDefaults
   - Role-based Actions For options

3. **Validation** (5 tests)
   - Character counting
   - Minimum length (10 chars)
   - Maximum length (200 chars)
   - Submit button state
   - Error display

4. **Submission** (4 tests)
   - Form data structure
   - Cadence inclusion
   - Loading states
   - Empty optional fields

5. **Integration** (5 tests)
   - CadencePicker integration
   - Brief preview conditional display
   - Geographic option grouping
   - Profile defaults helper text

## Styling System

Follows existing design system patterns:

- **Form container**: `bg-card border border-border rounded-md p-6 space-y-6`
- **Section labels**: `text-sm font-medium text-foreground mb-1.5`
- **Helper text**: `text-xs text-muted-foreground mt-1`
- **Context section**: `bg-muted/50 rounded-md p-4 space-y-3`
- **Submit button**: `Button variant="default" size="lg"` (full width)

## Key Design Decisions

### 1. Single Component vs. Multiple Components
**Decision**: Single component with mode prop
**Rationale**:
- Reduces code duplication (3 forms → 1 component)
- Ensures consistency across all flows
- Makes future changes easier (change once, applies everywhere)

### 2. Controlled vs. Uncontrolled Form
**Decision**: Controlled with React state
**Rationale**:
- Need real-time character counting
- Need conditional preview based on field values
- Need dynamic validation feedback

### 3. Client Component ("use client")
**Decision**: Client-side component
**Rationale**:
- Requires form state (useState)
- Real-time validation and character counting
- Event handlers with state updates

### 4. Validation Timing
**Decision**: Validate on blur, not on every keystroke
**Rationale**:
- Better UX (not annoying)
- Show errors only after user leaves field
- Character counter is enough feedback during typing

### 5. Optional Fields Handling
**Decision**: Send `null` for empty optional fields
**Rationale**:
- Consistent with database schema
- Distinguishes "not set" from empty string
- Aligns with WatchSettings contract

## Build Verification

✅ **TypeScript**: No type errors
✅ **Tests**: 23/23 passing
✅ **Build**: Production build succeeds
✅ **Lint**: No linting errors

## Next Steps

### Immediate (Plan A - Workstream A2)
1. ✅ ~~Create shared WatchForm component~~ (DONE)
2. 🔜 Implement onboarding flow Step 2 using WatchForm
3. 🔜 Implement create watch page using WatchForm
4. 🔜 Implement edit watch page using WatchForm

### Future Enhancements
- BriefPreview component implementation (currently placeholder)
- Add debounced auto-save for edit mode
- Add unsaved changes warning
- Add form field focus management
- Add keyboard shortcuts (Cmd+Enter to submit)

## Example Usage

### Onboarding Mode
```tsx
<WatchForm
  mode="onboarding"
  profileDefaults={profileDefaults}
  onSubmit={handleSubmit}
  submitLabel="Create My First Watch"
  showTitleField={false}
  showBriefPreview={true}
  showCadencePicker={false}
/>
```

### Create Mode
```tsx
<WatchForm
  mode="create"
  profileDefaults={profileDefaults}
  tierContext={tierContext}
  onSubmit={handleSubmit}
  submitLabel="Create Watch"
  showTitleField={true}
  showBriefPreview={true}
  showCadencePicker={true}
/>
```

### Edit Mode
```tsx
<WatchForm
  mode="edit"
  initialValues={existingWatch}
  profileDefaults={profileDefaults}
  tierContext={tierContext}
  onSubmit={handleSubmit}
  submitLabel="Save Changes"
  showTitleField={true}
  showBriefPreview={false}
  showCadencePicker={true}
/>
```

## Success Criteria

All criteria met:

- ✅ Component renders correctly in all three modes
- ✅ All form fields present and functional
- ✅ Validation works (min/max length, required fields)
- ✅ Pre-filling from initialValues and profileDefaults
- ✅ CadencePicker integration with tierContext
- ✅ Character counters update in real-time
- ✅ Submit button state management
- ✅ Loading state during submission
- ✅ No TypeScript errors
- ✅ Comprehensive test coverage (23 tests)
- ✅ Follows existing component patterns
- ✅ Proper data-testid attributes for E2E testing
- ✅ Documentation complete

## Files Modified

- `src/components/watch/README.md` - Added WatchForm documentation

## Related Documentation

- `docs/design/ux/watch-cadence-design.md` - UX design for cadence
- `docs/design/ux/watch-editing-design.md` - UX design for editing
- `docs/design/ux/onboarding-page-design.md` - Onboarding flow
- `src/components/watch/README.md` - Component API docs
