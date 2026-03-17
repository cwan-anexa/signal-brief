import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";
import withBundleAnalyzer from "@next/bundle-analyzer";

const withAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  /* config options here */
  // Wildcard required: DevelopmentCard displays images from arbitrary news sources
  images: {
    remotePatterns: [{ protocol: "https" as const, hostname: "**" }],
  },
  async headers() {
    const isProduction = process.env.NODE_ENV === "production";

    // Build connect-src CSP directive based on configured Supabase URL
    // This allows production builds to work with both local and production Supabase
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const connectSources = [
      "'self'",
      // Always allow configured Supabase URL (local or production)
      supabaseUrl,
      "https://us.i.posthog.com",
      "https://us-assets.i.posthog.com", // PostHog static assets (source maps, etc.)
      "https://*.ingest.sentry.io",
      "https://*.sentry.io",
      // Clerk authentication
      "https://*.clerk.accounts.dev",
      "https://*.clerk.com",
      "https://clerk-telemetry.com", // Clerk telemetry
    ].filter(Boolean);

    // PostHog script sources
    const posthogScriptSources = [
      "https://us-assets.i.posthog.com",
      "https://us.i.posthog.com",
    ];

    // Clerk script sources (including Cloudflare CAPTCHA)
    const clerkScriptSources = [
      "https://*.clerk.accounts.dev",
      "https://challenges.cloudflare.com", // Clerk CAPTCHA
    ];

    // Security headers apply to all routes
    const securityHeaders = [
      // Prevent clickjacking - don't allow this site to be embedded in iframes
      {
        key: "X-Frame-Options",
        value: "DENY",
      },
      // Alternative to X-Frame-Options (CSP-based)
      {
        key: "Content-Security-Policy",
        value: [
          // Default: only load resources from same origin
          "default-src 'self'",
          // Scripts: allow self + unsafe-inline (Next.js requires this for hydration)
          // TODO: Move to nonce-based CSP for better security
          `script-src 'self' 'unsafe-inline' ${posthogScriptSources.join(" ")} ${clerkScriptSources.join(" ")}`,
          // Styles: allow self + unsafe-inline (Tailwind CSS + Next.js)
          "style-src 'self' 'unsafe-inline'",
          // Images: allow HTTPS images + data URIs (for inline images)
          "img-src 'self' https: data:",
          // Fonts: allow self + data URIs (for inline/embedded fonts)
          "font-src 'self' data:",
          // Connect (API calls): allow configured Supabase + analytics/monitoring
          `connect-src ${connectSources.join(" ")}`,
          // Workers: allow blob URLs for Clerk web workers
          "worker-src 'self' blob:",
          // Frame sources: allow Clerk CAPTCHA and Cloudflare challenges
          "frame-src https://*.clerk.accounts.dev https://challenges.cloudflare.com",
          // Frame ancestors: don't allow this site to be embedded
          "frame-ancestors 'none'",
          // Base URI: restrict base tag to same origin
          "base-uri 'self'",
          // Form actions: only allow form submissions to same origin
          "form-action 'self'",
          // Upgrade insecure requests in production
          ...(isProduction ? ["upgrade-insecure-requests"] : []),
        ].join("; "),
      },
      // Prevent MIME type sniffing
      {
        key: "X-Content-Type-Options",
        value: "nosniff",
      },
      // Control referrer information sent with requests
      {
        key: "Referrer-Policy",
        value: "strict-origin-when-cross-origin",
      },
      // Disable unnecessary browser features
      {
        key: "Permissions-Policy",
        value: [
          "camera=()",
          "microphone=()",
          "geolocation=()",
          "interest-cohort=()", // Disable FLoC
        ].join(", "),
      },
    ];

    // Only add HSTS in production (requires HTTPS)
    if (isProduction) {
      securityHeaders.push({
        key: "Strict-Transport-Security",
        // max-age: 1 year, include subdomains, preload-ready
        value: "max-age=31536000; includeSubDomains; preload",
      });
    }

    return [
      {
        // Apply security headers to all routes
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },

  async redirects() {
    return [
      { source: "/trackers", destination: "/briefs", permanent: true },
      { source: "/digest/:id", destination: "/brief/:id", permanent: true },
      {
        source: "/development/:id",
        destination: "/signal/:id",
        permanent: true,
      },
      {
        source: "/watch/create",
        destination: "/brief/create",
        permanent: true,
      },
      {
        source: "/watch/:id/edit",
        destination: "/brief/:id/edit",
        permanent: true,
      },
    ];
  },
};

// Injected content via Sentry wizard below

export default withAnalyzer(
  withSentryConfig(nextConfig, {
    // For all available options, see:
    // https://github.com/getsentry/sentry-webpack-plugin#options

    org: process.env.SENTRY_ORG,
    project: process.env.SENTRY_PROJECT,

    // Only print logs for uploading source maps in CI
    silent: !process.env.CI,

    // Upload source maps in production builds only
    // In development, source maps are already available
    widenClientFileUpload: true,

    // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
    // This can increase your server load as well as your hosting bill.
    // Note: Check that the Sentry DSN is publicly available before enabling this option.
    tunnelRoute: "/monitoring",

    // Automatically tree-shake Sentry logger statements to reduce bundle size
    disableLogger: true,

    // Enables automatic instrumentation of Vercel Cron Monitors.
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,
  }),
);
