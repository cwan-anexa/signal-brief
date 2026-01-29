/**
 * OpenAI Structured Output Schema for Digest Generation
 *
 * This JSON Schema defines the expected output format for the AI model when
 * generating news digests. It MUST align 1:1 with the Zod DigestResponseSchema
 * in src/contracts/digest.ts to ensure all model outputs validate at runtime.
 *
 * Key principles:
 * - strict: true for predictable, contract-first outputs
 * - All required fields explicitly marked
 * - Optional fields (summary, cacheKey, publishedAt, etc.) excluded from required arrays
 * - Array constraints (minItems) match Zod validation rules
 *
 * Usage:
 * ```typescript
 * const completion = await openai.chat.completions.create({
 *   model: "gpt-4o-2024-08-06",
 *   messages: [...],
 *   response_format: {
 *     type: "json_schema",
 *     json_schema: DIGEST_STRUCTURED_OUTPUT_SCHEMA
 *   }
 * });
 *
 * // Validate output with Zod
 * const validated = DigestResponseSchema.parse(
 *   JSON.parse(completion.choices[0].message.content)
 * );
 * ```
 *
 * Strict mode pitfalls to avoid:
 * - Don't use additionalProperties (handled automatically in strict mode)
 * - All object types must have explicit "required" arrays
 * - Optional fields should NOT be in "required" arrays
 * - Enum values must be strings (not numbers)
 * - Pattern regex must be valid JSON Schema format
 */

/**
 * JSON Schema for OpenAI Structured Outputs
 * Aligned with DigestResponseSchema from src/contracts/digest.ts
 */
export const DIGEST_STRUCTURED_OUTPUT_SCHEMA = {
  name: "digest_response",
  strict: true,
  schema: {
    type: "object" as const,
    properties: {
      /**
       * Unique identifier for the digest
       * Generated based on topic configuration hash
       */
      id: {
        type: "string" as const,
        description: "Unique digest identifier (hash of topic config)",
      },

      /**
       * Array of news stories in the digest
       * Must contain at least one story
       */
      stories: {
        type: "array" as const,
        description: "Array of news stories in the digest",
        items: {
          type: "object" as const,
          properties: {
            /**
             * Unique identifier for the story
             * Must be deterministic based on content
             */
            id: {
              type: "string" as const,
              description: "Unique story identifier",
            },

            /**
             * Story headline/title
             * Should be concise and attention-grabbing
             */
            title: {
              type: "string" as const,
              description: "Story headline",
            },

            /**
             * Summary bullets explaining what happened
             * Array of concise bullet points (1-2 sentences each)
             */
            summary: {
              type: "array" as const,
              description: "Summary bullets (what happened)",
              items: {
                type: "string" as const,
              },
              minItems: 1,
            },

            /**
             * Why it matters bullets explaining significance/impact
             * Array of concise bullet points focusing on implications
             */
            whyItMatters: {
              type: "array" as const,
              description: "Why it matters bullets (significance)",
              items: {
                type: "string" as const,
              },
              minItems: 1,
            },

            /**
             * Array of source citations
             * Must include at least one source with valid URL
             */
            sources: {
              type: "array" as const,
              description: "Array of news sources",
              items: {
                type: "object" as const,
                properties: {
                  /**
                   * Source URL (required)
                   * Must be a valid URL
                   */
                  url: {
                    type: "string" as const,
                    description: "Source URL",
                    format: "uri",
                  },

                  /**
                   * Article title (optional)
                   * Original article headline
                   */
                  title: {
                    type: "string" as const,
                    description: "Article title",
                  },

                  /**
                   * Publisher name (optional)
                   * News organization or website name
                   */
                  publisher: {
                    type: "string" as const,
                    description: "Publisher name",
                  },
                },
                required: ["url"],
                additionalProperties: false,
              },
              minItems: 1,
            },

            /**
             * Publication timestamp (optional)
             * ISO 8601 datetime string with milliseconds (e.g., "2025-01-28T10:00:00.000Z")
             * IMPORTANT: Must match JavaScript Date.prototype.toISOString() format
             */
            publishedAt: {
              type: "string" as const,
              description: "Publication date (ISO 8601 with milliseconds)",
              format: "date-time",
            },

            /**
             * Story image URL (optional)
             * Must be a valid URL if provided
             */
            imageUrl: {
              type: "string" as const,
              description: "Story image URL",
              format: "uri",
            },

            /**
             * Associated topics (optional)
             * Array of topic strings
             */
            topics: {
              type: "array" as const,
              description: "Associated topics",
              items: {
                type: "string" as const,
              },
            },
          },
          required: ["id", "title", "summary", "whyItMatters", "sources"],
          additionalProperties: false,
        },
        minItems: 1,
      },

      /**
       * Digest generation timestamp
       * ISO 8601 datetime string with milliseconds (e.g., "2025-01-28T12:00:00.000Z")
       * IMPORTANT: Must match JavaScript Date.prototype.toISOString() format
       */
      generatedAt: {
        type: "string" as const,
        description: "Generation timestamp (ISO 8601 with milliseconds)",
        format: "date-time",
      },

      /**
       * Topics included in this digest
       * Array of topic strings from user preferences
       */
      topics: {
        type: "array" as const,
        description: "Topics in digest",
        items: {
          type: "string" as const,
        },
        minItems: 1,
      },

      /**
       * User's locale preferences
       * Country is required (ISO 3166-1 alpha-2)
       */
      locale: {
        type: "object" as const,
        description: "User locale preferences",
        properties: {
          /**
           * Country code (required)
           * 2-letter ISO 3166-1 alpha-2 code (e.g., "US", "GB")
           */
          country: {
            type: "string" as const,
            description: "2-letter country code (ISO 3166-1 alpha-2)",
            pattern: "^[A-Z]{2}$",
            minLength: 2,
            maxLength: 2,
          },

          /**
           * Region/state (optional)
           * E.g., "California", "New South Wales"
           */
          region: {
            type: "string" as const,
            description: "Region or state",
          },

          /**
           * City (optional)
           * E.g., "San Francisco", "Sydney"
           */
          city: {
            type: "string" as const,
            description: "City name",
          },

          /**
           * Timezone (optional)
           * IANA timezone identifier (e.g., "America/Los_Angeles")
           */
          timezone: {
            type: "string" as const,
            description: "IANA timezone",
          },
        },
        required: ["country"],
        additionalProperties: false,
      },

      /**
       * Timeframe for news aggregation
       * Must be one of: "today", "24h", "7d"
       */
      timeframe: {
        type: "string" as const,
        description: "News timeframe",
        enum: ["today", "24h", "7d"],
      },

      /**
       * Optional digest-level summary
       * High-level overview of all stories
       */
      summary: {
        type: "string" as const,
        description: "Digest summary (optional)",
      },

      /**
       * Optional cache key
       * Used for caching digest results
       */
      cacheKey: {
        type: "string" as const,
        description: "Cache key (optional)",
      },
    },
    required: ["id", "stories", "generatedAt", "topics", "locale", "timeframe"],
    additionalProperties: false,
  },
} as const;

/**
 * Type for the schema (useful for TypeScript inference)
 */
export type DigestStructuredOutputSchema = typeof DIGEST_STRUCTURED_OUTPUT_SCHEMA;

/**
 * Notes on Zod validation after model generation:
 *
 * 1. Always validate model output with Zod before returning to client:
 *    ```typescript
 *    const modelOutput = JSON.parse(completion.choices[0].message.content);
 *    const validated = DigestResponseSchema.parse(modelOutput);
 *    ```
 *
 * 2. Handle validation errors gracefully:
 *    - Log the raw model output for debugging
 *    - Return SCHEMA_MISMATCH error to client
 *    - Consider fallback to mock data in development
 *
 * 3. Common validation failures:
 *    - Empty arrays (summary, whyItMatters, sources must have minItems: 1)
 *    - Invalid URLs (sources.url, imageUrl must be valid URIs)
 *    - Invalid dates (generatedAt, publishedAt must be ISO 8601)
 *    - Invalid country code (must be 2-letter uppercase)
 *    - Extra/missing fields (strict mode rejects unknown keys)
 *
 * 4. Testing alignment:
 *    - Generate sample output with model
 *    - Validate with both JSON Schema (pre-flight) and Zod (post-flight)
 *    - If validation fails, schema alignment is broken
 */
