import Link from "next/link";

interface AuthFormCardProps {
  title: string;
  subtitle: string;
  crossLinkText: string;
  crossLinkLabel: string;
  crossLinkHref: string;
  legalLine?: boolean;
  children: React.ReactNode;
}

export function AuthFormCard({
  title,
  subtitle,
  crossLinkText,
  crossLinkLabel,
  crossLinkHref,
  legalLine,
  children,
}: AuthFormCardProps) {
  return (
    <div data-testid="auth-form-card" className="w-full max-w-sm">
      <Link
        href="/"
        className="lg:hidden text-lg font-semibold tracking-tight text-foreground mb-8 block"
      >
        SignalBrief
      </Link>

      <h1 className="text-2xl font-bold tracking-tight text-foreground">
        {title}
      </h1>
      <p className="text-sm text-muted-foreground mt-2">{subtitle}</p>

      <div className="mt-8">{children}</div>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {crossLinkText}{" "}
        <Link
          href={crossLinkHref}
          className="font-medium text-foreground hover:underline"
        >
          {crossLinkLabel}
        </Link>
      </p>

      {legalLine && (
        <p className="mt-4 text-center text-xs text-muted-foreground">
          By continuing, you agree to our{" "}
          <Link href="/terms" className="font-medium text-foreground hover:underline">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="font-medium text-foreground hover:underline">
            Privacy Policy
          </Link>
        </p>
      )}
    </div>
  );
}
