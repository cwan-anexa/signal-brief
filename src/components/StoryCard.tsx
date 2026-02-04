import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type DigestStory } from "@/contracts/digest";
import { cn } from "@/lib/utils";

interface StoryCardProps {
  story: DigestStory;
  className?: string;
  asLink?: boolean;
}

export function StoryCard({ story, className, asLink = true }: StoryCardProps) {
  const publishedDate = story.publishedAt ? new Date(story.publishedAt) : new Date();
  const timeAgo = getTimeAgo(publishedDate);

  const cardContent = (
    <Card className="h-full">
      {story.imageUrl && (
        <div className="relative h-48 w-full overflow-hidden rounded-t-xl">
          <img
            src={story.imageUrl}
            alt={story.title}
            className="h-full w-full object-cover"
          />
        </div>
      )}
      <CardHeader>
        <CardTitle className="line-clamp-2">{story.title}</CardTitle>
        <CardDescription className="flex items-center justify-between">
          <span>{story.sources[0]?.publisher ?? "Unknown Source"}</span>
          <span className="text-xs">{timeAgo}</span>
        </CardDescription>
      </CardHeader>
      {story.summary && story.summary.length > 0 && (
        <CardContent>
          <p className="line-clamp-3 text-sm text-muted-foreground">{story.summary[0]}</p>
        </CardContent>
      )}
      {story.topics && story.topics.length > 0 && (
        <CardContent className="pt-0">
          <div className="flex flex-wrap gap-2">
            {story.topics.map((topic) => (
              <span
                key={topic}
                className="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary"
              >
                {topic}
              </span>
            ))}
          </div>
        </CardContent>
      )}
    </Card>
  );

  if (asLink) {
    return (
      <Link
        href={`/story/${story.id}`}
        className={cn("block transition-opacity hover:opacity-80", className)}
      >
        {cardContent}
      </Link>
    );
  }

  return <div className={cn("block", className)}>{cardContent}</div>;
}

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}
