import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: process.env.NODE_ENV !== "test" && !process.env.CI_E2E,

  // Set environment based on deployment
  environment: process.env.NODE_ENV,

  // Adjust this value in production, or use tracesSampler for greater control
  // Start low to avoid burning through quota
  tracesSampleRate: 0.1,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,

  // Filter out noisy errors and add context
  beforeSend(event, hint) {
    // Don't send events in development unless explicitly enabled
    if (process.env.NODE_ENV === "development" && !process.env.SENTRY_ENABLED_IN_DEV) {
      return null;
    }

    return event;
  },
});
