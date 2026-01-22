import { Header } from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function OnboardingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex flex-1 items-center justify-center bg-background">
        <div className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl">
            <Card className="border-0 shadow-lg">
              <CardHeader className="space-y-4 text-center">
                <CardTitle className="text-3xl font-bold tracking-tight sm:text-4xl">
                  Stay Tuned
                </CardTitle>
                <CardDescription className="text-base text-muted-foreground">
                  We're working hard to bring you an amazing onboarding experience. 
                  Check back soon!
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Onboarding content will go here */}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
