import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type DigestResponse } from "@/contracts/digest";
import { ShareButton } from "@/components/ShareButton";

interface DigestHeaderProps {
  digest: DigestResponse;
}

export function DigestHeader({ digest }: DigestHeaderProps) {
  const generatedDate = new Date(digest.generatedAt);
  const formattedDate = generatedDate.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const formattedTime = generatedDate.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <div className="mb-8">
      <div className="mb-4">
        <h1 className="text-3xl font-bold tracking-tight">Your Feed</h1>
        <p className="mt-2 text-muted-foreground">
          Personalized news digests tailored to your interests
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="space-y-1.5">
              <CardTitle>Today&apos;s Digest</CardTitle>
              <CardDescription>
                Generated on {formattedDate} at {formattedTime}
              </CardDescription>
            </div>
            <ShareButton digestId={digest.id} storyCount={digest.developments.length} />
          </div>
        </CardHeader>
        <CardContent>
          {digest.summary && (
            <p className="mb-4 text-sm text-muted-foreground">{digest.summary}</p>
          )}
          <div className="flex flex-wrap gap-2">
            {digest.topics.map((topic, index) => (
              <span
                key={index}
                className="rounded-full bg-primary/10 px-3 py-1 text-sm text-primary"
              >
                {topic}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
