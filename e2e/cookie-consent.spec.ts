/**
 * E2E Tests — Cookie Consent Banner
 *
 * Tests the GDPR cookie consent banner that appears on first visit
 * for all user types (anonymous, free, paid) via root layout.
 *
 * User types covered:
 * - Anonymous: ✅ tested below (landing page, no auth required)
 * - Free tier: ✅ tested below (authenticated user on /trackers)
 * - Paid tier: N/A — banner behavior is identical across all tiers;
 *   free tier test fully exercises the shared code path in root layout
 *
 * Flows: E21 (first visit), E22 (return visit)
 * Source: CC1, CC2 in user-flow-map.md §2.4
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad } from "./helpers/wait";

const CONSENT_KEY = "cookie-consent";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Clear the cookie-consent key from localStorage so the banner will appear. */
async function clearConsent(page: import("@playwright/test").Page) {
  await page.evaluate((key) => localStorage.removeItem(key), CONSENT_KEY);
}

/** Read the current consent value from localStorage. */
async function readConsent(
  page: import("@playwright/test").Page
): Promise<string | null> {
  return page.evaluate(
    (key) => localStorage.getItem(key),
    CONSENT_KEY
  );
}

// ---------------------------------------------------------------------------
// Flow E21 — First Visit: Banner Appears (Anonymous)
// ---------------------------------------------------------------------------

test.describe("Cookie consent banner — first visit (anonymous) [E21]", () => {
  // Anonymous: ✅ tested below
  // Free tier: ✅ tested in separate describe block below
  // Paid tier: N/A — identical code path; free tier test covers it

  test.beforeEach(async ({ page }) => {
    // Ensure no prior consent so banner renders
    await page.goto("/");
    await clearConsent(page);
    // Reload so CookieConsentBanner reads fresh localStorage on mount
    await page.reload();
  });

  test("banner appears on first visit when no consent exists [E21]", async ({
    page,
  }) => {
    // Flow: E21 — First visit, no consent cookie → banner visible

    await waitForComponentLoad(page, "cookie-consent");

    const banner = page.getByTestId("cookie-consent-loaded");
    await expect(banner).toBeVisible();
    await expect(banner).toHaveAttribute("role", "dialog");
    await expect(banner).toHaveAttribute("aria-label", "Cookie consent");
  });

  test("Accept All hides banner and sets localStorage to accepted [E21]", async ({
    page,
  }) => {
    // Flow: E21 — Click Accept All → banner hidden, localStorage set

    await waitForComponentLoad(page, "cookie-consent");
    await expect(page.getByTestId("cookie-consent-loaded")).toBeVisible();

    await page.getByRole("button", { name: "Accept All" }).click();

    // Banner must no longer be in the DOM
    await expect(page.getByTestId("cookie-consent-loaded")).not.toBeVisible();

    // localStorage must reflect accepted consent
    const consent = await readConsent(page);
    expect(consent).toBe("accepted");
  });

  test("Decline hides banner and sets localStorage to declined [E21]", async ({
    page,
  }) => {
    // Flow: E21 — Click Decline → banner hidden, localStorage set

    await waitForComponentLoad(page, "cookie-consent");
    await expect(page.getByTestId("cookie-consent-loaded")).toBeVisible();

    await page.getByRole("button", { name: "Decline" }).click();

    // Banner must no longer be in the DOM
    await expect(page.getByTestId("cookie-consent-loaded")).not.toBeVisible();

    // localStorage must reflect declined consent
    const consent = await readConsent(page);
    expect(consent).toBe("declined");
  });

  test("Learn more link navigates to /privacy#cookies [E21]", async ({
    page,
  }) => {
    // Flow: E21 — Click "Learn more" → navigate to /privacy#cookies

    await waitForComponentLoad(page, "cookie-consent");
    await expect(page.getByTestId("cookie-consent-loaded")).toBeVisible();

    const learnMoreLink = page.getByRole("link", { name: "Learn more" });
    await expect(learnMoreLink).toBeVisible();
    await expect(learnMoreLink).toHaveAttribute("href", "/privacy#cookies");
  });
});

// ---------------------------------------------------------------------------
// Flow E22 — Return Visit: Banner Does Not Appear (Anonymous)
// ---------------------------------------------------------------------------

test.describe("Cookie consent banner — return visit (anonymous) [E22]", () => {
  // Anonymous: ✅ tested below
  // Free tier: ✅ tested in separate describe block below
  // Paid tier: N/A — identical code path

  test("banner does not appear when consent is already accepted [E22]", async ({
    page,
  }) => {
    // Flow: E22 — consent already set to 'accepted' → banner hidden on load

    // Pre-set consent before navigating so the banner never shows
    await page.goto("/");
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [CONSENT_KEY, "accepted"] as [string, string]
    );
    await page.reload();

    // Banner must not be visible — neither loading nor loaded state
    // Loading state disappears immediately after hydration
    // Loaded state never renders (consent already set)
    const banner = page.getByTestId("cookie-consent-loaded");
    await expect(banner).not.toBeVisible();
  });

  test("banner does not appear when consent is already declined [E22]", async ({
    page,
  }) => {
    // Flow: E22 — consent already set to 'declined' → banner hidden on load

    await page.goto("/");
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [CONSENT_KEY, "declined"] as [string, string]
    );
    await page.reload();

    const banner = page.getByTestId("cookie-consent-loaded");
    await expect(banner).not.toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// Flow E21 + E22 — Authenticated (Free Tier) User
// ---------------------------------------------------------------------------

test.describe("Cookie consent banner — authenticated free-tier user [E21, E22]", () => {
  // Anonymous: ✅ covered above
  // Free tier: ✅ tested below
  // Paid tier: N/A — identical code path

  test("banner appears for authenticated user on first visit [E21]", async ({
    page,
    authenticatedUser,
  }) => {
    // Flow: E21 — authenticated free-tier user, no prior consent → banner visible

    await page.goto("/trackers");
    // Clear consent after landing (authenticatedUser fixture may set localStorage)
    await clearConsent(page);
    await page.reload();

    await waitForComponentLoad(page, "cookie-consent");

    const banner = page.getByTestId("cookie-consent-loaded");
    await expect(banner).toBeVisible();

    // Suppress unused variable warning — fixture is required for auth
    void authenticatedUser;
  });

  test("authenticated user accepting consent hides banner and sets localStorage [E21]", async ({
    page,
    authenticatedUser,
  }) => {
    // Flow: E21 — authenticated free-tier user clicks Accept All

    await page.goto("/trackers");
    await clearConsent(page);
    await page.reload();

    await waitForComponentLoad(page, "cookie-consent");
    await expect(page.getByTestId("cookie-consent-loaded")).toBeVisible();

    await page.getByRole("button", { name: "Accept All" }).click();

    await expect(page.getByTestId("cookie-consent-loaded")).not.toBeVisible();

    const consent = await readConsent(page);
    expect(consent).toBe("accepted");

    void authenticatedUser;
  });

  test("authenticated user declining consent hides banner and sets localStorage [E21]", async ({
    page,
    authenticatedUser,
  }) => {
    // Flow: E21 — authenticated free-tier user clicks Decline

    await page.goto("/trackers");
    await clearConsent(page);
    await page.reload();

    await waitForComponentLoad(page, "cookie-consent");
    await expect(page.getByTestId("cookie-consent-loaded")).toBeVisible();

    await page.getByRole("button", { name: "Decline" }).click();

    await expect(page.getByTestId("cookie-consent-loaded")).not.toBeVisible();

    const consent = await readConsent(page);
    expect(consent).toBe("declined");

    void authenticatedUser;
  });

  test("banner does not reappear for authenticated user on return visit [E22]", async ({
    page,
    authenticatedUser,
  }) => {
    // Flow: E22 — authenticated free-tier user already consented → banner absent

    await page.goto("/trackers");
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [CONSENT_KEY, "accepted"] as [string, string]
    );
    await page.reload();

    const banner = page.getByTestId("cookie-consent-loaded");
    await expect(banner).not.toBeVisible();

    void authenticatedUser;
  });
});

// ---------------------------------------------------------------------------
// Flow E21 — localStorage persistence across navigation
// ---------------------------------------------------------------------------

test.describe("Cookie consent localStorage persistence [E21]", () => {
  // Anonymous: ✅ tested below
  // Free tier: N/A — persistence is a browser localStorage concern independent of auth
  // Paid tier: N/A — same reason

  test("accepted consent persists after page navigation [E21]", async ({
    page,
  }) => {
    // Flow: E21 — accept consent, navigate to another page, banner stays hidden

    await page.goto("/");
    await clearConsent(page);
    await page.reload();

    await waitForComponentLoad(page, "cookie-consent");
    await page.getByRole("button", { name: "Accept All" }).click();
    await expect(page.getByTestId("cookie-consent-loaded")).not.toBeVisible();

    // Navigate to another public page
    await page.goto("/explore");

    // Banner must remain hidden on the new page
    const banner = page.getByTestId("cookie-consent-loaded");
    await expect(banner).not.toBeVisible();

    // Consent value must persist
    const consent = await readConsent(page);
    expect(consent).toBe("accepted");
  });

  test("declined consent persists after page navigation [E21]", async ({
    page,
  }) => {
    // Flow: E21 — decline consent, navigate to another page, banner stays hidden

    await page.goto("/");
    await clearConsent(page);
    await page.reload();

    await waitForComponentLoad(page, "cookie-consent");
    await page.getByRole("button", { name: "Decline" }).click();
    await expect(page.getByTestId("cookie-consent-loaded")).not.toBeVisible();

    await page.goto("/pricing");

    const banner = page.getByTestId("cookie-consent-loaded");
    await expect(banner).not.toBeVisible();

    const consent = await readConsent(page);
    expect(consent).toBe("declined");
  });
});
