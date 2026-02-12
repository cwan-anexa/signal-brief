import { Page, expect } from "@playwright/test";
import { CapturedEvent } from "../fixtures/posthog";

/**
 * Mock PostHog for tests not using fixtures
 *
 * @param page - Playwright page
 */
export async function mockPostHog(page: Page): Promise<void> {
  await page.addInitScript(() => {
    (window as any).__capturedPostHogEvents = [];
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
      __loaded: true,
    };
  });
}

/**
 * Get captured PostHog events
 */
export async function getCapturedEvents(page: Page): Promise<CapturedEvent[]> {
  return page.evaluate(() => (window as any).__capturedPostHogEvents || []);
}

/**
 * Clear captured events
 */
export async function clearCapturedEvents(page: Page): Promise<void> {
  await page.evaluate(() => { (window as any).__capturedPostHogEvents = []; });
}

/**
 * Find specific event by name
 */
export async function findEvent(
  page: Page,
  eventName: string
): Promise<CapturedEvent | undefined> {
  const events = await getCapturedEvents(page);
  return events.find((e) => e.eventName === eventName);
}

/**
 * Assert event was captured with optional property matching
 */
export async function assertEventCaptured(
  page: Page,
  eventName: string,
  properties?: Record<string, any>
): Promise<void> {
  const event = await findEvent(page, eventName);

  if (!event) {
    const allEvents = await getCapturedEvents(page);
    throw new Error(
      `Event "${eventName}" not captured. Captured: ${JSON.stringify(allEvents.map(e => e.eventName))}`
    );
  }

  if (properties) {
    expect(event.properties).toMatchObject(properties);
  }
}
