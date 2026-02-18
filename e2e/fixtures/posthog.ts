/**
 * PostHog E2E Test Fixture
 *
 * Uses Playwright network-level route interception to capture PostHog events.
 * This replaces the previous client-side addInitScript mock, allowing real PostHog
 * code paths to execute while capturing events locally and preventing them from
 * being sent to PostHog servers.
 *
 * PostHog sends batched events as JSON arrays to:
 *   - https://*.posthog.com/e/
 *   - https://*.posthog.com/batch/
 *   - https://*.posthog.com/capture/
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
 * Setup PostHog interception for E2E tests using Playwright's route API.
 *
 * Intercepts real PostHog HTTP requests at the network level, extracts event
 * payloads, and aborts the requests so nothing is sent to PostHog servers.
 *
 * @param page - Playwright page instance
 * @returns PostHogFixture with helper methods
 */
export async function setupPostHogInterception(page: Page): Promise<PostHogFixture> {
  const capturedEvents: CapturedEvent[] = [];

  // Intercept all PostHog ingestion endpoints
  await page.route(
    /posthog\.com\/(e|batch|capture)\//,
    async (route) => {
      try {
        const request = route.request();
        const postData = request.postData();

        if (postData) {
          let parsed: unknown;

          // PostHog sends either JSON or base64-encoded JSON
          try {
            parsed = JSON.parse(postData);
          } catch {
            // Try base64 decode (PostHog sometimes uses `data=<base64>`)
            const match = postData.match(/^data=(.+)$/);
            if (match) {
              try {
                parsed = JSON.parse(Buffer.from(match[1], "base64").toString("utf-8"));
              } catch {
                // Ignore unparseable payload
              }
            }
          }

          // PostHog batch endpoint sends { batch: [...] }; capture endpoint sends single event
          const events: unknown[] = [];
          if (parsed && typeof parsed === "object" && "batch" in (parsed as Record<string, unknown>)) {
            const batch = (parsed as Record<string, unknown>).batch;
            if (Array.isArray(batch)) events.push(...batch);
          } else if (Array.isArray(parsed)) {
            events.push(...parsed);
          } else if (parsed && typeof parsed === "object" && "event" in (parsed as Record<string, unknown>)) {
            events.push(parsed);
          }

          for (const ev of events) {
            if (ev && typeof ev === "object" && "event" in (ev as Record<string, unknown>)) {
              const typedEv = ev as Record<string, unknown>;
              capturedEvents.push({
                eventName: typedEv.event as string,
                properties: (typedEv.properties as Record<string, any>) ?? {},
                timestamp: Date.now(),
              });
            }
          }
        }
      } catch {
        // Silently ignore parse errors — never block test execution
      }

      // Abort the request so nothing reaches PostHog servers
      await route.abort();
    }
  );

  return {
    getCapturedEvents: async () => [...capturedEvents],

    clearEvents: async () => {
      capturedEvents.length = 0;
    },

    findEvent: async (eventName: string) => {
      return capturedEvents.find((e) => e.eventName === eventName);
    },

    assertEvent: async (eventName: string, properties?: Record<string, any>) => {
      const event = capturedEvents.find((e) => e.eventName === eventName);

      if (!event) {
        const eventNames = capturedEvents.map((e) => e.eventName);
        throw new Error(
          `Event "${eventName}" not captured. Captured events: ${JSON.stringify(eventNames)}`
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
