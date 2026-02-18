import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: process.env.NODE_ENV !== "test" && !process.env.NEXT_PUBLIC_CI_E2E,

  // Set environment based on deployment
  environment: process.env.NODE_ENV,

  // Adjust this value in production, or use tracesSampler for greater control
  // Start low to avoid burning through quota
  tracesSampleRate: 0.1,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,

  // Replay sampling - capture user sessions for debugging
  replaysOnErrorSampleRate: 1.0, // Capture 100% of sessions with errors
  replaysSessionSampleRate: 0.01, // Capture 1% of normal sessions

  // You can remove this option if you're not planning to use the Sentry Session Replay feature:
  integrations: [
    Sentry.replayIntegration({
      // Mask all text content, unmask specific elements if needed
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],

  // Filter out noisy errors
  beforeSend(event, hint) {
    // Don't send events in development unless explicitly enabled
    if (process.env.NODE_ENV === "development" && !process.env.SENTRY_ENABLED_IN_DEV) {
      return null;
    }

    return event;
  },
});
