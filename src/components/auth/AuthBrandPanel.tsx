import Link from "next/link";

import { ProductVisual } from "@/components/marketing/ProductVisual";

export function AuthBrandPanel() {
  return (
    <div data-testid="auth-brand-panel">
      <Link href="/" className="text-lg font-semibold tracking-tight text-foreground mb-12 block">
        SignalBrief
      </Link>

      <p className="text-2xl lg:text-3xl font-bold tracking-tight max-w-sm mb-8">
        Clarity on what matters. Before the chase.
      </p>

      <div className="max-w-xs">
        <ProductVisual compact />
      </div>

      <p className="text-sm text-muted-foreground mt-8">
        50+ curated briefs · Free to follow · No credit card
      </p>
    </div>
  );
}
