"use client";

import { useState } from "react";
import { useSignUp } from "@clerk/nextjs";
import { useSearchParams, useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GoogleIcon } from "@/components/icons/GoogleIcon";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { routes } from "@/lib/routing";

type AuthStep = "start" | "verifying";

export default function SignUpPage() {
  const { signUp, errors, fetchStatus } = useSignUp();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [step, setStep] = useState<AuthStep>("start");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState("");

  const isSubmitting = fetchStatus === "fetching";

  const crossLinkHref = searchParams.get("redirect_url")
    ? routes.signInWithNext(searchParams.get("redirect_url")!)
    : routes.signIn();

  const errorMessage =
    localError ||
    errors?.global?.[0]?.longMessage ||
    errors?.fields?.emailAddress?.longMessage ||
    errors?.fields?.password?.longMessage ||
    errors?.fields?.code?.longMessage ||
    "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signUp) return;
    setLocalError("");

    const { error: createError } = await signUp.create({
      emailAddress: email,
    });
    if (createError) return;

    const { error: passwordError } = await signUp.password({ password });
    if (passwordError) return;

    if (signUp.status === "complete") {
      await signUp.finalize({
        navigate: () => router.push("/onboarding"),
      });
    } else {
      // Email verification needed
      setStep("verifying");
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signUp) return;
    setLocalError("");

    const { error: verifyError } = await signUp.verifications.verifyEmailCode({
      code,
    });
    if (verifyError) return;

    if (signUp.status === "complete") {
      await signUp.finalize({
        navigate: () => router.push("/onboarding"),
      });
    }
  };

  const handleGoogleSignUp = async () => {
    if (!signUp) return;
    setLocalError("");
    await signUp.sso({
      strategy: "oauth_google",
      redirectUrl: "/onboarding",
      redirectCallbackUrl: "/sign-up/sso-callback",
    });
  };

  return (
    <div data-testid="signup-loaded">
      <AuthLayout>
        {step === "start" && (
          <form onSubmit={handleSubmit}>
            <AuthFormCard
              title="Create your account"
              subtitle="Start receiving curated intelligence briefs"
              crossLinkText="Already have an account?"
              crossLinkLabel="Sign in"
              crossLinkHref={crossLinkHref}
              legalLine
            >
              {errorMessage && (
                <p className="text-sm text-destructive mb-4">{errorMessage}</p>
              )}

              <div className="space-y-4">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full"
                  onClick={handleGoogleSignUp}
                  disabled={isSubmitting}
                >
                  <GoogleIcon className="size-5" />
                  Continue with Google
                </Button>

                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-border" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-background px-2 text-muted-foreground">
                      or
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="text-sm font-medium text-foreground"
                  >
                    Email address
                  </label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-foreground"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    "Get Started Free"
                  )}
                </Button>
              </div>
            </AuthFormCard>
          </form>
        )}

        {step === "verifying" && (
          <form onSubmit={handleVerify}>
            <AuthFormCard
              title="Check your email"
              subtitle="Enter the verification code sent to your email"
              crossLinkText="Already have an account?"
              crossLinkLabel="Sign in"
              crossLinkHref={crossLinkHref}
            >
              {errorMessage && (
                <p className="text-sm text-destructive mb-4">{errorMessage}</p>
              )}

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="code"
                    className="text-sm font-medium text-foreground"
                  >
                    Verification code
                  </label>
                  <Input
                    id="code"
                    placeholder="Enter code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    required
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    "Verify email"
                  )}
                </Button>
              </div>
            </AuthFormCard>
          </form>
        )}
      </AuthLayout>
    </div>
  );
}
