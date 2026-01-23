import { type DigestRequest } from "@/contracts/news";
import { generateMockDigest } from "@/lib/mockDigest";
import { DigestHeader } from "@/components/DigestHeader";
import { StoryCard } from "@/components/StoryCard";

interface DigestViewProps {
  preferences: DigestRequest;
}

export function DigestView({ preferences }: DigestViewProps) {
  const digest = generateMockDigest(preferences.topics);

  return (
    <>
      <DigestHeader digest={digest} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {digest.stories.map((story) => (
          <StoryCard key={story.id} story={story} />
        ))}
      </div>
    </>
  );
}
