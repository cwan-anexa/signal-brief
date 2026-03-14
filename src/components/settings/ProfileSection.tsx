"use client";

import { useEffect, useState } from "react";
import { Select } from "@/components/ui/select";
import {
  INDUSTRY_OPTIONS,
  ROLE_OPTIONS,
  COMPANY_SIZE_OPTIONS,
  type UserProfile,
  type Industry,
  type Role,
  type CompanySize,
} from "@/contracts/user-profile";
import { GEOGRAPHIC_FOCUS_OPTIONS } from "@/lib/onboarding/geographic-focus-options";

export function ProfileSection() {
  const [profile, setProfile] = useState<UserProfile>({
    industry: null,
    role: null,
    companySize: null,
    primaryMarket: null,
    hasCompletedOnboarding: false,
    firstBriefUsed: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load current profile on mount
  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetch("/api/profile");
        if (!response.ok) {
          throw new Error("Failed to load profile");
        }
        const data = await response.json();
        setProfile(data);
      } catch (err) {
        console.error("Failed to load profile:", err);
        setError("Failed to load profile settings");
      } finally {
        setIsLoading(false);
      }
    }

    loadProfile();
  }, []);

  // Auto-save on change
  const handleChange = async (
    field: keyof UserProfile,
    value: string | null
  ) => {
    setIsSaving(true);
    setError(null);

    // Optimistically update UI
    const updatedProfile = { ...profile, [field]: value };
    setProfile(updatedProfile);

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ [field]: value }),
      });

      if (!response.ok) {
        throw new Error("Failed to save profile");
      }

      const savedProfile = await response.json();
      setProfile(savedProfile);
    } catch (err) {
      console.error("Failed to save profile:", err);
      setError("Failed to save changes");
      // Revert optimistic update on error
      setProfile(profile);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <section
        data-testid="settings-profile-section"
        className="rounded-lg bg-card p-6 shadow-sm"
      >
        <h2 className="mb-4 text-xl font-semibold text-foreground">
          Profile Context
        </h2>
        <p className="text-sm text-muted-foreground">Loading profile settings...</p>
      </section>
    );
  }

  return (
    <section
      data-testid="settings-profile-section"
      className="rounded-lg bg-card p-6 shadow-sm"
    >
      <h2 className="mb-4 text-xl font-semibold text-foreground">
        Profile Context
      </h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Help us personalize your brief and Ask responses by providing
        context about your role and organization.
      </p>

      <div className="space-y-4">
        {/* Industry */}
        <div>
          <label
            htmlFor="industry"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Industry
          </label>
          <Select
            id="industry"
            data-testid="settings-profile-industry"
            value={profile.industry ?? ""}
            onChange={(e) =>
              handleChange(
                "industry",
                e.target.value ? (e.target.value as Industry) : null
              )
            }
            disabled={isSaving}
          >
            <option value="">Select industry...</option>
            {INDUSTRY_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </div>

        {/* Role */}
        <div>
          <label
            htmlFor="role"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Role
          </label>
          <Select
            id="role"
            data-testid="settings-profile-role"
            value={profile.role ?? ""}
            onChange={(e) =>
              handleChange("role", e.target.value ? (e.target.value as Role) : null)
            }
            disabled={isSaving}
          >
            <option value="">Select role...</option>
            {ROLE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </div>

        {/* Company Size */}
        <div>
          <label
            htmlFor="companySize"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Company Size
          </label>
          <Select
            id="companySize"
            data-testid="settings-profile-company-size"
            value={profile.companySize ?? ""}
            onChange={(e) =>
              handleChange(
                "companySize",
                e.target.value ? (e.target.value as CompanySize) : null
              )
            }
            disabled={isSaving}
          >
            <option value="">Select company size...</option>
            {COMPANY_SIZE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </div>

        {/* Primary Market */}
        <div>
          <label
            htmlFor="primaryMarket"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Primary Market
          </label>
          <Select
            id="primaryMarket"
            data-testid="settings-profile-primary-market"
            value={profile.primaryMarket ?? ""}
            onChange={(e) =>
              handleChange(
                "primaryMarket",
                e.target.value || null
              )
            }
            disabled={isSaving}
          >
            <option value="">Select market...</option>
            <optgroup label="Global">
              {GEOGRAPHIC_FOCUS_OPTIONS.filter((opt) => opt.group === "global").map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Regions">
              {GEOGRAPHIC_FOCUS_OPTIONS.filter((opt) => opt.group === "region").map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Countries">
              {GEOGRAPHIC_FOCUS_OPTIONS.filter((opt) => opt.group === "country").map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          </Select>
        </div>

        {/* Status indicators */}
        {isSaving && (
          <p className="text-sm text-muted-foreground">Saving...</p>
        )}
        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}
      </div>
    </section>
  );
}
