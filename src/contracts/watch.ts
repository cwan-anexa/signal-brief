import { z } from "zod";
import { INDUSTRY_OPTIONS } from "./user-profile";

/**
 * Watch Settings Contract
 *
 * Defines schemas for creating and configuring trackers (watches).
 * Includes validation for watch cadence, settings, and metadata.
 */

// ============================================================================
// DROPDOWN OPTIONS
// ============================================================================

export const CADENCE_OPTIONS = ["daily", "weekly", "manual"] as const;

// ============================================================================
// SCHEMAS
// ============================================================================

/**
 * Watch settings - core configuration for what to track and why
 */
export const WatchSettingsSchema = z.object({
  watchFor: z
    .string()
    .min(10, "Watch description must be at least 10 characters")
    .max(200, "Watch description must be less than 200 characters"),

  whyItMatters: z
    .string()
    .min(10, "Why it matters must be at least 10 characters")
    .max(200, "Why it matters must be less than 200 characters"),

  industry: z.enum(INDUSTRY_OPTIONS).nullable(),

  actionsFor: z
    .string()
    .max(100, "Actions for must be less than 100 characters")
    .nullable(),

  geographicFocus: z
    .string()
    .max(50, "Geographic focus must be less than 50 characters")
    .nullable(),
});

/**
 * Request schema for creating a new watch/tracker
 */
export const CreateWatchRequestSchema = z.object({
  settings: WatchSettingsSchema,

  cadence: z.enum(CADENCE_OPTIONS).default("manual"),

  template_type: z.string().default("custom"),
});

// ============================================================================
// TYPES
// ============================================================================

export type CadenceType = (typeof CADENCE_OPTIONS)[number];
export type WatchSettings = z.infer<typeof WatchSettingsSchema>;
export type CreateWatchRequest = z.infer<typeof CreateWatchRequestSchema>;
