"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { routes } from "@/lib/routing";

interface MarketingHeaderProps {
  isAuthenticated: boolean;
}

export function MarketingHeader({ isAuthenticated }: MarketingHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header
      data-testid="marketing-header"
      className="sticky top-0 z-50 border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link
            href="/"
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            SignalBrief
          </Link>

          {/* Desktop Navigation */}
          <nav
            data-testid="marketing-nav"
            className="hidden items-center gap-6 md:flex"
          >
            <Link
              href="/explore"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Explore
            </Link>
            <Link
              href="/pricing"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Pricing
            </Link>

            {/* Auth Buttons - Desktop */}
            {isAuthenticated ? (
              <Button variant="ghost" size="sm" asChild>
                <Link href="/feed">Dashboard</Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" size="sm" asChild>
                  <Link href={routes.signIn()}>Sign In</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href={routes.signUp()}>Get Started Free</Link>
                </Button>
              </>
            )}
          </nav>

          {/* Mobile Navigation */}
          <div className="flex items-center gap-3 md:hidden">
            {!isAuthenticated && (
              <Button size="sm" asChild>
                <Link href={routes.signUp()}>Get Started Free</Link>
              </Button>
            )}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  data-testid="mobile-menu-trigger"
                  aria-label="Open menu"
                >
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[400px]">
                <nav className="flex flex-col gap-4">
                  <Link
                    href="/explore"
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Explore
                  </Link>
                  <Link
                    href="/pricing"
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Pricing
                  </Link>

                  <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                    {isAuthenticated ? (
                      <Button variant="ghost" asChild>
                        <Link
                          href="/feed"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Dashboard
                        </Link>
                      </Button>
                    ) : (
                      <>
                        <Button variant="ghost" asChild>
                          <Link
                            href={routes.signIn()}
                            onClick={() => setMobileMenuOpen(false)}
                          >
                            Sign In
                          </Link>
                        </Button>
                        <Button asChild>
                          <Link
                            href={routes.signUp()}
                            onClick={() => setMobileMenuOpen(false)}
                          >
                            Get Started Free
                          </Link>
                        </Button>
                      </>
                    )}
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
