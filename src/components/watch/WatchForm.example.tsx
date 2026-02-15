/**
 * WatchForm Usage Examples
 *
 * This file demonstrates the three usage modes of WatchForm.
 * NOT FOR PRODUCTION - Just documentation/examples.
 */

import { WatchForm, type WatchFormData } from "./WatchForm";

// ============================================================================
// Example 1: Onboarding Mode
// ============================================================================

export function OnboardingWatchFormExample() {
  const handleSubmit = async (data: WatchFormData) => {
    console.log("Onboarding watch data:", data);
    // Create user's first watch
    // Navigate to trackers page
  };

  const profileDefaults = {
    industry: "Technology",
    role: "Executive",
    primaryMarket: "US",
  };

  return (
    <WatchForm
      mode="onboarding"
      profileDefaults={profileDefaults}
      onSubmit={handleSubmit}
      submitLabel="Create My First Watch"
      showTitleField={false} // No title in onboarding
      showBriefPreview={true} // Show preview to build confidence
      showCadencePicker={false} // No cadence in onboarding (defaults to manual)
    />
  );
}

// ============================================================================
// Example 2: Create Mode
// ============================================================================

export function CreateWatchFormExample() {
  const tierContext = {
    tier: "pro" as const,
    dailySlotsUsed: 2,
    dailySlotsMax: 5,
    weeklySlotsUsed: 10,
    weeklySlotsMax: 20,
    creditsRemaining: 1000,
  };

  const profileDefaults = {
    industry: "Finance",
    role: "Manager",
    primaryMarket: "US",
  };

  const handleSubmit = async (data: WatchFormData) => {
    console.log("Create watch data:", data);
    // POST /api/trackers with data
    // Redirect to /trackers
  };

  return (
    <WatchForm
      mode="create"
      profileDefaults={profileDefaults}
      tierContext={tierContext}
      onSubmit={handleSubmit}
      submitLabel="Create Watch"
      showTitleField={true} // User can name their watch
      showBriefPreview={true} // Show preview
      showCadencePicker={true} // Let user choose automation
    />
  );
}

// ============================================================================
// Example 3: Edit Mode
// ============================================================================

export function EditWatchFormExample() {
  const tierContext = {
    tier: "starter" as const,
    dailySlotsUsed: 1,
    dailySlotsMax: 1,
    weeklySlotsUsed: 3,
    weeklySlotsMax: 4,
    creditsRemaining: 250,
  };

  const profileDefaults = {
    industry: "Healthcare",
    role: "Analyst",
    primaryMarket: "GLOBAL",
  };

  const initialValues = {
    title: "AI in Healthcare",
    watchFor: "Track when major healthcare providers announce AI diagnostic tools",
    whyItMatters: "Important because our advisory practice focuses on healthtech",
    industry: "Healthcare",
    actionsFor: "Analyst",
    geographicFocus: "US",
    cadence: "weekly" as const,
  };

  const handleSubmit = async (data: WatchFormData) => {
    console.log("Edit watch data:", data);
    // PATCH /api/trackers/:id with data
    // Show success toast
  };

  return (
    <WatchForm
      mode="edit"
      initialValues={initialValues}
      profileDefaults={profileDefaults}
      tierContext={tierContext}
      onSubmit={handleSubmit}
      submitLabel="Save Changes"
      showTitleField={true} // User can edit title
      showBriefPreview={false} // No preview needed in edit mode
      showCadencePicker={true} // User can change cadence
    />
  );
}

// ============================================================================
// Example 4: Free User Creating Watch
// ============================================================================

export function FreeUserCreateExample() {
  const tierContext = {
    tier: "free" as const,
    dailySlotsUsed: 0,
    dailySlotsMax: 0,
    weeklySlotsUsed: 0,
    weeklySlotsMax: 0,
    creditsRemaining: 40, // Free tier lifetime credits
  };

  const handleSubmit = async (data: WatchFormData) => {
    console.log("Free user watch data:", data);
    // Create watch with manual cadence only
  };

  return (
    <WatchForm
      mode="create"
      tierContext={tierContext}
      onSubmit={handleSubmit}
      submitLabel="Create Watch"
      showTitleField={true}
      showBriefPreview={true}
      showCadencePicker={true} // Shows but only "manual" available + upgrade banner
    />
  );
}
