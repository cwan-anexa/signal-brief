"use client";

import { useState } from "react";
import Link from "next/link";
import * as Clerk from "@clerk/elements/common";
import * as SignIn from "@clerk/elements/sign-in";
import { Eye, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GoogleIcon } from "@/components/icons/GoogleIcon";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { routes } from "@/lib/routing";

export default function SignInPage() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div data-testid="signin-loaded">
      <AuthLayout>
        <AuthFormCard
          title="Welcome back"
          subtitle="Sign in to your intelligence briefs"
          crossLinkText="Don't have an account?"
          crossLinkLabel="Get started free"
          crossLinkHref={routes.signUp()}
        >
          <SignIn.Root>
            <SignIn.Step name="start">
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

                <Clerk.Field name="identifier">
                  <Clerk.Label className="text-sm font-medium text-foreground">
                    Email address
                  </Clerk.Label>
                  <Clerk.Input asChild>
                    <Input
                      type="email"
                      placeholder="you@example.com"
                    />
                  </Clerk.Input>
                  <Clerk.FieldError className="text-sm text-destructive mt-1" />
                </Clerk.Field>

                <Clerk.Field name="password">
                  <div className="flex items-center justify-between">
                    <Clerk.Label className="text-sm font-medium text-foreground">
                      Password
                    </Clerk.Label>
                    <Link
                      href="#"
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Clerk.Input asChild>
                      <Input
                        type={showPassword ? "text" : "password"}
                      />
                    </Clerk.Input>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={showPassword ? "Hide password" : "Show password"}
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

                <SignIn.Action submit asChild>
                  <Button size="lg" className="w-full">
                    Sign in
                  </Button>
                </SignIn.Action>
              </div>
            </SignIn.Step>
          </SignIn.Root>
        </AuthFormCard>
      </AuthLayout>
    </div>
  );
}
