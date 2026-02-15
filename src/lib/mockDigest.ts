import { type TopicConfig } from "@/contracts/news";
import { type DigestResponse, type KeyDevelopment } from "@/contracts/digest";

/**
 * Module-level cache for generated digests
 * Key: digest ID, Value: DigestResponse object
 *
 * NOTE: This is a temporary in-memory cache for mock mode.
 * In production, digests would be stored in a database.
 */
const digestCache = new Map<string, DigestResponse>();

/**
 * Creates a deterministic hash from a string for consistent ID generation
 */
function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

/**
 * Generates a deterministic story ID based on topic and story index
 */
function generateStoryId(topic: TopicConfig, topicIndex: number, storyIndex: number): string {
  // Create a deterministic ID based on topic content and indices
  const topicHash = simpleHash(`${topic.topic}-${topic.locale}-${topic.timeframe}`);
  return `story-${topicHash}-${topicIndex}-${storyIndex}`;
}

/**
 * Generates a deterministic digest ID based on topics
 */
function generateDigestId(topics: TopicConfig[]): string {
  // Create a deterministic digest ID based on sorted topics
  const topicsKey = topics
    .map((t) => `${t.topic}-${t.locale}-${t.timeframe}`)
    .sort()
    .join("|");
  const hash = simpleHash(topicsKey);
  return `digest-${hash}`;
}

/**
 * Maps old locale format to new country code
 * Extracts the country code from locale strings like "en-US" → "US"
 */
function mapLocaleToCountry(locale: string): string {
  const parts = locale.split("-");
  return parts.length > 1 ? parts[1] : "US";
}

/**
 * Maps old timeframe to new timeframe format
 */
function mapTimeframe(timeframe: string): "today" | "24h" | "7d" {
  if (timeframe === "1h" || timeframe === "6h") return "24h";
  if (timeframe === "24h") return "24h";
  if (timeframe === "7d") return "7d";
  if (timeframe === "30d") return "7d";
  return "24h";
}

/**
 * Generates a mock digest for development/testing purposes.
 * Returns DigestResponse format directly (no transformation needed).
 *
 * Story IDs are deterministic based on topics, so the same topics
 * will always generate the same story IDs, enabling proper lookup.
 */
export function generateMockDigest(topics: TopicConfig[]): DigestResponse {
  const now = new Date().toISOString();
  const digestId = generateDigestId(topics);

  // Extract locale and timeframe from first topic (all topics should have same locale/timeframe)
  const firstTopic = topics[0];
  const country = mapLocaleToCountry(firstTopic.locale);
  const timeframe = mapTimeframe(firstTopic.timeframe);

  // Generate mock developments based on topics in KeyDevelopment format
  const developments: KeyDevelopment[] = topics.flatMap((topic, topicIndex) => {
    // Deterministic development count: 2-4 developments per topic based on topic hash
    const topicHash = simpleHash(`${topic.topic}-${topic.locale}-${topic.timeframe}`);
    const developmentCount = 2 + (topicHash % 3); // Always 2, 3, or 4 developments

    return Array.from({ length: developmentCount }, (_, developmentIndex) => {
      const developmentId = generateStoryId(topic, topicIndex, developmentIndex);

      // Deterministic published time based on development hash
      const developmentHash = simpleHash(developmentId);
      const publishedHoursAgo = developmentHash % 24; // 0-23 hours ago
      const publishedAt = new Date(Date.now() - publishedHoursAgo * 60 * 60 * 1000).toISOString();

      // Generate deterministic sources (2-4 sources per development)
      const sourceCount = 2 + (developmentHash % 3); // 2, 3, or 4 sources
      const sources = Array.from({ length: sourceCount }, (_, sourceIndex) => ({
        url: `https://example.com/news/${developmentId}/source-${sourceIndex + 1}`,
        publisher: `News Source ${sourceIndex + 1}`,
      }));

      // Deterministic "why it matters" text based on development hash
      const whyItMattersOptions = [
        `This development matters because it represents a significant shift in ${topic.topic} that could impact your daily life and decision-making.`,
        `Understanding this ${topic.topic} development is crucial as it reflects broader trends and changes that may affect your interests and priorities.`,
        `This development in ${topic.topic} is noteworthy because it highlights important shifts in the landscape that deserve your attention.`,
        `This development is relevant to you because it connects to key themes in ${topic.topic} that align with your interests and concerns.`,
      ];
      const whyItMatters = whyItMattersOptions.map((option, idx) =>
        option.replace("${topic.topic}", topic.topic)
      ).slice(0, 3);

      const bullets = [
        `Breaking update in ${topic.topic}`,
        `Key stakeholders respond to changes`,
      ];

      const fullSummary = [
        `This is a comprehensive summary of the latest development in ${topic.topic}.`,
        `The development covers important shifts and key insights relevant to your interests.`,
        `Multiple sources confirm this represents a significant change in the landscape.`,
      ];

      return {
        id: developmentId,
        title: `${topic.topic} Development ${developmentIndex + 1}: Key Update`,
        bullets,
        fullSummary,
        whyItMatters,
        sources,
        sourceCount,
        publishedAt,
        imageUrl: `https://picsum.photos/seed/${developmentId}/800/400`,
        topics: [topic.topic],
      };
    });
  });

  const digest: DigestResponse = {
    id: digestId,
    generatedAt: now,
    topics: topics.map((t) => t.topic),
    geographicFocus: country,
    timeframe,
    developments,
    summary: `Your personalized digest covering ${topics.length} topic${topics.length > 1 ? "s" : ""} with ${developments.length} developments.`,
  };

  // Cache the digest for later retrieval
  digestCache.set(digestId, digest);

  return digest;
}

/**
 * Fetches a digest by ID from the cache.
 * Returns undefined if the digest is not found.
 *
 * NOTE: This is a temporary mock implementation.
 * In production, this would query a database.
 */
export function getDigestById(digestId: string): DigestResponse | undefined {
  return digestCache.get(digestId);
}

/**
 * Finds a development by ID from a digest.
 * Returns undefined if the development is not found.
 */
export function findDevelopmentById(digest: DigestResponse, developmentId: string): KeyDevelopment | undefined {
  return digest.developments.find((development) => development.id === developmentId);
}
