"use client";

import { useClerk, useSignIn, useSignUp } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export default function SignUpSSOCallbackPage() {
  const clerk = useClerk();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const router = useRouter();
  const hasRun = useRef(false);

  useEffect(() => {
    (async () => {
      if (!clerk.loaded || hasRun.current) return;
      hasRun.current = true;

      if (signUp?.status === "complete") {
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

      if (signIn?.isTransferable) {
        await signUp?.create({ transfer: true });
        if ((signUp?.status as string) === "complete") {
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

      if (signUp?.isTransferable) {
        await signIn?.create({ transfer: true });
        if (signIn?.status === "complete") {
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

      router.push("/sign-up");
    })();
  }, [clerk, signIn, signUp, router]);

  return <div id="clerk-captcha" />;
}
