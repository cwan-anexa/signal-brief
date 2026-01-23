import { type Digest, type TopicConfig, type StoryCard } from "@/contracts/news";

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
 * Generates a mock digest for development/testing purposes.
 * The digest matches the DigestSchema from src/contracts/news.ts.
 * 
 * Story IDs are deterministic based on topics, so the same topics
 * will always generate the same story IDs, enabling proper lookup.
 */
export function generateMockDigest(topics: TopicConfig[]): Digest {
  const now = new Date().toISOString();
  const digestId = generateDigestId(topics);

  // Generate mock stories based on topics
  // Use deterministic story count based on topic hash for consistency
  const stories = topics.flatMap((topic, topicIndex) => {
    // Deterministic story count: 2-4 stories per topic based on topic hash
    const topicHash = simpleHash(`${topic.topic}-${topic.locale}-${topic.timeframe}`);
    const storyCount = 2 + (topicHash % 3); // Always 2, 3, or 4 stories
    
    return Array.from({ length: storyCount }, (_, storyIndex) => {
      const storyId = generateStoryId(topic, topicIndex, storyIndex);
      
      // Deterministic published time based on story hash
      const storyHash = simpleHash(storyId);
      const publishedHoursAgo = storyHash % 24; // 0-23 hours ago
      const publishedAt = new Date(Date.now() - publishedHoursAgo * 60 * 60 * 1000).toISOString();

      return {
        id: storyId,
        title: `${topic.topic} News Story ${storyIndex + 1}: Breaking Update`,
        summary: `This is a summary of the latest news about ${topic.topic}. The story covers important developments and key insights relevant to your interests.`,
        source: `News Source ${storyIndex + 1}`,
        url: `https://example.com/news/${storyId}`,
        publishedAt,
        imageUrl: `https://picsum.photos/seed/${storyId}/800/400`,
        topics: [topic.topic],
      };
    });
  });

  return {
    id: digestId,
    generatedAt: now,
    topics,
    stories,
    summary: `Your personalized digest covering ${topics.length} topic${topics.length > 1 ? "s" : ""} with ${stories.length} stories.`,
  };
}

/**
 * Finds a story by ID from a digest.
 * Returns undefined if the story is not found.
 */
export function findStoryById(digest: Digest, storyId: string): StoryCard | undefined {
  return digest.stories.find((story) => story.id === storyId);
}
