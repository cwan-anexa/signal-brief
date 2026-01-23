import { z } from "zod";

/**
 * Locale options for news sources
 */
export const LocaleSchema = z.enum([
  "en-US",
  "en-GB",
  "es-ES",
  "fr-FR",
  "de-DE",
  "it-IT",
  "pt-BR",
  "ja-JP",
  "zh-CN",
  "ko-KR",
]);

/**
 * Timeframe options for news aggregation
 */
export const TimeframeSchema = z.enum([
  "1h",
  "6h",
  "24h",
  "7d",
  "30d",
]);

/**
 * Topic configuration with locale and timeframe
 */
export const TopicConfigSchema = z.object({
  topic: z.string().min(1).max(50),
  locale: LocaleSchema,
  timeframe: TimeframeSchema,
});

/**
 * Digest request schema - validates user preferences for news aggregation
 */
export const DigestRequestSchema = z.object({
  topics: z
    .array(TopicConfigSchema)
    .min(1, "At least one topic is required")
    .max(10, "Maximum 10 topics allowed"),
});

/**
 * Source schema - represents a news source
 */
export const SourceSchema = z.object({
  name: z.string(),
  url: z.string().url(),
});

/**
 * Story card schema - represents a single news story
 */
export const StoryCardSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string().optional(),
  whyItMatters: z.string().optional(),
  source: z.string(), // Primary source (for backward compatibility)
  url: z.string().url(), // Primary source URL (for backward compatibility)
  sources: z.array(SourceSchema).optional(), // List of sources that generated the summary
  publishedAt: z.string().datetime(),
  imageUrl: z.string().url().optional(),
  topics: z.array(z.string()).optional(),
});

/**
 * Digest schema - represents a complete news digest
 */
export const DigestSchema = z.object({
  id: z.string(),
  generatedAt: z.string().datetime(),
  topics: z.array(TopicConfigSchema),
  stories: z.array(StoryCardSchema),
  summary: z.string().optional(),
});

// Type exports
export type Locale = z.infer<typeof LocaleSchema>;
export type Timeframe = z.infer<typeof TimeframeSchema>;
export type TopicConfig = z.infer<typeof TopicConfigSchema>;
export type DigestRequest = z.infer<typeof DigestRequestSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type StoryCard = z.infer<typeof StoryCardSchema>;
export type Digest = z.infer<typeof DigestSchema>;
