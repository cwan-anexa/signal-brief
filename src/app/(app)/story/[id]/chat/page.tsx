import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function StoryChatPage({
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
            <CardTitle className="text-2xl">Ask Questions</CardTitle>
            <CardDescription>
              Chat about story {storyId} - AI-powered Q&A coming soon
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">
                Chat interface will appear here...
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
