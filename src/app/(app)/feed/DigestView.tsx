import { type DigestResponse } from "@/contracts/digest";
import { DigestHeader } from "@/components/DigestHeader";
import { StoryCard } from "@/components/StoryCard";

interface DigestViewProps {
  digest: DigestResponse;
}

export function DigestView({ digest }: DigestViewProps) {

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
