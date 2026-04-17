/**
 * OpenAI Structured Output Schema for Digest Generation
 *
 * This JSON Schema defines the expected output format for the AI model when
 * generating news digests with clustered key developments. It MUST align 1:1
 * with the Zod DigestResponseSchema in src/contracts/digest.ts to ensure all
 * model outputs validate at runtime.
 *
 * Architecture: Development-centric briefs with intelligent source clustering
 * - AI identifies 3-7 key developments (not individual articles)
 * - Clusters related sources covering the same event/trend
 * - Generates unified summaries with multiple citation levels
 *
 * Key principles:
 * - strict: true for predictable, contract-first outputs
 * - All required fields explicitly marked
 * - Optional fields (summary, cacheKey, publishedAt, etc.) excluded from required arrays
 * - Array constraints (minItems, maxItems) match Zod validation rules
 *
 * Usage:
 * ```typescript
 * const completion = await openai.chat.completions.create({
 *   model: "gpt-4o-2024-08-06",
 *   messages: [...],
 *   response_format: {
 *     type: "json_schema",
 *     json_schema: BRIEF_STRUCTURED_OUTPUT_SCHEMA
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
export const BRIEF_STRUCTURED_OUTPUT_SCHEMA = {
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
       * Array of key developments in the digest
       * Each development may cluster multiple related sources
       * Must contain at least one development
       */
      developments: {
        type: "array" as const,
        description: "Array of key developments (clustered news events)",
        items: {
          type: "object" as const,
          properties: {
            /**
             * Unique identifier for the development
             * Must be deterministic based on content and sources
             */
            id: {
              type: "string" as const,
              description: "Unique development identifier",
            },

            /**
             * Development headline/title
             * Describes the development itself, not any single article
             * Should be concise and attention-grabbing
             */
            title: {
              type: "string" as const,
              description:
                "Development headline (describes the event, not an article)",
            },

            /**
             * Preview bullets for feed card display
             * Ultra-concise facts (max 15 words each)
             * Focus on: what, who, when
             * Array of 2-4 bullet points
             */
            bullets: {
              type: "array" as const,
              description:
                "Preview bullets for feed card (2-4 bullets, max 15 words each)",
              items: {
                type: "string" as const,
              },
              minItems: 2,
              maxItems: 4,
            },

            /**
             * Full summary bullets for detail page
             * Comprehensive coverage of the development
             * Include details from ALL clustered sources
             * Array of 3+ bullet points (1-2 sentences each)
             */
            fullSummary: {
              type: "array" as const,
              description:
                "Full summary bullets for detail page (3+ bullets, comprehensive)",
              items: {
                type: "string" as const,
              },
              minItems: 3,
            },

            /**
             * Why it matters bullets explaining significance/impact
             * Business/strategic implications
             * Synthesize perspectives from multiple sources
             * Array of 3+ bullet points
             */
            whyItMatters: {
              type: "array" as const,
              description:
                "Why it matters bullets (3+ bullets, significance/implications)",
              items: {
                type: "string" as const,
              },
              minItems: 3,
            },

            /**
             * Array of source citations
             * Include ALL sources that discuss this development (1-5+ sources)
             * More sources = higher confidence in clustering
             * Must include at least one source with valid URL
             */
            sources: {
              type: "array" as const,
              description:
                "Array of news sources (all sources covering this development)",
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
             * Number of sources for this development
             * Used for "Based on N sources" badge in UI
             * Must match the length of sources array
             */
            sourceCount: {
              type: "number" as const,
              description: "Number of sources (must equal sources.length)",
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

            /**
             * Importance tier (AI-generated impact assessment)
             * 3-tier system: high = must-read (max 1-2 per digest), medium = should-read, low = background/minor
             */
            importance: {
              type: "string" as const,
              description:
                "Impact tier: 'high' = must-read (max 1-2 per digest), 'medium' = should-read, 'low' = background/minor",
              enum: ["high", "medium", "low"],
            },

            /**
             * Decision-first card field: synthesized significance
             * 1-2 sentences combining key facts with business impact
             */
            significance: {
              type: "string" as const,
              description:
                "1-2 sentences synthesizing key facts + business impact for card display",
            },

            /**
             * Decision-first card field: action recommendation
             * 1 sentence stating what the reader should do
             */
            actionHint: {
              type: "string" as const,
              description:
                "1 sentence: what the reader should do about this development",
            },

            /**
             * Development detail page field: actionable items (2-4 role-attributed)
             * Each item should start with team/role prefix
             */
            actionItems: {
              type: "array" as const,
              description:
                "2-4 actionable items with role attribution (e.g., 'Engineering: Review API changes')",
              items: {
                type: "string" as const,
              },
              minItems: 1,
              maxItems: 4,
            },

            /**
             * Development detail page field: forward-looking outlook (1-3 signals)
             * What to watch, upcoming developments, or trends to monitor
             */
            outlook: {
              type: "array" as const,
              description: "1-3 forward-looking signals or trends to monitor",
              items: {
                type: "string" as const,
              },
              minItems: 1,
              maxItems: 3,
            },

            /**
             * Development detail page field: suggested follow-up questions (2-3)
             * Pre-generated questions with contextAnswerable flag
             */
            suggestedFollowUps: {
              type: "array" as const,
              description:
                "2-3 suggested follow-up questions with context-answerability flags",
              items: {
                type: "object" as const,
                properties: {
                  label: {
                    type: "string" as const,
                    description: "Question text for button display",
                  },
                  promptKey: {
                    type: "string" as const,
                    description: "Machine-readable key for tracking",
                  },
                  contextAnswerable: {
                    type: "boolean" as const,
                    description:
                      "True if answerable from context (1 credit), false if requires Deep Research (10 credits)",
                  },
                },
                required: ["label", "promptKey", "contextAnswerable"],
                additionalProperties: false,
              },
              maxItems: 3,
            },

            /**
             * Development detail page field: example free-form question
             * AI-generated example for free-form input placeholder
             */
            freeFormExample: {
              type: "string" as const,
              description:
                "Example question for free-form input placeholder (e.g., 'How does this affect mid-cap companies?')",
            },
          },
          required: [
            "id",
            "title",
            "bullets",
            "fullSummary",
            "whyItMatters",
            "sources",
            "sourceCount",
            "importance",
            "significance",
            "actionHint",
          ],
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
       * Structured executive summary with 4 decision-first fields
       * Provides high-level overview of digest with actionable insights
       */
      summary: {
        type: "object" as const,
        description:
          "Structured executive summary with 4 decision-first fields",
        properties: {
          bottomLine: {
            type: "string" as const,
            description:
              "1-2 sentences. Single most important takeaway (BLUF). If the reader reads nothing else.",
          },
          whyItMatters: {
            type: "string" as const,
            description:
              "1-2 sentences. Business/strategic implications for the reader's organization.",
          },
          actionNeeded: {
            type: "string" as const,
            description:
              "1 sentence. Specific next steps. Name teams, functions, or roles.",
          },
          whatToWatch: {
            type: "string" as const,
            description:
              "1 sentence. Forward-looking signals, deadlines, or decisions to monitor.",
          },
        },
        required: ["bottomLine", "whyItMatters", "actionNeeded", "whatToWatch"],
        additionalProperties: false,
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
    required: [
      "id",
      "developments",
      "generatedAt",
      "topics",
      "locale",
      "timeframe",
      "summary",
    ],
    additionalProperties: false,
  },
} as const;

/**
 * Type for the schema (useful for TypeScript inference)
 */
export type BriefStructuredOutputSchema = typeof BRIEF_STRUCTURED_OUTPUT_SCHEMA;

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
 *    - Empty or wrong-sized arrays:
 *      - bullets: must have 2-4 items
 *      - fullSummary: must have 3+ items
 *      - whyItMatters: must have 3+ items
 *      - sources: must have 1+ items
 *    - sourceCount mismatch: must equal sources.length
 *    - Invalid URLs (sources.url, imageUrl must be valid URIs)
 *    - Invalid dates (generatedAt, publishedAt must be ISO 8601)
 *    - Invalid country code (must be 2-letter uppercase)
 *    - Extra/missing fields (strict mode rejects unknown keys)
 *
 * 4. Testing alignment:
 *    - Generate sample output with model
 *    - Validate with both JSON Schema (pre-flight) and Zod (post-flight)
 *    - If validation fails, schema alignment is broken
 *
 * 5. Source clustering validation:
 *    - Ensure sourceCount always equals sources.length
 *    - Verify AI properly clusters related articles
 *    - Check that development titles describe events, not individual articles
 */
