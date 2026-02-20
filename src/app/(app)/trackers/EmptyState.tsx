import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function EmptyState() {
  return (
    <div className="mb-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">My Briefs</h1>
        <p className="mt-2 text-muted-foreground">
          Personalized intelligence briefs tailored to your interests
        </p>
      </div>

      <Card className="border-muted">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <p className="mb-4 text-sm text-muted-foreground">
            No briefs found. Create your first brief to get started with personalized intelligence.
          </p>
          <Button asChild>
            <Link href="/tracker/create">Create Your First Brief</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
