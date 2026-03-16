"use client";

import { useClerk, useSignIn, useSignUp } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import Link from "next/link";

export default function SignInSSOCallbackPage() {
  const clerk = useClerk();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const router = useRouter();
  const hasRun = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!clerk.loaded || !signIn || !signUp) return;
      if (hasRun.current) return;
      hasRun.current = true;

      try {
        if (signIn.status === "complete") {
          await signIn.finalize({
            navigate: async ({ decorateUrl }) => {
              const url = decorateUrl("/briefs");
              window.location.href = url.startsWith("http")
                ? url
                : window.location.origin + url;
            },
          });
          return;
        }

        if (signUp.isTransferable) {
          await signIn.create({ transfer: true });
          if ((signIn.status as string) === "complete") {
            await signIn.finalize({
              navigate: async ({ decorateUrl }) => {
                const url = decorateUrl("/briefs");
                window.location.href = url.startsWith("http")
                  ? url
                  : window.location.origin + url;
              },
            });
            return;
          }
          router.push("/sign-in");
          return;
        }

        if (signIn.isTransferable) {
          await signUp.create({ transfer: true });
          if ((signUp.status as string) === "complete") {
            await signUp.finalize({
              navigate: async ({ decorateUrl }) => {
                const url = decorateUrl("/onboarding");
                window.location.href = url.startsWith("http")
                  ? url
                  : window.location.origin + url;
              },
            });
            return;
          }
          router.push("/sign-up");
          return;
        }

        if (signIn.status === "needs_new_password") {
          // OAuth user with unverified email collision — auto-set a random password.
          // User can use "forgot password" later if they want email/password login.
          const randomPassword = crypto.randomUUID() + "Aa1!";
          const { error: pwError } =
            await signIn.resetPasswordEmailCode.submitPassword({
              password: randomPassword,
            });
          if (pwError) {
            setError("Failed to complete sign-in. Please try again.");
            return;
          }
          if ((signIn.status as string) === "complete") {
            await signIn.finalize({
              navigate: async ({ decorateUrl }) => {
                const url = decorateUrl("/briefs");
                window.location.href = url.startsWith("http")
                  ? url
                  : window.location.origin + url;
              },
            });
            return;
          }
        }

        if (signIn.status === "needs_second_factor") {
          router.push("/sign-in");
          return;
        }

        router.push("/sign-in");
      } catch {
        setError("Something went wrong. Please try signing in again.");
      }
    })();
  }, [clerk, signIn, signUp, router]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-sm text-destructive">{error}</p>
          <Link
            href="/sign-in"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        <span className="text-sm">Completing sign-in...</span>
      </div>
      <div id="clerk-captcha" />
    </div>
  );
}
