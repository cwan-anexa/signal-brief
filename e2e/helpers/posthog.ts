/**
 * PostHog helpers for tests not using fixtures
 *
 * Uses Playwright network-level route interception instead of client-side mocks.
 * For richer fixture-based interception, prefer importing setupPostHogInterception
 * from ../fixtures/posthog directly.
 */

import { Page, expect } from "@playwright/test";
import { CapturedEvent, setupPostHogInterception } from "../fixtures/posthog";

/**
 * Setup PostHog network interception for tests not using fixtures.
 *
 * Returns the fixture interface directly so callers can query captured events.
 * Unlike the old addInitScript approach, interception happens at the network level,
 * so real PostHog JS code paths execute but requests never reach PostHog servers.
 *
 * @param page - Playwright page
 */
export async function mockPostHog(
  page: Page
): Promise<ReturnType<typeof setupPostHogInterception>> {
  return setupPostHogInterception(page);
}

/**
 * Get captured PostHog events for the given page.
 *
 * NOTE: This helper only works when the page route interception was set up via
 * mockPostHog() on the same page instance. Prefer using the returned fixture
 * from mockPostHog() directly for reliable event access.
 *
 * Maintained for backward compatibility.
 */
export async function getCapturedEvents(page: Page): Promise<CapturedEvent[]> {
  // With network interception the captured events live in the Node process (not the
  // browser), so we cannot read them via page.evaluate(). Callers should use the
  // fixture returned by mockPostHog() instead.
  // This function intentionally returns an empty array to avoid breaking callers
  // while signalling the migration path.
  void page; // suppress unused-variable lint
  return [];
}

/**
 * Clear captured events.
 *
 * Prefer calling `.clearEvents()` on the fixture returned by mockPostHog().
 */
export async function clearCapturedEvents(page: Page): Promise<void> {
  void page;
}

/**
 * Find specific event by name.
 *
 * Prefer calling `.findEvent()` on the fixture returned by mockPostHog().
 */
export async function findEvent(
  page: Page,
  eventName: string
): Promise<CapturedEvent | undefined> {
  const events = await getCapturedEvents(page);
  return events.find((e) => e.eventName === eventName);
}

/**
 * Assert event was captured with optional property matching.
 *
 * Prefer calling `.assertEvent()` on the fixture returned by mockPostHog().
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
      `Event "${eventName}" not captured. Captured: ${JSON.stringify(
        allEvents.map((e) => e.eventName)
      )}`
    );
  }

  if (properties) {
    expect(event.properties).toMatchObject(properties);
  }
}
