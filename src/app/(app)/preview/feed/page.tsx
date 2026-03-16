/**
 * Preview Feed Page
 *
 * This is an example of a full page-level preview from v0.dev.
 * When preview mode is enabled, /feed routes here instead of production.
 *
 * Usage workflow:
 * 1. Export full page from v0.dev
 * 2. Replace this placeholder with your v0 component
 * 3. Enable "Preview Mode" in toolbar
 * 4. Navigate to /feed (will show this page)
 * 5. Toggle off to compare with production
 *
 * You can also use component-level previews within this page:
 * - Import PreviewResolver
 * - Mix preview and production components
 * - Test individual components while keeping page structure
 */

/**
 * Example: Replace with v0 component
 *
 * import { V0FeedPage } from "@/components/preview/FeedPage";
 * export default V0FeedPage;
 */

// Force dynamic rendering for preview pages
export const dynamic = "force-dynamic";

export default function PreviewFeedPage() {
  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        {/* Placeholder content - Replace with v0 export */}
        <div className="rounded-lg border-4 border-dashed border-purple-300 bg-gradient-to-br from-purple-50 to-pink-50 p-8">
          <div className="mb-4 text-center">
            <span className="inline-block rounded-full bg-purple-500 px-4 py-2 text-sm font-bold text-white">
              Preview Feed Page (v0.dev)
            </span>
          </div>

          <h1 className="mb-4 text-center text-3xl font-bold text-purple-900">
            This is the Preview Version
          </h1>

          <div className="mx-auto max-w-md space-y-4 rounded-lg bg-white p-6 shadow-lg">
            <div className="border-b pb-3">
              <p className="font-semibold text-gray-900">
                🎨 You&apos;re seeing a full page preview!
              </p>
              <p className="mt-1 text-sm text-gray-600">
                When preview mode is ON, /feed routes to this page instead of
                production.
              </p>
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold text-gray-900">
                To use your v0 component:
              </p>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-gray-600">
                <li>Export full page from v0.dev</li>
                <li>
                  Save to <code>src/components/preview/FeedPage.tsx</code>
                </li>
                <li>Import and export from this file</li>
                <li>Refresh to see your design</li>
              </ol>
            </div>

            <div className="rounded-md bg-purple-50 p-3 text-sm">
              <p className="font-semibold text-purple-900">💡 Pro Tips:</p>
              <ul className="mt-1 space-y-1 text-purple-700">
                <li>• Toggle preview mode off to compare</li>
                <li>• Use component flags for granular control</li>
                <li>• Changes persist across refreshes</li>
              </ul>
            </div>
          </div>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Toggle <strong>Preview Mode</strong> in the toolbar (⚙️) to switch
              back to production
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
