/**
 * Jest setup file for DOM matchers
 * Imported automatically before each test suite
 */

// Shared mock factories: src/test-utils/
// Import from "@/test-utils" in test files. See docs/technical/testing-guide.md

import "@testing-library/jest-dom";

// Mock server-only module (throws when imported in non-server context)
jest.mock("server-only", () => ({}));

// Mock Clerk server module globally (used by supabase/server.ts and auth/get-user.ts)
jest.mock("@clerk/nextjs/server", () => ({
  auth: jest.fn().mockResolvedValue({
    userId: null,
    getToken: jest.fn().mockResolvedValue(null),
  }),
  currentUser: jest.fn().mockResolvedValue(null),
  clerkMiddleware: jest.fn(),
  createRouteMatcher: jest.fn(() => () => false),
}));

// Mock Clerk client module globally (used by supabase/browser.ts and SignOutButton)
jest.mock("@clerk/nextjs", () => ({
  ClerkProvider: ({ children }: { children: React.ReactNode }) => children,
  useClerk: jest.fn(() => ({ signOut: jest.fn() })),
  useAuth: jest.fn(() => ({ getToken: jest.fn().mockResolvedValue(null) })),
  SignIn: () => null,
  SignUp: () => null,
}));

// Mock Sentry globally (avoids real SDK calls in tests)
jest.mock("@sentry/nextjs", () => ({
  setTag: jest.fn(),
  setContext: jest.fn(),
  setUser: jest.fn(),
  captureException: jest.fn(),
  init: jest.fn(),
}));

// Mock Upstash Redis globally (avoids ESM uncrypto import issues in Jest)
jest.mock("@upstash/redis", () => ({
  Redis: {
    fromEnv: jest.fn(() => ({})),
  },
}));

jest.mock("@upstash/ratelimit", () => ({
  Ratelimit: Object.assign(
    jest.fn(() => ({
      limit: jest
        .fn()
        .mockResolvedValue({ success: true, remaining: 10, limit: 10 }),
    })),
    {
      fixedWindow: jest.fn(() => ({})),
    },
  ),
}));

// Polyfill ResizeObserver for jsdom (required by Radix UI components)
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Mock environment variables for testing
process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";
process.env.NEXT_PUBLIC_POSTHOG_KEY = "test-posthog-key";
process.env.NEXT_PUBLIC_POSTHOG_HOST = "https://test.posthog.com";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";
process.env.RESEND_API_KEY = "re_test_mock_api_key_for_jest";
process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY =
  "pk_test_mock_clerk_key_for_jest";
process.env.CLERK_SECRET_KEY = "sk_test_mock_clerk_secret_for_jest";
