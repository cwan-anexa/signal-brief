import { z } from "zod";

/**
 * User Profile Contract
 *
 * Defines profile context fields for Intelligence Assist personalization.
 * These fields help contextualize AI responses to the user's industry, role, and company size.
 */

// ============================================================================
// DROPDOWN OPTIONS
// ============================================================================

export const INDUSTRY_OPTIONS = [
  "Technology",
  "Finance",
  "Healthcare",
  "Manufacturing",
  "Retail",
  "Education",
  "Government",
  "Media",
  "Energy",
  "Other",
] as const;

export const ROLE_OPTIONS = [
  "Executive",
  "Manager",
  "Individual Contributor",
  "Analyst",
  "Consultant",
  "Engineer",
  "Designer",
  "Other",
] as const;

export const COMPANY_SIZE_OPTIONS = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1000+",
] as const;

// ============================================================================
// SCHEMAS
// ============================================================================

export const UserProfileSchema = z.object({
  industry: z.enum(INDUSTRY_OPTIONS).nullable(),
  role: z.enum(ROLE_OPTIONS).nullable(),
  companySize: z.enum(COMPANY_SIZE_OPTIONS).nullable(),
  primaryMarket: z.string().max(20).nullable(),
  hasCompletedOnboarding: z.boolean(),
  firstBriefUsed: z.boolean(),
});

export const UpdateUserProfileRequestSchema = z.object({
  industry: z.enum(INDUSTRY_OPTIONS).nullable().optional(),
  role: z.enum(ROLE_OPTIONS).nullable().optional(),
  companySize: z.enum(COMPANY_SIZE_OPTIONS).nullable().optional(),
  primaryMarket: z.string().max(20).nullable().optional(),
  hasCompletedOnboarding: z.boolean().optional(),
});

// ============================================================================
// TYPES
// ============================================================================

export type Industry = typeof INDUSTRY_OPTIONS[number];
export type Role = typeof ROLE_OPTIONS[number];
export type CompanySize = typeof COMPANY_SIZE_OPTIONS[number];

export type UserProfile = z.infer<typeof UserProfileSchema>;
export type UpdateUserProfileRequest = z.infer<typeof UpdateUserProfileRequestSchema>;
