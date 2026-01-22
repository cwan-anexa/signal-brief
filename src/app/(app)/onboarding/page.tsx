import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function OnboardingPage() {
  return (
    <div className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <Card className="border-0 shadow-lg">
          <CardHeader className="space-y-4 text-center">
            <CardTitle className="text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome to News Aggregator
            </CardTitle>
            <CardDescription className="text-base text-muted-foreground">
              Let's get you set up with personalized news digests.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-center text-sm text-muted-foreground">
              Onboarding flow coming soon...
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
