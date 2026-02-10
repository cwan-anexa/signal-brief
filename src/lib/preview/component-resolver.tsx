"use client";

import { ComponentType, Suspense, lazy } from "react";
import { usePreviewFlag, type PreviewFlagKey } from "./feature-flags";

/**
 * Props for PreviewResolver component
 */
interface PreviewResolverProps<T extends object> {
  /** Feature flag key to check */
  flagKey: PreviewFlagKey;

  /** Production component to render when flag is disabled */
  production: ComponentType<T>;

  /** Function that returns a dynamic import for the preview component */
  preview: () => Promise<{ default: ComponentType<T> }>;

  /** Props to pass to the resolved component */
  props?: T;

  /** Loading fallback while preview component loads */
  fallback?: React.ReactNode;
}

/**
 * Component resolver that toggles between production and preview components
 *
 * @example
 * ```tsx
 * <PreviewResolver
 *   flagKey={PreviewFlags.FEED_CONTENT}
 *   production={FeedContent}
 *   preview={() => import("@/components/preview/FeedContent")}
 *   props={{ data: feedData }}
 * />
 * ```
 *
 * Features:
 * - Lazy-loads preview component only when flag is enabled
 * - Shows visual badge when in preview mode
 * - Type-safe component props
 * - SSR-safe with graceful degradation
 */
export function PreviewResolver<T extends object>({
  flagKey,
  production: ProductionComponent,
  preview,
  props,
  fallback = <div>Loading preview...</div>,
}: PreviewResolverProps<T>) {
  const isPreviewEnabled = usePreviewFlag(flagKey);

  if (!isPreviewEnabled) {
    // Render production component
    return <ProductionComponent {...(props as T)} />;
  }

  // Lazy-load preview component
  const PreviewComponent = lazy(preview);

  return (
    <div className="relative">
      {/* Visual indicator */}
      <div className="absolute left-0 top-0 z-50 rounded-br-md bg-yellow-500 px-2 py-1 text-xs font-bold text-black shadow-md">
        PREVIEW
      </div>

      {/* Preview component with suspense */}
      <Suspense fallback={fallback}>
        <PreviewComponent {...(props as T)} />
      </Suspense>
    </div>
  );
}

/**
 * Higher-Order Component (HOC) alternative to PreviewResolver
 *
 * @example
 * ```tsx
 * const FeedContentWithPreview = withPreview(
 *   PreviewFlags.FEED_CONTENT,
 *   FeedContent,
 *   () => import("@/components/preview/FeedContent")
 * );
 *
 * export default function FeedPage() {
 *   return <FeedContentWithPreview data={feedData} />;
 * }
 * ```
 */
export function withPreview<T extends object>(
  flagKey: PreviewFlagKey,
  ProductionComponent: ComponentType<T>,
  previewImport: () => Promise<{ default: ComponentType<T> }>
): ComponentType<T> {
  return function PreviewWrapper(props: T) {
    return (
      <PreviewResolver
        flagKey={flagKey}
        production={ProductionComponent}
        preview={previewImport}
        props={props}
      />
    );
  };
}
