"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Menu, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { UserButton } from "@clerk/nextjs";
import { cn } from "@/lib/utils";
import { routes } from "@/lib/routing";

interface NavItem {
  label: string;
  href: string;
  isActive: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "My Briefs",
    href: routes.briefs(),
    isActive: (pathname) =>
      pathname.startsWith("/briefs") ||
      pathname.startsWith("/brief") ||
      pathname.startsWith("/signal") ||
      pathname.startsWith("/trackers") ||
      pathname.startsWith("/watch") ||
      pathname.startsWith("/digest") ||
      pathname.startsWith("/development"),
  },
  {
    label: "Explore",
    href: routes.explore(),
    isActive: (pathname) => pathname.startsWith("/explore"),
  },
  {
    label: "Settings",
    href: routes.settings(),
    isActive: (pathname) => pathname.startsWith("/settings"),
  },
];

export function Header() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header
      data-testid="header-loaded"
      className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
    >
      <div className="container mx-auto flex h-14 items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href={routes.briefs()}
          className="text-lg font-semibold tracking-tight"
        >
          SignalBrief
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.isActive(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "text-sm transition-colors pb-0.5",
                  active
                    ? "text-foreground font-medium border-b-2 border-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right-side actions */}
        <div className="flex items-center gap-3">
          {/* Create Watch CTA — desktop text, mobile icon-only */}
          <Button variant="default" size="sm" asChild className="hidden md:inline-flex">
            <Link href={routes.briefCreate()}>Create Brief</Link>
          </Button>
          <Button
            variant="default"
            size="icon"
            asChild
            className="md:hidden size-8"
          >
            <Link href={routes.briefCreate()} aria-label="Create Brief">
              <Plus className="size-4" />
            </Link>
          </Button>

          {/* User Account */}
          <UserButton appearance={{ elements: { avatarBox: "size-8" } }} />

          {/* Mobile Hamburger */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden size-8"
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[400px]">
              <SheetHeader>
                <SheetTitle className="sr-only">Navigation</SheetTitle>
              </SheetHeader>
              <nav
                aria-label="Mobile navigation"
                className="flex flex-col gap-4 pt-6"
              >
                {NAV_ITEMS.map((item) => {
                  const active = item.isActive(pathname);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-accent/10 text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
