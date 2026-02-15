import Link from "next/link";

export function Footer() {
  return (
    <footer
      data-testid="marketing-footer"
      className="border-t border-border py-12"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          {/* Column 1: Branding */}
          <div>
            <div className="text-lg font-semibold text-foreground">
              SignalBrief
            </div>
          </div>

          {/* Column 2: Product */}
          <div>
            <h3 className="mb-3 text-sm font-semibold text-foreground">
              Product
            </h3>
            <div className="space-y-2">
              <Link
                href="/explore"
                className="block text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Explore Briefs
              </Link>
              <Link
                href="/pricing"
                className="block text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Pricing
              </Link>
            </div>
          </div>

          {/* Column 3: Company */}
          <div>
            <h3 className="mb-3 text-sm font-semibold text-foreground">
              Company
            </h3>
            <div className="space-y-2">
              <Link
                href="/contact"
                className="block text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Contact
              </Link>
              <Link
                href="/privacy"
                className="block text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Privacy Policy
              </Link>
              <Link
                href="/terms"
                className="block text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Terms of Service
              </Link>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-8 border-t border-border/50 pt-8 text-xs text-muted-foreground">
          © 2026 SignalBrief. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
