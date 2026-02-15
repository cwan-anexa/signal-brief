# Watch Components

This directory contains reusable components for watch (tracker) creation and editing.

## Components

### WatchForm

Shared 5-field watch form component that supports 3 modes (onboarding, create, edit).

**Location**: `/src/components/watch/WatchForm.tsx`

**Purpose**: Universal form for configuring watch settings across all user journeys.

### BriefPreview

Live preview component showing how the brief will look based on current form inputs.

**Location**: `/src/components/watch/BriefPreview.tsx`

**Status**: Under development

---

## WatchForm Documentation

### Overview

Universal form component for creating and editing watches. Handles all three user flows:
1. **Onboarding**: First-time watch creation (minimal fields, no cadence)
2. **Create**: New watch creation (all fields, with cadence)
3. **Edit**: Existing watch modification (all fields, with cadence)

### Usage

```tsx
import { WatchForm, type WatchFormData } from "@/components/watch/WatchForm";
import type { SubscriptionTier } from "@/lib/tier/limits";

function CreateWatchPage() {
  const handleSubmit = async (data: WatchFormData) => {
    // POST /api/trackers
    console.log(data);
  };

  return (
    <WatchForm
      mode="create"
      profileDefaults={{
        industry: "Technology",
        role: "Executive",
        primaryMarket: "US",
      }}
      tierContext={{
        tier: "pro",
        dailySlotsUsed: 2,
        dailySlotsMax: 5,
        weeklySlotsUsed: 10,
        weeklySlotsMax: 20,
        creditsRemaining: 1000,
      }}
      onSubmit={handleSubmit}
      submitLabel="Create Watch"
      showTitleField={true}
      showBriefPreview={true}
      showCadencePicker={true}
    />
  );
}
```

### Props Interface

```typescript
interface WatchFormProps {
  mode: "onboarding" | "create" | "edit";

  // Pre-fill form with existing data (edit mode)
  initialValues?: {
    title?: string;
    watchFor?: string;
    whyItMatters?: string;
    industry?: string | null;
    actionsFor?: string | null;
    geographicFocus?: string | null;
    cadence?: CadenceType;
  };

  // Pre-fill context fields from user profile
  profileDefaults?: {
    industry?: string | null;
    role?: string | null;
    primaryMarket?: string | null;
  };

  // Tier context for cadence picker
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

interface WatchFormData {
  title?: string;
  watchFor: string;
  whyItMatters: string;
  industry: string | null;
  actionsFor: string | null;
  geographicFocus: string | null;
  cadence?: CadenceType;
}
```

### Form Fields

#### 1. Title Field (conditional)
- **Visibility**: Only when `showTitleField={true}`
- **Component**: Input from shadcn
- **Label**: "Watch name"
- **Required**: No
- **Example**: "AI in Banking"

#### 2. What to Watch For (required)
- **Component**: Textarea
- **Validation**: Min 10, max 200 characters
- **Character counter**: Shows "X/200"
- **Placeholder**: "Track when major banks announce AI products that could disrupt advisory revenue"
- **data-testid**: `watch-for-textarea`

#### 3. Why It Matters to You (required)
- **Component**: Textarea
- **Validation**: Min 10, max 200 characters
- **Character counter**: Shows "X/200"
- **Placeholder**: "Important because advisory revenue is 40% of our business"
- **data-testid**: `why-it-matters-textarea`

#### 4. Context Section (grouped)
Container with `bg-muted/50 rounded-md p-4` styling and "CONTEXT" label.

**Industry Select**
- Pre-fills from `initialValues.industry` or `profileDefaults.industry`
- Options from `INDUSTRY_OPTIONS` (Technology, Finance, Healthcare, etc.)
- Helper text: "Pre-filled from your profile, can edit" (when pre-filled)

**Actions For Select**
- Pre-fills using role-based mapping
- Options from `getActionsForOptions(role)`
- Helper text: "Who should act on recommendations?"

**Geographic Focus Select**
- Pre-fills from `initialValues.geographicFocus` or `profileDefaults.primaryMarket`
- Options from `GEOGRAPHIC_FOCUS_OPTIONS`
- Grouped by: Global, Regions, Countries
- Helper text: "Where is this happening?"

#### 5. Cadence Picker (conditional)
- **Visibility**: Only when `showCadencePicker={true}` AND `tierContext` provided
- **Component**: CadencePicker
- **Default**: "manual"
- **Position**: Below context section, above brief preview

#### 6. Brief Preview (conditional)
- **Visibility**: When `showBriefPreview={true}` AND both required fields valid (>= 10 chars)
- **Component**: BriefPreview (placeholder for now)
- **Position**: Below form, above submit button

### Three Usage Modes

#### Mode 1: Onboarding
First-time watch creation during user onboarding.

```tsx
<WatchForm
  mode="onboarding"
  profileDefaults={profileDefaults}
  onSubmit={handleSubmit}
  submitLabel="Create My First Watch"
  showTitleField={false}      // No title needed
  showBriefPreview={true}     // Build confidence
  showCadencePicker={false}   // Defaults to manual
/>
```

**Characteristics**:
- No title field (system generates from watchFor)
- Shows brief preview to build trust
- No cadence picker (always manual)
- Pre-fills context from onboarding profile

#### Mode 2: Create
Creating additional watches after onboarding.

```tsx
<WatchForm
  mode="create"
  profileDefaults={profileDefaults}
  tierContext={tierContext}
  onSubmit={handleSubmit}
  submitLabel="Create Watch"
  showTitleField={true}       // User names watch
  showBriefPreview={true}     // Show preview
  showCadencePicker={true}    // Choose automation
/>
```

**Characteristics**:
- User can name watch
- Shows brief preview
- Cadence picker with tier enforcement
- Pre-fills context from profile

#### Mode 3: Edit
Modifying existing watch settings.

```tsx
<WatchForm
  mode="edit"
  initialValues={existingWatch}
  profileDefaults={profileDefaults}
  tierContext={tierContext}
  onSubmit={handleSubmit}
  submitLabel="Save Changes"
  showTitleField={true}       // Edit title
  showBriefPreview={false}    // No preview needed
  showCadencePicker={true}    // Change cadence
/>
```

**Characteristics**:
- All fields pre-filled from existing watch
- No preview (user already familiar)
- Can change all settings including cadence
- Submit updates existing watch

### Validation Rules

1. **Required Fields**: Both textareas must have >= 10 characters
2. **Character Limits**: 200 max for both textareas
3. **Submit State**: Button disabled until valid
4. **Error States**: Show on blur for touched invalid fields
5. **Loading State**: Shows "Saving..." during submission

### Styling Details

**Form Container**: `bg-card border border-border rounded-md p-6 space-y-6`

**Section Labels**: `text-sm font-medium text-foreground mb-1.5`

**Helper Text**: `text-xs text-muted-foreground mt-1`

**Character Counters**: `text-xs text-muted-foreground text-right mt-1`
- Turns red when > 200: `text-destructive`

**Context Section**: `bg-muted/50 rounded-md p-4 space-y-3`
- Label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3`

**Submit Button**: `Button variant="default" size="lg"` with full width

### data-testid Attributes

- `watch-form-loaded` - Root form element
- `watch-for-textarea` - Watch For textarea
- `why-it-matters-textarea` - Why It Matters textarea
- `submit-button` - Submit button

### Key Learning Concepts

#### 1. Mode-Based Rendering
Single component handles 3 distinct user flows through props:
- Conditional field visibility
- Different submit behaviors
- Context-aware defaults

#### 2. Profile Context Pre-filling
Reduces friction by leveraging existing user data:
- Industry from profile → Industry field
- Role from profile → Actions For options
- Primary market from profile → Geographic Focus

#### 3. Progressive Validation
- Real-time character counting
- Validation on blur (touched fields only)
- Submit disabled until valid
- No annoying red borders until user interaction

#### 4. Separation of Concerns
- Form handles UI and validation
- Parent handles submission and navigation
- CadencePicker handles tier logic
- BriefPreview handles AI preview

#### 5. Accessibility
- Semantic HTML labels
- Required field indicators (`*`)
- Helper text for context
- Loading states
- Error states

### Integration Examples

See `WatchForm.example.tsx` for complete examples of all three modes.

### Testing

Comprehensive test suite in `__tests__/WatchForm.test.tsx`:
- 23 passing tests
- Covers all three modes
- Tests validation, pre-filling, submission
- Tests conditional rendering
- Tests tier integration

---

## CadencePicker Documentation

### Location

`/src/components/watch/CadencePicker.tsx`

### Overview

Tier-aware cadence selection component for watches (daily/weekly/manual). Implements 5 distinct scenarios based on user subscription tier and slot availability.

### Usage

```tsx
import { CadencePicker } from "@/components/watch/CadencePicker";
import type { CadenceType } from "@/contracts/watch";
import type { SubscriptionTier } from "@/lib/tier/limits";

function MyComponent() {
  const [cadence, setCadence] = useState<CadenceType>("manual");

  return (
    <CadencePicker
      value={cadence}
      onChange={setCadence}
      tierContext={{
        tier: "starter",
        dailySlotsUsed: 0,
        dailySlotsMax: 1,
        weeklySlotsUsed: 2,
        weeklySlotsMax: 4,
      }}
    />
  );
}
```

## Props Interface

```typescript
interface CadencePickerProps {
  value: CadenceType; // Current selected cadence: "daily" | "weekly" | "manual"
  onChange: (cadence: CadenceType) => void; // Callback when selection changes
  tierContext: {
    tier: SubscriptionTier; // "free" | "starter" | "pro" | "business"
    dailySlotsUsed: number; // Current daily slots in use
    dailySlotsMax: number; // Maximum daily slots for tier
    weeklySlotsUsed: number; // Current weekly slots in use
    weeklySlotsMax: number; // Maximum weekly slots for tier
  };
}
```

## 5 Tier-Aware Scenarios

### Scenario 1: Free User
- **Condition**: `tier === "free"`
- **State**:
  - Daily: disabled with lock icon, text "Requires a paid plan"
  - Weekly: disabled with lock icon, text "Requires a paid plan"
  - Manual: pre-selected and available
- **Banner**: Upgrade prompt with link to `/pricing`
- **Message**: "Upgrade to Starter for 1 daily + 4 weekly automatic briefings. [See Plans →]"

### Scenario 2: Paid with Slots Available
- **Condition**: `dailySlotsUsed < dailySlotsMax` AND `weeklySlotsUsed < weeklySlotsMax`
- **State**:
  - Daily: selectable, shows "X of Y used"
  - Weekly: selectable, shows "X of Y used"
  - Manual: selectable
- **Banner**: None

### Scenario 3: Daily Full, Weekly Available
- **Condition**: `dailySlotsUsed >= dailySlotsMax` AND `weeklySlotsUsed < weeklySlotsMax`
- **State**:
  - Daily: disabled, shows "X of X" in destructive color
  - Weekly: selectable, shows "X of Y used"
  - Manual: selectable
- **Banner**: Guidance with link to `/trackers`
- **Message**: "All daily slots in use. Choose weekly or free up a slot. [Manage Watches]"

### Scenario 4: All Slots Full (Non-Business)
- **Condition**: All slots full, `tier !== "business"`
- **State**:
  - Daily: disabled, shows "X of X" in destructive color
  - Weekly: disabled, shows "X of X" in destructive color
  - Manual: only option available
- **Banner**: Guidance with links to `/trackers` and `/pricing`
- **Message**: "All slots in use. [Manage Watches] or [See Plans →]"

### Scenario 5: Business Tier at Max
- **Condition**: All slots full, `tier === "business"`
- **State**:
  - Daily: disabled, shows "X of X" in destructive color
  - Weekly: disabled, shows "X of X" in destructive color
  - Manual: only option available
- **Banner**: Guidance with link to `/trackers` only (no upgrade option)
- **Message**: "All slots in use. [Manage Watches]"

## Styling Details

### Selection States
- **Selected**: `border-primary bg-primary/5` with filled circle indicator
- **Available**: `border-border hover:border-primary/50`
- **Disabled**: `opacity-50 cursor-not-allowed`

### Typography
- **Section Label**: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2`
- **Option Title**: `font-medium`
- **Slot Count (Normal)**: `text-sm text-muted-foreground`
- **Slot Count (Full)**: `text-sm text-destructive font-medium`

### Banners
- **Upgrade Banner**: `bg-accent/5 border border-accent/20 rounded-lg p-3`
- **Guidance Banner**: `bg-muted border border-border rounded-lg p-3`

### Icons
- **Lock Icon**: `Lock` from lucide-react, `h-4 w-4 text-muted-foreground`
- **Selected Indicator**: Filled circle `h-4 w-4 rounded-full bg-primary`

## data-testid Attributes

- `cadence-picker-loaded` - Root container
- `cadence-daily` - Daily option button
- `cadence-weekly` - Weekly option button
- `cadence-manual` - Manual option button
- `cadence-upgrade-banner` - Banner (when visible)

## Navigation Links

- `/pricing` - Tier comparison and upgrade page
- `/trackers` - User's tracker management page

## Visual Test Page

Test all 5 scenarios interactively:
```
http://localhost:3000/preview/test-cadence-picker
```

Or navigate to `/preview/test-cadence-picker` in development mode.

## Key Learning Concepts

### 1. Tier-Based UI Enforcement
The component demonstrates **client-side tier enforcement** through:
- Conditional rendering based on tier context
- Dynamic disabled states
- Contextual upgrade prompts
- Graceful degradation for free users

### 2. Progressive Disclosure
Information is revealed only when relevant:
- Upgrade prompts only for users who can upgrade
- Slot counts only for paid users
- Different banners for different scenarios

### 3. Accessibility
- Uses semantic HTML buttons
- Proper disabled states
- Clear visual feedback for selected state
- Descriptive text for screen readers

### 4. Reusability Pattern
The component accepts `tierContext` as a prop rather than fetching data internally:
- Keeps component pure and testable
- Allows parent to control data source
- Easy to mock for testing
- Clear separation of concerns

### 5. Design System Consistency
Follows established patterns from SlotAssignmentDialog:
- Same visual language for slot selection
- Consistent color usage for states
- Matching border and spacing styles
- Unified button-based selection UI

## Integration Notes

When integrating into a watch creation/editing flow:
1. Fetch user's tier from profile
2. Query automation slots to get current usage counts
3. Get tier limits from `TIER_LIMITS` constant
4. Pass all context to component
5. Handle `onChange` callback to update watch settings

Example integration:
```tsx
const limits = TIER_LIMITS[userTier];
const slotsQuery = await getAutomationSlotsCount(userId);

<CadencePicker
  value={watchSettings.cadence}
  onChange={(cadence) => setWatchSettings({ ...watchSettings, cadence })}
  tierContext={{
    tier: userTier,
    dailySlotsUsed: slotsQuery.daily,
    dailySlotsMax: limits.daily_slots,
    weeklySlotsUsed: slotsQuery.weekly,
    weeklySlotsMax: limits.weekly_slots,
  }}
/>
```
