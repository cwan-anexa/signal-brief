/**
 * Server-side preview mode detection
 *
 * Reads the preview-mode cookie server-side for dev-only preview branching.
 * IMPORTANT: Only import this inside a `process.env.NODE_ENV === "development"` guard
 * to ensure cookies() is never bundled in production (preserving ISR).
 */

import { cookies } from "next/headers";

/**
 * Check if preview mode is active (server-side, dev-only)
 *
 * @returns true if in development, preview enabled, and cookie is set
 */
export async function isPreviewMode(): Promise<boolean> {
  if (process.env.NODE_ENV !== "development") return false;
  if (process.env.NEXT_PUBLIC_ENABLE_PREVIEW !== "true") return false;
  const cookieStore = await cookies();
  return cookieStore.get("preview-mode")?.value === "true";
}
