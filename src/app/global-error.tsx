"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

// Prevent static generation of error pages
export const dynamic = "force-dynamic";

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <div style={{ padding: "20px", fontFamily: "system-ui, sans-serif" }}>
          <h1>Application Error</h1>
          <p>
            We&apos;re sorry, but something went wrong. Please try refreshing
            the page.
          </p>
          {error.digest && (
            <p style={{ fontSize: "12px", color: "#666" }}>
              Error ID: {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
