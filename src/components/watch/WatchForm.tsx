"use client";

/**
 * WatchForm Component
 *
 * Shared 5-field watch form component that supports 3 modes:
 * - onboarding: First-time setup
 * - create: Create new watch
 * - edit: Edit existing watch
 *
 * Handles tier-aware cadence selection, profile defaults, and validation.
 */

import * as React from "react";
import type { CadenceType } from "@/contracts/watch";
import type { SubscriptionTier } from "@/lib/tier/limits";
import type { Industry, Role } from "@/contracts/user-profile";
import type { ViolationCategory } from "@/contracts/content-validation";
import { INDUSTRY_OPTIONS } from "@/contracts/user-profile";
import { getActionsForOptions } from "@/lib/onboarding/actions-for-mapping";
import {
  GEOGRAPHIC_FOCUS_OPTIONS,
  type GeographicOption,
} from "@/lib/onboarding/geographic-focus-options";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { CadencePicker } from "@/components/watch/CadencePicker";
import { ContentPolicyGuidance } from "@/components/shared/ContentPolicyGuidance";
import { cn } from "@/lib/utils";

// ============================================================================
// TYPES
// ============================================================================

export interface WatchFormData {
  title?: string;
  watchFor: string;
  whyItMatters: string;
  industry: string | null;
  actionsFor: string | null;
  geographicFocus: string | null;
  cadence?: CadenceType;
}

export interface WatchFormProps {
  formId?: string;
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
  fieldErrors?: Record<string, ViolationCategory> | null;
}

// ============================================================================
// COMPONENT
// ============================================================================

export function WatchForm({
  formId,
  mode,
  initialValues = {},
  profileDefaults = {},
  tierContext,
  onSubmit,
  submitLabel,
  showTitleField,
  showBriefPreview,
  showCadencePicker,
  fieldErrors,
}: WatchFormProps) {
  // Form state
  const [title, setTitle] = React.useState(initialValues.title ?? "");
  const [watchFor, setWatchFor] = React.useState(initialValues.watchFor ?? "");
  const [whyItMatters, setWhyItMatters] = React.useState(
    initialValues.whyItMatters ?? "",
  );
  const [industry, setIndustry] = React.useState<string>(
    initialValues.industry ?? profileDefaults.industry ?? "",
  );
  const [actionsFor, setActionsFor] = React.useState<string>(
    initialValues.actionsFor ?? "",
  );
  const [geographicFocus, setGeographicFocus] = React.useState<string>(
    initialValues.geographicFocus ?? profileDefaults.primaryMarket ?? "",
  );
  const [cadence, setCadence] = React.useState<CadenceType>(
    initialValues.cadence ?? "manual",
  );

  // UI state
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [touchedFields, setTouchedFields] = React.useState<
    Record<string, boolean>
  >({});

  // Field-level error dismissal (cleared when user edits the field)
  const [dismissedErrors, setDismissedErrors] = React.useState<Set<string>>(
    new Set(),
  );

  // Reset dismissed set whenever new fieldErrors arrive from parent
  React.useEffect(() => {
    setDismissedErrors(new Set());
  }, [fieldErrors]);

  const getFieldError = (field: string): ViolationCategory | undefined => {
    if (dismissedErrors.has(field)) return undefined;
    return fieldErrors?.[field] ?? undefined;
  };

  const handleFieldChange =
    (field: string, setter: (v: string) => void) =>
    (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
      setter(e.target.value);
      if (fieldErrors?.[field]) {
        setDismissedErrors((prev) => new Set(prev).add(field));
      }
    };

  // Validation
  const isWatchForValid = watchFor.length >= 10;
  const isWhyItMattersValid = whyItMatters.length >= 10;
  const isFormValid = isWatchForValid && isWhyItMattersValid;

  // Actions For options based on role
  const actionsForOptions = React.useMemo(() => {
    return getActionsForOptions(profileDefaults.role ?? null);
  }, [profileDefaults.role]);

  // Group geographic options
  const geographicGroups = React.useMemo(() => {
    const groups = GEOGRAPHIC_FOCUS_OPTIONS.reduce(
      (acc, option) => {
        if (!acc[option.group]) {
          acc[option.group] = [];
        }
        acc[option.group].push(option);
        return acc;
      },
      {} as Record<string, GeographicOption[]>,
    );
    return groups;
  }, []);

  // Handle blur events
  const handleBlur = (field: string) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isFormValid || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    try {
      const formData: WatchFormData = {
        watchFor,
        whyItMatters,
        industry: industry || null,
        actionsFor: actionsFor || null,
        geographicFocus: geographicFocus || null,
      };

      if (showTitleField) {
        formData.title = title;
      }

      if (showCadencePicker) {
        formData.cadence = cadence;
      }

      await onSubmit(formData);
    } catch (error) {
      console.error("Form submission error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show brief preview when both required fields are valid
  const shouldShowBriefPreview =
    showBriefPreview && isWatchForValid && isWhyItMattersValid;

  return (
    <form
      id={formId}
      onSubmit={handleSubmit}
      className="bg-card border border-border rounded-md p-6 space-y-6"
      data-testid="watch-form-loaded"
    >
      {/* Title Field (conditional) */}
      {showTitleField && (
        <div className="space-y-1.5">
          <label
            htmlFor="title"
            className="text-sm font-medium text-foreground"
          >
            Brief name
          </label>
          <Input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., AI in Banking"
          />
        </div>
      )}

      {/* What to Watch For */}
      <div className="space-y-1.5">
        <label
          htmlFor="watchFor"
          className="text-sm font-medium text-foreground"
        >
          What to brief on <span className="text-destructive">*</span>
        </label>
        {(() => {
          const watchForError = getFieldError("watchFor");
          return (
            <>
              <Textarea
                id="watchFor"
                value={watchFor}
                onChange={handleFieldChange("watchFor", setWatchFor)}
                onBlur={() => handleBlur("watchFor")}
                placeholder="Track when major banks announce AI products that could disrupt advisory revenue"
                maxLength={200}
                rows={3}
                data-testid="watch-for-textarea"
                aria-invalid={!!watchForError || undefined}
                aria-describedby="watchFor-policy"
                className={cn(
                  touchedFields.watchFor &&
                    !isWatchForValid &&
                    "border-destructive focus-visible:ring-destructive/20",
                  watchForError &&
                    "border-destructive focus-visible:ring-destructive/20",
                )}
              />
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground mt-1">
                  Min 10 characters
                </p>
                <p
                  className={cn(
                    "text-xs text-muted-foreground text-right mt-1",
                    watchFor.length > 200 && "text-destructive",
                  )}
                >
                  {watchFor.length}/200
                </p>
              </div>
              <ContentPolicyGuidance
                variant={watchForError ? "error" : "guidance"}
                category={watchForError}
                id="watchFor-policy"
              />
            </>
          );
        })()}
      </div>

      {/* Why It Matters to You */}
      <div className="space-y-1.5">
        <label
          htmlFor="whyItMatters"
          className="text-sm font-medium text-foreground"
        >
          Why it matters to you <span className="text-destructive">*</span>
        </label>
        {(() => {
          const whyItMattersError = getFieldError("whyItMatters");
          return (
            <>
              <Textarea
                id="whyItMatters"
                value={whyItMatters}
                onChange={handleFieldChange("whyItMatters", setWhyItMatters)}
                onBlur={() => handleBlur("whyItMatters")}
                placeholder="Important because advisory revenue is 40% of our business"
                maxLength={200}
                rows={3}
                data-testid="why-it-matters-textarea"
                aria-invalid={!!whyItMattersError || undefined}
                aria-describedby="whyItMatters-policy"
                className={cn(
                  touchedFields.whyItMatters &&
                    !isWhyItMattersValid &&
                    "border-destructive focus-visible:ring-destructive/20",
                  whyItMattersError &&
                    "border-destructive focus-visible:ring-destructive/20",
                )}
              />
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground mt-1">
                  Min 10 characters
                </p>
                <p
                  className={cn(
                    "text-xs text-muted-foreground text-right mt-1",
                    whyItMatters.length > 200 && "text-destructive",
                  )}
                >
                  {whyItMatters.length}/200
                </p>
              </div>
              <ContentPolicyGuidance
                variant={whyItMattersError ? "error" : "guidance"}
                category={whyItMattersError}
                id="whyItMatters-policy"
              />
            </>
          );
        })()}
      </div>

      {/* Context Section */}
      <div className="bg-muted/50 rounded-md p-4 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Context
        </div>

        {/* Industry */}
        <div className="space-y-1.5">
          <label
            htmlFor="industry"
            className="text-sm font-medium text-foreground"
          >
            Industry
          </label>
          <Select
            id="industry"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
          >
            <option value="">Select industry...</option>
            {INDUSTRY_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
          {profileDefaults.industry && (
            <p className="text-xs text-muted-foreground mt-1">
              Pre-filled from your profile, can edit
            </p>
          )}
        </div>

        {/* Actions For */}
        <div className="space-y-1.5">
          <label
            htmlFor="actionsFor"
            className="text-sm font-medium text-foreground"
          >
            Actions for
          </label>
          <Select
            id="actionsFor"
            value={actionsFor}
            onChange={(e) => setActionsFor(e.target.value)}
          >
            <option value="">Select recipient...</option>
            {actionsForOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
          <p className="text-xs text-muted-foreground mt-1">
            Who should act on recommendations?
          </p>
        </div>

        {/* Geographic Focus */}
        <div className="space-y-1.5">
          <label
            htmlFor="geographicFocus"
            className="text-sm font-medium text-foreground"
          >
            Geographic focus
          </label>
          <Select
            id="geographicFocus"
            value={geographicFocus}
            onChange={(e) => setGeographicFocus(e.target.value)}
          >
            <option value="">Select location...</option>

            {/* Global Group */}
            {geographicGroups.global && (
              <optgroup label="Global">
                {geographicGroups.global.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </optgroup>
            )}

            {/* Region Group */}
            {geographicGroups.region && (
              <optgroup label="Regions">
                {geographicGroups.region.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </optgroup>
            )}

            {/* Country Group */}
            {geographicGroups.country && (
              <optgroup label="Countries">
                {geographicGroups.country.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </optgroup>
            )}
          </Select>
          <p className="text-xs text-muted-foreground mt-1">
            Where is this happening?
          </p>
        </div>
      </div>

      {/* Cadence Picker (conditional) */}
      {showCadencePicker && tierContext && (
        <CadencePicker
          value={cadence}
          onChange={setCadence}
          tierContext={tierContext}
        />
      )}

      {/* Brief Preview (conditional) */}
      {shouldShowBriefPreview && (
        <div className="border border-border rounded-md p-4">
          <div className="text-sm font-medium text-foreground mb-2">
            Brief Preview
          </div>
          <div className="text-sm text-muted-foreground">
            Preview will appear here once implemented
          </div>
        </div>
      )}

      {/* Submit Button */}
      <Button
        type="submit"
        variant="default"
        size="lg"
        disabled={!isFormValid || isSubmitting}
        className="w-full"
        data-testid="submit-button"
      >
        {isSubmitting ? "Saving..." : submitLabel}
      </Button>
    </form>
  );
}
