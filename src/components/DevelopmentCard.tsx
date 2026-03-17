import Link from "next/link";
import Image from "next/image";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { type KeyDevelopment } from "@/contracts/digest";
import { cn } from "@/lib/utils";

interface DevelopmentCardProps {
  development: KeyDevelopment;
  digestId?: string;
  className?: string;
  asLink?: boolean;
}

export function DevelopmentCard({
  development,
  digestId,
  className,
  asLink = true,
}: DevelopmentCardProps) {
  const publishedDate = development.publishedAt
    ? new Date(development.publishedAt)
    : new Date();
  const timeAgo = getTimeAgo(publishedDate);

  const cardContent = (
    <Card className="h-full">
      {development.imageUrl && (
        <div className="relative h-48 w-full overflow-hidden rounded-t-xl">
          <Image
            src={development.imageUrl}
            alt={development.title || "Development image"}
            width={800}
            height={400}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
      )}
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="line-clamp-2 flex-1">
            {development.title}
          </CardTitle>
          {development.sourceCount > 1 && (
            <Badge variant="secondary" className="shrink-0 text-xs">
              {development.sourceCount} sources
            </Badge>
          )}
        </div>
        <CardDescription className="flex items-center justify-between">
          <span>{development.sources[0]?.publisher ?? "Unknown Source"}</span>
          <span className="text-xs">{timeAgo}</span>
        </CardDescription>
      </CardHeader>
      {development.bullets && development.bullets.length > 0 && (
        <CardContent>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {development.bullets.map((bullet, idx) => (
              <li key={idx} className="line-clamp-1">
                • {bullet}
              </li>
            ))}
          </ul>
        </CardContent>
      )}
      {development.topics && development.topics.length > 0 && (
        <CardContent className="pt-0">
          <div className="flex flex-wrap gap-2">
            {development.topics.map((topic) => (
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
        href={`/signal/${development.id}${digestId ? `?digestId=${digestId}` : ""}`}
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
