import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function StoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Note: In Next.js 15+, params is a Promise and should be awaited
  // For now, this is a placeholder that will work with the current structure
  const storyId = "loading";

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Story Details</CardTitle>
            <CardDescription>Story ID: {storyId}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold mb-2">Story Title</h2>
              <p className="text-muted-foreground">
                Full story content will appear here...
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-2">Sources</h3>
              <p className="text-sm text-muted-foreground">
                Source links will appear here...
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
