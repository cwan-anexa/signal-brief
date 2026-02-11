/**
 * Preview Route Layout
 *
 * Provides visual indicator for all pages under /preview/*
 * Shows warning banner that user is viewing preview versions
 *
 * How it works:
 * - When preview mode is enabled (cookie set)
 * - Middleware rewrites /feed → /preview/feed
 * - This layout wraps the preview page
 * - Banner shows that this is a preview
 *
 * Usage:
 * All pages under src/app/(app)/preview/* automatically use this layout
 */
export default function PreviewLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      {/* Preview indicator banner */}
      <div className="sticky top-0 z-50 border-b-2 border-yellow-500 bg-yellow-400 px-4 py-2 text-center">
        <div className="flex items-center justify-center gap-2 text-sm font-bold text-black">
          <span className="rounded-full bg-yellow-500 px-2 py-0.5 text-xs">
            🔍 PREVIEW MODE
          </span>
          <span>Viewing v0.dev version</span>
        </div>
      </div>

      {/* Page content */}
      {children}
    </div>
  );
}
