import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function EmptyState() {
  return (
    <div className="mb-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Your Feed</h1>
        <p className="mt-2 text-muted-foreground">
          Personalized news digests tailored to your interests
        </p>
      </div>

      <Card className="border-muted">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <p className="mb-4 text-sm text-muted-foreground">
            No trackers found. Create your first tracker to get started with personalized news digests.
          </p>
          <Button asChild>
            <Link href="/tracker/create">Create Your First Tracker</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
