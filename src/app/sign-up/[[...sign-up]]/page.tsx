"use client";

import { useState } from "react";
import * as Clerk from "@clerk/elements/common";
import * as SignUp from "@clerk/elements/sign-up";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GoogleIcon } from "@/components/icons/GoogleIcon";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { routes } from "@/lib/routing";

export default function SignUpPage() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div data-testid="signup-loaded">
      <AuthLayout>
        <SignUp.Root>
          <SignUp.Step name="start">
            <AuthFormCard
              title="Create your account"
              subtitle="Start receiving curated intelligence briefs"
              crossLinkText="Already have an account?"
              crossLinkLabel="Sign in"
              crossLinkHref={routes.signIn()}
              legalLine
            >
              <Clerk.GlobalError className="text-sm text-destructive" />

              <div className="space-y-4">
                <Clerk.Connection name="google" asChild>
                  <Button variant="outline" size="lg" className="w-full">
                    <GoogleIcon className="size-5" />
                    Continue with Google
                  </Button>
                </Clerk.Connection>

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

                <Clerk.Field name="emailAddress">
                  <Clerk.Label className="text-sm font-medium text-foreground">
                    Email address
                  </Clerk.Label>
                  <Clerk.Input asChild>
                    <Input type="email" placeholder="you@example.com" />
                  </Clerk.Input>
                  <Clerk.FieldError className="text-sm text-destructive mt-1" />
                </Clerk.Field>

                <Clerk.Field name="password">
                  <Clerk.Label className="text-sm font-medium text-foreground">
                    Password
                  </Clerk.Label>
                  <div className="relative">
                    <Clerk.Input asChild>
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                      />
                    </Clerk.Input>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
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
                  <Clerk.FieldError className="text-sm text-destructive mt-1" />
                </Clerk.Field>

                <SignUp.Action submit asChild>
                  <Button size="lg" className="w-full">
                    Get Started Free
                  </Button>
                </SignUp.Action>
              </div>
            </AuthFormCard>
          </SignUp.Step>

          <SignUp.Step name="verifications">
            <SignUp.Strategy name="email_code">
              <AuthFormCard
                title="Check your email"
                subtitle="Enter the verification code sent to your email"
                crossLinkText="Already have an account?"
                crossLinkLabel="Sign in"
                crossLinkHref={routes.signIn()}
              >
                <div className="space-y-4">
                  <Clerk.Field name="code">
                    <Clerk.Label className="text-sm font-medium text-foreground">
                      Verification code
                    </Clerk.Label>
                    <Clerk.Input asChild>
                      <Input placeholder="Enter code" />
                    </Clerk.Input>
                    <Clerk.FieldError className="text-sm text-destructive mt-1" />
                  </Clerk.Field>
                  <SignUp.Action submit asChild>
                    <Button size="lg" className="w-full">
                      Verify email
                    </Button>
                  </SignUp.Action>
                </div>
              </AuthFormCard>
            </SignUp.Strategy>
          </SignUp.Step>
        </SignUp.Root>
      </AuthLayout>
    </div>
  );
}
