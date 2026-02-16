import Link from "next/link";
import { routes } from "@/lib/routing/routes";

export function Header() {
  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center space-x-2">
          <span className="text-xl font-semibold">News Aggregator</span>
        </Link>
        <nav className="flex items-center space-x-4">
          <Link
            href={routes.watchCreate()}
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Create Tracker
          </Link>
          <Link
            href="/trackers"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Trackers
          </Link>
          <Link
            href="/settings"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Settings
          </Link>
        </nav>
      </div>
    </header>
  );
}
