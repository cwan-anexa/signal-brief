/**
 * PostHog E2E Test Fixture
 *
 * Uses page.exposeFunction() + page.addInitScript() to intercept posthog.capture()
 * at the JavaScript level.
 *
 * Why not network route interception?
 *   posthog-js ESM (import posthog from "posthog-js") never sets window.posthog.
 *   The singleton lives in a module-private closure, not on window. Network
 *   interception also requires batching to be off. We fix both in app code.
 *
 * Why not Object.defineProperty on window.posthog?
 *   The defineProperty setter is never called because posthog-js ESM does not
 *   assign to window.posthog. Only the CDN snippet (array.js) does that.
 *
 * Correct approach:
 *   1. `NEXT_PUBLIC_IS_E2E=true` baked into the production build makes posthog.ts
 *      expose the singleton at window.__posthog and disables bot-detection +
 *      request batching.
 *   2. exposeFunction bridges browser→Node.js so captured events are available
 *      in Node.js without page.evaluate().
 *   3. addInitScript polls for window.__posthog (set by initPostHog()) and
 *      replaces posthog.capture with a spy that calls window.__capturePostHogEvent.
 *
 * Flow:
 *   1. exposeFunction creates window.__capturePostHogEvent() — calls Node.js
 *   2. addInitScript polls for window.__posthog every 50 ms
 *   3. When posthog.init() runs and sets window.__posthog, polling succeeds
 *   4. posthog.capture is replaced with a spy
 *   5. assertEvent reads from the Node.js capturedEvents array — always fresh
 */

import { Page } from "@playwright/test";
import { expect } from "@playwright/test";

export interface CapturedEvent {
  eventName: string;
  properties: Record<string, any>;
  timestamp: number;
}

export interface PostHogFixture {
  getCapturedEvents(): Promise<CapturedEvent[]>;
  clearEvents(): Promise<void>;
  findEvent(eventName: string): Promise<CapturedEvent | undefined>;
  assertEvent(eventName: string, properties?: Record<string, any>): Promise<void>;
}

/**
 * Setup PostHog interception for E2E tests.
 *
 * Requires NEXT_PUBLIC_IS_E2E=true to be baked into the production build.
 * This flag makes posthog.ts expose the singleton at window.__posthog and
 * disables bot detection / request batching.
 *
 * @param page - Playwright page instance
 * @returns PostHogFixture with helper methods
 */
export async function setupPostHogInterception(page: Page): Promise<PostHogFixture> {
  const capturedEvents: CapturedEvent[] = [];

  // Expose a Node.js callback into the browser's global scope.
  // Persists across page navigations — browser pushes events directly into
  // our Node.js array without needing page.evaluate().
  await page.exposeFunction(
    "__capturePostHogEvent",
    (eventName: string, props: Record<string, unknown>) => {
      capturedEvents.push({
        eventName,
        properties: (props as Record<string, any>) ?? {},
        timestamp: Date.now(),
      });
    }
  );

  // Install capture spy before page scripts run (runs on every navigation).
  // Polls for window.__posthog which is set by posthog.ts after posthog.init()
  // when NEXT_PUBLIC_IS_E2E=true.
  await page.addInitScript(() => {
    function installCaptureSpy(ph: any) {
      if (!ph || ph.__e2eIntercepted) return;
      ph.__e2eIntercepted = true;

      ph.capture = function (eventName: string, props: Record<string, unknown>) {
        if (typeof (window as any).__capturePostHogEvent === "function") {
          (window as any).__capturePostHogEvent(eventName, props || {});
        }
      };

      // No-op flush — capture is intercepted before batching
      ph.flush = function () {};
    }

    // Poll for window.__posthog (set by posthog.ts in E2E mode after init).
    // 50ms interval, 60s timeout — PostHog initialises in the first useEffect.
    const interval = setInterval(() => {
      const ph = (window as any).__posthog;
      if (ph && ph.__loaded && !ph.__e2eIntercepted) {
        clearInterval(interval);
        installCaptureSpy(ph);
      }
    }, 50);
    setTimeout(() => clearInterval(interval), 60000);
  });

  return {
    getCapturedEvents: async () => [...capturedEvents],

    clearEvents: async () => {
      capturedEvents.length = 0;
    },

    findEvent: async (eventName: string) => {
      return capturedEvents.find((e) => e.eventName === eventName);
    },

    assertEvent: async (eventName: string, properties?: Record<string, any>) => {
      // Poll up to 5 seconds. Events are pushed synchronously via exposeFunction
      // when posthog.capture() is called, but there may be slight async overhead
      // from the browser→Node bridge.
      const deadline = Date.now() + 5000;
      let event: CapturedEvent | undefined;

      while (Date.now() < deadline) {
        event = capturedEvents.find((e) => e.eventName === eventName);
        if (event) break;
        await new Promise((r) => setTimeout(r, 200));
      }

      if (!event) {
        const eventNames = capturedEvents.map((e) => e.eventName);

        // Diagnostic: check browser-side PostHog state to help debug
        let diagnostic = "unavailable";
        try {
          diagnostic = await page.evaluate(() =>
            JSON.stringify({
              posthogOnWindow: !!(window as any).__posthog,
              posthogLoaded: (window as any).__posthog?.__loaded,
              e2eIntercepted: (window as any).__posthog?.__e2eIntercepted,
              captureType: typeof (window as any).__posthog?.capture,
              hasExposeFn: typeof (window as any).__capturePostHogEvent,
            })
          );
        } catch {
          /* ignore */
        }

        throw new Error(
          `Event "${eventName}" not captured.\n` +
            `  Node.js capturedEvents: ${JSON.stringify(eventNames)}\n` +
            `  Browser PostHog state: ${diagnostic}\n` +
            `  Tip: ensure NEXT_PUBLIC_IS_E2E=true is in .env.local and you have rebuilt (pnpm build).`
        );
      }

      if (properties) {
        for (const [key, expectedValue] of Object.entries(properties)) {
          const actualValue = event.properties[key];

          // Support playwright/jest asymmetric matchers (e.g. expect.any(Number))
          if (
            typeof expectedValue === "object" &&
            expectedValue !== null &&
            "asymmetricMatch" in expectedValue
          ) {
            expect(actualValue).toEqual(expectedValue);
          } else if (actualValue !== expectedValue) {
            throw new Error(
              `Event "${eventName}" property mismatch:\n` +
                `  Expected "${key}": ${JSON.stringify(expectedValue)}\n` +
                `  Received "${key}": ${JSON.stringify(actualValue)}`
            );
          }
        }
      }
    },
  };
}

// Backward-compatible alias
export { setupPostHogInterception as setupPostHogMock };
