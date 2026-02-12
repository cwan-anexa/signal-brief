import { Suspense } from "react";
import SignupForm from "./signup-form";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

/**
 * Signup Page
 *
 * Provides user registration with email/password and OAuth.
 *
 * Features:
 * - Email/password signup with password strength indicator
 * - OAuth with Google and Facebook
 * - Profile auto-creation via database trigger (free tier defaults)
 * - Loading states during registration
 * - Error handling
 *
 * Flow:
 * 1. User enters email/password or clicks OAuth
 * 2. Supabase Auth creates user account
 * 3. Database trigger creates profile with free tier defaults
 * 4. User redirected to /tracker/create to create first tracker
 */
export default function SignupPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Suspense fallback={<SignupPageSkeleton />}>
        <SignupForm />
      </Suspense>
    </div>
  );
}

function SignupPageSkeleton() {
  return (
    <Card className="w-full max-w-md border-border shadow-lg">
      <CardHeader className="space-y-1 text-center">
        <div className="h-8 bg-muted animate-pulse rounded" />
        <div className="h-5 bg-muted animate-pulse rounded" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="h-12 bg-muted animate-pulse rounded-lg" />
          <div className="h-12 bg-muted animate-pulse rounded-lg" />
          <div className="h-12 bg-muted animate-pulse rounded-lg" />
        </div>
      </CardContent>
    </Card>
  );
}
