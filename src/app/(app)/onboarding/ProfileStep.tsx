"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  INDUSTRY_OPTIONS,
  ROLE_OPTIONS,
  COMPANY_SIZE_OPTIONS,
  type Industry,
  type Role,
  type CompanySize,
} from "@/contracts/user-profile";
import { GEOGRAPHIC_FOCUS_OPTIONS } from "@/lib/onboarding/geographic-focus-options";

// ============================================================================
// TYPES
// ============================================================================

export interface ProfileData {
  industry: Industry | null;
  role: Role | null;
  companySize: CompanySize | null;
  primaryMarket: string | null;
}

interface ProfileStepProps {
  initialValues: {
    industry: string | null;
    role: string | null;
    companySize: string | null;
    primaryMarket: string | null;
  };
  onContinue: (data: ProfileData) => void;
  onSkip: () => void;
}

// ============================================================================
// COMPONENT
// ============================================================================

export function ProfileStep({
  initialValues,
  onContinue,
  onSkip,
}: ProfileStepProps) {
  const [industry, setIndustry] = useState<string>(
    initialValues.industry || ""
  );
  const [role, setRole] = useState<string>(initialValues.role || "");
  const [companySize, setCompanySize] = useState<string>(
    initialValues.companySize || ""
  );
  const [primaryMarket, setPrimaryMarket] = useState<string>(
    initialValues.primaryMarket || ""
  );

  const handleContinue = () => {
    onContinue({
      industry: (industry || null) as Industry | null,
      role: (role || null) as Role | null,
      companySize: (companySize || null) as CompanySize | null,
      primaryMarket: primaryMarket || null,
    });
  };

  // Group geographic options by type
  const globalOptions = GEOGRAPHIC_FOCUS_OPTIONS.filter(
    (opt) => opt.group === "global"
  );
  const regionOptions = GEOGRAPHIC_FOCUS_OPTIONS.filter(
    (opt) => opt.group === "region"
  );
  const countryOptions = GEOGRAPHIC_FOCUS_OPTIONS.filter(
    (opt) => opt.group === "country"
  );

  return (
    <div data-testid="profile-step">
      {/* Section label */}
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
        YOUR PROFILE
      </div>

      {/* Description */}
      <p className="text-base text-muted-foreground leading-relaxed mb-8">
        Tell us about yourself so we can tailor your briefs to your business
        context.
      </p>

      {/* Form container */}
      <div className="bg-card border border-border rounded-md p-6 space-y-6">
        {/* Field grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Industry */}
          <div className="space-y-2">
            <Label htmlFor="industry">Industry</Label>
            <Select
              id="industry"
              data-testid="profile-industry"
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
          </div>

          {/* Role */}
          <div className="space-y-2">
            <Label htmlFor="role">Role</Label>
            <Select
              id="role"
              data-testid="profile-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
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
          <div className="space-y-2">
            <Label htmlFor="company-size">Company Size</Label>
            <Select
              id="company-size"
              data-testid="profile-company-size"
              value={companySize}
              onChange={(e) => setCompanySize(e.target.value)}
            >
              <option value="">Select size...</option>
              {COMPANY_SIZE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
          </div>

          {/* Primary Market */}
          <div className="space-y-2">
            <Label htmlFor="primary-market">Primary Market</Label>
            <Select
              id="primary-market"
              data-testid="profile-primary-market"
              value={primaryMarket}
              onChange={(e) => setPrimaryMarket(e.target.value)}
            >
              <option value="">Select market...</option>

              {/* Global tier */}
              <optgroup label="Global">
                {globalOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </optgroup>

              {/* Regional tier */}
              <optgroup label="Regions">
                {regionOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </optgroup>

              {/* Country tier */}
              <optgroup label="Countries">
                {countryOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </optgroup>
            </Select>
          </div>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex flex-col-reverse sm:flex-row items-center justify-between mt-8 gap-4">
        <Button
          variant="ghost"
          onClick={onSkip}
          data-testid="skip-button"
          className="w-full sm:w-auto"
        >
          Skip for now
        </Button>
        <Button
          variant="default"
          size="lg"
          onClick={handleContinue}
          data-testid="continue-button"
          className="w-full sm:w-auto"
        >
          Continue
          <ArrowRight className="ml-2" />
        </Button>
      </div>
    </div>
  );
}
