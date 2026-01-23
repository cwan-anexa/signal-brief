import { type Digest, type TopicConfig } from "@/contracts/news";

/**
 * Generates a mock digest for development/testing purposes.
 * The digest matches the DigestSchema from src/contracts/news.ts.
 */
export function generateMockDigest(topics: TopicConfig[]): Digest {
  const now = new Date().toISOString();
  const digestId = `digest-${Date.now()}`;

  // Generate mock stories based on topics
  const stories = topics.flatMap((topic, topicIndex) => {
    const storyCount = 2 + Math.floor(Math.random() * 3); // 2-4 stories per topic
    return Array.from({ length: storyCount }, (_, storyIndex) => {
      const storyId = `story-${topicIndex}-${storyIndex}-${Date.now()}-${Math.random().toString(36).substring(7)}`;
      const publishedHoursAgo = Math.floor(Math.random() * 24);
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
