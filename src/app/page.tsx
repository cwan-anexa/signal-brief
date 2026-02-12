import Link from "next/link";
import { Header } from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex flex-1 items-center justify-center bg-background">
        <div className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <Card className="border-0 shadow-lg">
              <CardHeader className="space-y-4 text-center">
                <CardTitle className="text-4xl font-bold tracking-tight sm:text-5xl">
                  Stay Informed, Stay Ahead
                </CardTitle>
                <CardDescription className="text-lg text-muted-foreground">
                  Your personalized news aggregator that brings you the stories that matter most.
                  Get curated news digests and dive deeper with AI-powered Q&A.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center pt-6">
                <Button asChild size="lg" className="text-base">
                  <Link href="/tracker/create">Get Started</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
