import { Suspense } from "react";
import LoginForm from "./login-form.tsx";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

/**
 * Login Page
 *
 * Provides OAuth login with Google and Facebook via Supabase Auth.
 *
 * Features:
 * - OAuth with Google and Facebook
 * - Loading states during redirect
 * - Error handling from OAuth failures
 * - Responsive design
 *
 * Flow:
 * 1. User clicks "Continue with Google/Facebook"
 * 2. Redirects to OAuth provider
 * 3. After auth, provider redirects to /auth/callback
 * 4. Callback handler sets session and redirects to /trackers
 */
export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Suspense fallback={<LoginPageSkeleton />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}

function LoginPageSkeleton() {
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
        </div>
      </CardContent>
    </Card>
  );
}

