import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Account · SignalBrief",
  description: "Create your SignalBrief account and start receiving curated intelligence briefs",
};

export default function SignUpLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
