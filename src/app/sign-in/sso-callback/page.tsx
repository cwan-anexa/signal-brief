"use client";

import { useClerk, useSignIn, useSignUp } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export default function SignInSSOCallbackPage() {
  const clerk = useClerk();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const router = useRouter();
  const hasRun = useRef(false);

  useEffect(() => {
    (async () => {
      // Wait for Clerk to fully load and signIn to be available
      if (!clerk.loaded || !signIn || !signUp) return;
      if (hasRun.current) return;
      hasRun.current = true;

      console.log("[SSO Callback] Processing...", {
        signInStatus: signIn.status,
        signUpStatus: signUp.status,
        signInIsTransferable: signIn.isTransferable,
        signUpIsTransferable: signUp.isTransferable,
      });

      if (signIn.status === "complete") {
        console.log("[SSO Callback] signIn complete, finalizing...");
        await signIn.finalize({
          navigate: async ({ decorateUrl }) => {
            const url = decorateUrl("/briefs");
            console.log("[SSO Callback] navigating to:", url);
            if (url.startsWith("http")) {
              window.location.href = url;
            } else {
              router.push(url);
            }
          },
        });
        return;
      }

      if (signUp.isTransferable) {
        console.log("[SSO Callback] signUp is transferable, transferring to signIn...");
        await signIn.create({ transfer: true });
        if ((signIn.status as string) === "complete") {
          await signIn.finalize({
            navigate: async ({ decorateUrl }) => {
              const url = decorateUrl("/briefs");
              if (url.startsWith("http")) {
                window.location.href = url;
              } else {
                router.push(url);
              }
            },
          });
          return;
        }
        router.push("/sign-in");
        return;
      }

      if (signIn.isTransferable) {
        console.log("[SSO Callback] signIn is transferable, transferring to signUp...");
        await signUp.create({ transfer: true });
        if ((signUp.status as string) === "complete") {
          await signUp.finalize({
            navigate: async ({ decorateUrl }) => {
              const url = decorateUrl("/onboarding");
              if (url.startsWith("http")) {
                window.location.href = url;
              } else {
                router.push(url);
              }
            },
          });
          return;
        }
        router.push("/sign-up");
        return;
      }

      if (signIn.status === "needs_new_password") {
        // OAuth users don't need to manually set a password — auto-generate one.
        // They can use "forgot password" later if they ever want email/password login.
        const randomPassword = crypto.randomUUID() + "Aa1!";
        const { error: pwError } =
          await signIn.resetPasswordEmailCode.submitPassword({
            password: randomPassword,
          });
        if (pwError) {
          console.error("[SSO Callback] auto-set password failed:", pwError);
          router.push("/sign-in");
          return;
        }
        if (signIn.status === "complete") {
          await signIn.finalize({
            navigate: async ({ decorateUrl }) => {
              const url = decorateUrl("/briefs");
              if (url.startsWith("http")) {
                window.location.href = url;
              } else {
                router.push(url);
              }
            },
          });
          return;
        }
      }

      if (signIn.status === "needs_second_factor") {
        console.log("[SSO Callback] needs second factor");
        router.push("/sign-in");
        return;
      }

      console.log("[SSO Callback] No matching condition, falling through to /sign-in");
      router.push("/sign-in");
    })();
  }, [clerk, signIn, signUp, router]);

  return <div id="clerk-captcha" />;
}
