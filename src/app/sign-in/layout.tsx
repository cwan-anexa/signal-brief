import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In · SignalBrief",
  description: "Sign in to your SignalBrief intelligence briefs",
};

export default function SignInLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
