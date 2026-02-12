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
 * Setup PostHog mock for E2E tests
 *
 * Injects mock BEFORE page loads using addInitScript.
 * Captures all posthog.capture() calls synchronously.
 *
 * @param page - Playwright page instance
 * @returns PostHogFixture with helper methods
 */
export async function setupPostHogMock(page: Page): Promise<PostHogFixture> {
  // Inject mock before ANY page load
  await page.addInitScript(() => {
    // Capture array stored on window
    (window as any).__capturedPostHogEvents = [];

    // Mock PostHog object
    (window as any).posthog = {
      capture: (eventName: string, properties: any) => {
        (window as any).__capturedPostHogEvents.push({
          eventName,
          properties,
          timestamp: Date.now()
        });
      },
      init: () => {},
      identify: () => {},
      reset: () => {},
      __loaded: true, // Critical: App checks this flag
    };
  });

  // Return helper methods
  return {
    getCapturedEvents: () =>
      page.evaluate(() => (window as any).__capturedPostHogEvents || []),

    clearEvents: () =>
      page.evaluate(() => { (window as any).__capturedPostHogEvents = []; }),

    findEvent: async (eventName: string) => {
      const events = await page.evaluate(() =>
        (window as any).__capturedPostHogEvents || []
      );
      return events.find((e: any) => e.eventName === eventName);
    },

    assertEvent: async (eventName: string, properties?: Record<string, any>) => {
      const event = await page.evaluate(
        (name) => (window as any).__capturedPostHogEvents?.find((e: any) => e.eventName === name),
        eventName
      );

      if (!event) {
        const capturedEventNames = await page.evaluate(() =>
          (window as any).__capturedPostHogEvents?.map((e: any) => e.eventName) || []
        );
        throw new Error(
          `Event "${eventName}" not captured. Captured events: ${JSON.stringify(capturedEventNames)}`
        );
      }

      if (properties) {
        // Verify properties match
        for (const [key, expectedValue] of Object.entries(properties)) {
          const actualValue = event.properties[key];

          // Handle expect.any() matchers
          if (typeof expectedValue === 'object' && expectedValue !== null && 'asymmetricMatch' in expectedValue) {
            // This is a jest/playwright matcher like expect.any(Number)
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
    }
  };
}
