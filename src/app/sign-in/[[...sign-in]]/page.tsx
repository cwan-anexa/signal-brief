"use client";

import { useState } from "react";
import { useSignIn } from "@clerk/nextjs";
import { useSearchParams, useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GoogleIcon } from "@/components/icons/GoogleIcon";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { routes } from "@/lib/routing";
import { isAllowedDestination } from "@/lib/routing/validation";

type AuthStep = "start" | "reset-code" | "set-password" | "verifying";

export default function SignInPage() {
  const { signIn, errors, fetchStatus } = useSignIn();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Validate redirect_url to prevent open redirect attacks
  const rawRedirect = searchParams.get("redirect_url");
  const redirectUrl = isAllowedDestination(rawRedirect) ? rawRedirect! : "/briefs";

  const [step, setStep] = useState<AuthStep>("start");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const isSubmitting = fetchStatus === "fetching";

  const crossLinkHref = searchParams.get("redirect_url")
    ? routes.signUpWithNext(searchParams.get("redirect_url")!)
    : routes.signUp();

  // Resolve error message from Clerk errors or local state
  const errorMessage =
    localError ||
    errors?.global?.[0]?.longMessage ||
    errors?.fields?.identifier?.longMessage ||
    errors?.fields?.password?.longMessage ||
    errors?.fields?.code?.longMessage ||
    "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signIn) return;
    setLocalError("");

    const { error: createError } = await signIn.create({ identifier: email });
    if (createError) return;

    const { error: passwordError } = await signIn.password({ password });
    if (passwordError) return;

    if (signIn.status === "complete") {
      await signIn.finalize({ navigate: () => router.push(redirectUrl) });
    } else if (
      signIn.status === "needs_first_factor" ||
      signIn.status === "needs_second_factor"
    ) {
      setStep("verifying");
    }
  };

  const handleGoogleSignIn = async () => {
    if (!signIn) return;
    setLocalError("");
    await signIn.sso({
      strategy: "oauth_google",
      redirectUrl: redirectUrl,
      redirectCallbackUrl: "/sign-in/sso-callback",
    });
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setLocalError("Enter your email address first");
      return;
    }
    if (!signIn) return;
    setLocalError("");

    const { error: createError } = await signIn.create({ identifier: email });
    if (createError) return;

    const { error: sendError } =
      await signIn.resetPasswordEmailCode.sendCode();
    if (sendError) return;

    setStep("reset-code");
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signIn) return;
    setLocalError("");

    const { error: verifyError } =
      await signIn.resetPasswordEmailCode.verifyCode({ code });
    if (verifyError) return;

    // After verifying reset code, status becomes "needs_new_password"
    if (signIn.status === "needs_new_password") {
      setStep("set-password");
    } else if (signIn.status === "complete") {
      await signIn.finalize({ navigate: () => router.push(redirectUrl) });
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signIn) return;
    setLocalError("");

    const { error: submitError } =
      await signIn.resetPasswordEmailCode.submitPassword({
        password: newPassword,
      });
    if (submitError) return;

    if (signIn.status === "complete") {
      await signIn.finalize({ navigate: () => router.push(redirectUrl) });
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signIn) return;
    setLocalError("");

    const { error: verifyError } = await signIn.emailCode.verifyCode({ code });
    if (verifyError) return;

    if (signIn.status === "complete") {
      await signIn.finalize({ navigate: () => router.push(redirectUrl) });
    }
  };

  const stepTitles: Record<AuthStep, string> = {
    start: "Welcome back",
    "reset-code": "Check your email",
    "set-password": "Set a new password",
    verifying: "Verify your identity",
  };

  const stepSubtitles: Record<AuthStep, string> = {
    start: "Sign in to your intelligence briefs",
    "reset-code": `We sent a code to ${email}`,
    "set-password": "Create a new password for your account",
    verifying: "Enter the verification code sent to your email",
  };

  return (
    <div data-testid="signin-loaded">
      <AuthLayout>
        <AuthFormCard
          title={stepTitles[step]}
          subtitle={stepSubtitles[step]}
          crossLinkText="Don't have an account?"
          crossLinkLabel="Get started free"
          crossLinkHref={crossLinkHref}
        >
          {errorMessage && (
            <p className="text-sm text-destructive mb-4">{errorMessage}</p>
          )}

          {step === "start" && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full"
                onClick={handleGoogleSignIn}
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
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-foreground"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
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
                    Signing in...
                  </>
                ) : (
                  "Sign in"
                )}
              </Button>
            </form>
          )}

          {step === "reset-code" && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label
                  htmlFor="reset-code"
                  className="text-sm font-medium text-foreground"
                >
                  Reset code
                </label>
                <Input
                  id="reset-code"
                  type="text"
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
                  "Verify code"
                )}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setStep("start");
                  setLocalError("");
                  setCode("");
                  setNewPassword("");
                }}
                className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Back to sign in
              </button>
            </form>
          )}

          {step === "set-password" && (
            <form onSubmit={handleSetPassword} className="space-y-4">
              <div>
                <label
                  htmlFor="new-password"
                  className="text-sm font-medium text-foreground"
                >
                  New password
                </label>
                <Input
                  id="new-password"
                  type="password"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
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
                    Setting password...
                  </>
                ) : (
                  "Reset password"
                )}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setStep("start");
                  setLocalError("");
                  setCode("");
                  setNewPassword("");
                }}
                className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Back to sign in
              </button>
            </form>
          )}

          {step === "verifying" && (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              <div>
                <label
                  htmlFor="verify-code"
                  className="text-sm font-medium text-foreground"
                >
                  Verification code
                </label>
                <Input
                  id="verify-code"
                  type="text"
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
                  "Verify"
                )}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setStep("start");
                  setLocalError("");
                  setCode("");
                }}
                className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Back to sign in
              </button>
            </form>
          )}
        </AuthFormCard>
      </AuthLayout>
    </div>
  );
}
