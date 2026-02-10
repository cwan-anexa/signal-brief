/**
 * Example Preview Component
 *
 * This is a sample component to demonstrate the preview system workflow.
 * Replace this with actual v0.dev exports when testing.
 *
 * To test this example:
 * 1. Start dev server: pnpm dev
 * 2. Open dev toolbar (gear icon, bottom-left)
 * 3. Enable "DEVELOPMENT_CARD" flag
 * 4. Navigate to a page that uses this component
 * 5. See this preview version instead of production
 */

interface ExampleComponentProps {
  title: string;
  description?: string;
}

export function ExampleComponent({
  title,
  description,
}: ExampleComponentProps) {
  return (
    <div className="rounded-lg border-2 border-purple-500 bg-gradient-to-br from-purple-50 to-pink-50 p-6 shadow-lg">
      <div className="mb-2 inline-block rounded-full bg-purple-500 px-3 py-1 text-xs font-bold text-white">
        v0.dev Preview Component
      </div>

      <h2 className="mb-2 text-2xl font-bold text-purple-900">{title}</h2>

      {description && (
        <p className="mb-4 text-purple-700">{description}</p>
      )}

      <div className="rounded-md bg-white p-4 text-sm">
        <p className="mb-2 font-semibold text-gray-900">
          ✨ This is the preview version
        </p>
        <ul className="space-y-1 text-gray-600">
          <li>• Different styling from production</li>
          <li>• Toggle flag to compare versions</li>
          <li>• Replace with your v0 component</li>
        </ul>
      </div>
    </div>
  );
}
