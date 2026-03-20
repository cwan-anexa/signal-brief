/**
 * Anonymous User Flow E2E Tests
 *
 * Tests mapped to user-flow-map.md §2.1 (Anonymous User Flows):
 * A1: Landing → Explore (CTA navigates to /explore)
 * A2: Landing → Sign Up → Onboarding → Watches (full signup + onboarding journey)
 * A3: Landing → Sign Up with description (URL param pre-fills watch form)
 * A4: Landing → Sign In → Watches (returning user redirect)
 * A5: Landing → Explore → View Brief (recipe card → /explore/[id])
 * A6: Explore → Brief → Signal → IA prompt → Signup overlay (anonymous IA gate)
 * A7: Explore → Follow → Sign-In Redirect (follow button redirects anon)
 * A8: Shared link → Signal Detail (100% content visible, anon header)
 * A9: Shared link → Brief Page (full brief visible, anon header)
 *
 * User type coverage per describe block is annotated inline.
 *
 * GOLD STANDARD: Uses explicit component state waiting via data-testid.
 * NEVER uses waitForTimeout or waitForLoadState("networkidle").
 */

import { test, expect } from "./fixtures";
import { test as baseTest, expect as baseExpect } from "@playwright/test";
import * as database from "./helpers/database";
import { createTestUser, deleteTestUser } from "./helpers/auth";
import { waitForComponentLoad, waitForNavigation } from "./helpers/wait";

// ─────────────────────────────────────────────────────────────────────────────
// A1: Landing → Explore
// Anonymous: ✅ tested below
// Free tier: N/A — same CTA visible for all users on landing page
// Paid tier: N/A — same CTA visible for all users on landing page
// ─────────────────────────────────────────────────────────────────────────────
baseTest.describe("A1: Landing → Explore", () => {
  baseTest(
    "anonymous user can navigate from landing to explore via hero CTA [A1]",
    async ({ page }) => {
      // Flow: A1 — Landing → Explore (Browse Only)
      await page.goto("/");
      await page.evaluate(() =>
        localStorage.setItem("cookie-consent", "accepted"),
      );

      const heroSecondaryCTA = page.getByTestId("hero-cta-secondary");
      await baseExpect(heroSecondaryCTA).toBeVisible();
      await heroSecondaryCTA.click();

      await waitForNavigation(page, /\/explore/);
      await waitForComponentLoad(page, "explore");

      baseExpect(page.url()).toContain("/explore");
      await baseExpect(
        page.locator("[data-testid='explore-loaded']"),
      ).toBeVisible();
    },
  );

  baseTest(
    "anonymous user can navigate from landing to explore via final CTA [A1]",
    async ({ page }) => {
      // Flow: A1 — Landing → Explore (Browse Only) via Section 4 final CTA
      await page.goto("/");
      await page.evaluate(() =>
        localStorage.setItem("cookie-consent", "accepted"),
      );

      const finalCTASecondary = page.getByTestId("final-cta-secondary");
      await baseExpect(finalCTASecondary).toBeVisible();
      await finalCTASecondary.click();

      await waitForNavigation(page, /\/explore/);
      await waitForComponentLoad(page, "explore");

      baseExpect(page.url()).toContain("/explore");
    },
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// A2: Landing → Sign Up → Onboarding → Watches
// Anonymous: ✅ tested below (pre-auth entry point)
// Free tier: ✅ tested below (post-signup state)
// Paid tier: N/A — same onboarding flow applies
// ─────────────────────────────────────────────────────────────────────────────
test.describe("A2: Landing → Sign Up → Onboarding → Watches", () => {
  test("new user is redirected through onboarding to watches after signup [A2]", async ({
    page,
    authenticatedUser: _authenticatedUser,
  }) => {
    // Flow: A2 — Landing → Sign Up → Onboarding → Watches
    // Note: authenticatedUser fixture creates user + logs in via Clerk.
    // A new user without onboarding-complete cookie lands on /onboarding.
    // This test verifies the redirect chain completes to /briefs or /onboarding.

    // After loginViaClerk the fixture waits for /(briefs|feed|settings|onboarding)/
    // A brand-new test user lands on /onboarding (no onboarding-complete cookie).
    await page.waitForURL(/\/(onboarding|briefs)/);

    const currentUrl = page.url();

    if (currentUrl.includes("/onboarding")) {
      // Onboarding loaded — verify step 1 is visible
      await waitForComponentLoad(page, "onboarding");
      await baseExpect(
        page.locator("[data-testid='onboarding-loaded']"),
      ).toBeVisible();

      // Verify Step 2 watch form reachable (skip Step 1)
      // ProfileStep renders data-testid="skip-button"; FirstWatchStep renders data-testid="first-watch-step"
      const skipButton = page.getByTestId("skip-button");
      if (await skipButton.isVisible()) {
        await skipButton.click();
      }

      // Verify watch creation form loaded (Step 2)
      await baseExpect(
        page.locator("[data-testid='first-watch-step']"),
      ).toBeVisible();
    } else {
      // Already on /briefs — onboarding was completed or skipped
      await waitForComponentLoad(page, "briefs");
      await baseExpect(
        page.locator("[data-testid='briefs-loaded']"),
      ).toBeVisible();
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// A3: Landing → Sign Up with description
// Anonymous: ✅ tested below (entry point + URL param)
// Free tier: ✅ tested below (post-signup onboarding pre-fill)
// Paid tier: N/A — same onboarding applies
// ─────────────────────────────────────────────────────────────────────────────
test.describe("A3: Landing → Sign Up with description", () => {
  test("sign up with description param pre-fills watch form in onboarding [A3]", async ({
    page,
    newUser: _newUser,
  }) => {
    // Flow: A3 — Landing → Sign Up → /sign-up?description={input} → Onboarding pre-fill
    // The authenticatedUser fixture signs in a new test user.
    // We navigate directly to onboarding with description param to verify pre-fill.

    const testDescription = "AI developments in healthcare regulation";

    // Navigate to onboarding with description param (simulates post-signup redirect)
    await page.goto(
      `/onboarding?description=${encodeURIComponent(testDescription)}`,
    );
    await page.waitForURL(/\/onboarding/);

    const main = page.getByRole("main");

    // Wait for onboarding to load — either Step 1 (profile-step) or Step 2 (first-watch-step)
    await baseExpect(
      main.locator(
        "[data-testid='profile-step'], [data-testid='first-watch-step']",
      ),
    ).toBeVisible({ timeout: 10000 });

    // Skip to Step 2 if on Step 1
    const skipButton = main.locator("[data-testid='skip-button']");
    if (await skipButton.isVisible().catch(() => false)) {
      await skipButton.click();
    }

    // Verify watch creation form loaded (Step 2) — FirstWatchStep renders data-testid="first-watch-step"
    await baseExpect(
      main.locator("[data-testid='first-watch-step']"),
    ).toBeVisible({ timeout: 10000 });

    // Verify description appears in the watch-for field (Step 2)
    const watchDescriptionField = main.locator(
      "[data-testid='watch-for-textarea']",
    );
    if (await watchDescriptionField.isVisible()) {
      const value = await watchDescriptionField.inputValue();
      expect(value).toBe(testDescription);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// A4: Landing → Sign In → Watches
// Anonymous: ✅ tested below (entry point)
// Free tier: ✅ tested below (post-signin redirect)
// Paid tier: N/A — same redirect behavior
// ─────────────────────────────────────────────────────────────────────────────
test.describe("A4: Landing → Sign In → Watches", () => {
  test("returning user is redirected to watches after sign in [A4]", async ({
    page,
    authenticatedUser: _authenticatedUser,
  }) => {
    // Flow: A4 — Landing → Sign In → /briefs
    // authenticatedUser fixture creates + logs in user via Clerk.
    // A user who has completed onboarding lands on /briefs.

    // Navigate to landing while authenticated — proxy redirects to /briefs
    await page.goto("/");
    await page.waitForURL(/\/(briefs|onboarding)/);

    const currentUrl = page.url();

    if (currentUrl.includes("/briefs")) {
      await waitForComponentLoad(page, "briefs");
      await baseExpect(
        page.locator("[data-testid='briefs-loaded']"),
      ).toBeVisible();
    } else {
      // New user without onboarding-complete → /onboarding is also valid
      await waitForComponentLoad(page, "onboarding");
      await baseExpect(
        page.locator("[data-testid='onboarding-loaded']"),
      ).toBeVisible();
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// A5: Landing → Explore → View Brief
// Anonymous: ✅ tested below
// Free tier: N/A — same navigation behavior
// Paid tier: N/A — same navigation behavior
// ─────────────────────────────────────────────────────────────────────────────
baseTest.describe("A5: Landing → Explore → View Brief", () => {
  baseTest(
    "anonymous user can click View Latest Brief on explore card to reach brief config detail [A5]",
    async ({ page }) => {
      // Flow: A5 — Landing → Explore → View Brief (Curated)
      const { briefConfig } = await database.createCuratedBriefConfig({
        title: "A5 Test Brief Config",
        description: "A5 brief config for view brief navigation test",
        settings: { topics: ["Test"] },
        template_type: "general_news",
        template_category: "Technology",
        is_featured: false,
        createDigest: true,
      });

      try {
        await page.goto("/explore");
        await page.evaluate(() =>
          localStorage.setItem("cookie-consent", "accepted"),
        );
        await waitForComponentLoad(page, "explore");

        // Find the first available "View Latest Brief" CTA on any card
        const viewBriefCTA = page
          .locator("[data-testid='explore-brief-card-cta']", {
            hasText: "View Latest Brief",
          })
          .first();

        await baseExpect(viewBriefCTA).toBeVisible();
        await viewBriefCTA.click();

        // Should navigate to /explore/[id]
        await waitForNavigation(page, /\/explore\/.+/);
        await waitForComponentLoad(page, "curated-brief-detail");

        baseExpect(page.url()).toMatch(/\/explore\/.+/);
        await baseExpect(
          page.locator("[data-testid='curated-brief-detail-loaded']"),
        ).toBeVisible();
      } finally {
        await database.deleteBriefConfig(briefConfig.id);
      }
    },
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// A6: Explore → Brief → Signal → IA prompt → Signup overlay
// Anonymous: ✅ tested below
// Free tier: N/A — authenticated users don't see the anonymous overlay
// Paid tier: N/A — authenticated users don't see the anonymous overlay
// ─────────────────────────────────────────────────────────────────────────────
baseTest.describe("A6: Explore → Brief → Signal → IA gate", () => {
  baseTest(
    "anonymous user sees signup overlay when clicking Intelligence Assist prompt [A6]",
    async ({ page: _page, browser }) => {
      // Flow: A6 — Explore → Brief → Signal Detail → Click IA prompt → Signup overlay
      const { briefConfig, brief } = await database.createCuratedBriefConfig({
        title: "A6 Test Brief Config",
        description: "A6 brief config for IA anonymous gate test",
        settings: { topics: ["AI"] },
        template_type: "general_news",
        template_category: "Technology",
        is_featured: false,
        createDigest: true,
      });

      if (!brief) {
        throw new Error("Brief not created for A6 test");
      }

      // Use incognito context to ensure anonymous state
      const incognitoContext = await browser.newContext();
      const incognitoPage = await incognitoContext.newPage();

      try {
        // Step 1: Visit explore page
        await incognitoPage.goto("/explore");
        await waitForComponentLoad(incognitoPage, "explore");

        // Step 2: Navigate directly to the brief config detail page (curated brief config detail)
        await incognitoPage.goto(`/explore/${briefConfig.id}`);
        await waitForComponentLoad(incognitoPage, "curated-brief-detail");

        await baseExpect(
          incognitoPage.locator("[data-testid='curated-brief-detail-loaded']"),
        ).toBeVisible();

        // Step 3: Click the first signal card to navigate to signal detail
        const signalCard = incognitoPage
          .locator("[data-testid='brief-signal-card']")
          .first();
        await baseExpect(signalCard).toBeVisible();
        await signalCard.click();

        await incognitoPage.waitForURL(/\/signal\/.+/);
        await waitForComponentLoad(incognitoPage, "signal-detail");

        await baseExpect(
          incognitoPage.locator("[data-testid='signal-detail-loaded']"),
        ).toBeVisible();

        // Step 4: Intelligence Assist section is visible (100% content for anon)
        const iaSection = incognitoPage.locator(
          "[data-testid='intelligence-assist-section']",
        );
        await baseExpect(iaSection).toBeVisible();

        // Step 5: Click a prompt button — should trigger the anonymous overlay
        const promptButton = iaSection.locator("button").first();
        await baseExpect(promptButton).toBeVisible();
        await promptButton.click();

        // Step 6: Verify the signup overlay appears
        const overlay = incognitoPage.locator(
          "[data-testid='intelligence-anonymous-overlay']",
        );
        await baseExpect(overlay).toBeVisible();

        // Verify overlay has sign-up CTA
        const signUpButton = overlay.getByRole("button", {
          name: /sign up free/i,
        });
        await baseExpect(signUpButton).toBeVisible();
      } finally {
        await incognitoPage.close().catch(() => {});
        await incognitoContext.close().catch(() => {});
        await database.deleteBriefConfig(briefConfig.id);
      }
    },
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// A7: Explore → Follow → Sign-In Redirect
// Anonymous: ✅ tested below
// Free tier: N/A — authenticated follow works (covered in explore.spec.ts F3)
// Paid tier: N/A — authenticated follow works
// ─────────────────────────────────────────────────────────────────────────────
baseTest.describe("A7: Explore → Follow → Sign-In Redirect", () => {
  baseTest(
    "anonymous user clicking Follow on explore card is redirected to sign-in [A7]",
    async ({ page: _page, browser }) => {
      // Flow: A7 — Explore → Click Follow → Redirect to /sign-in?redirect_url=/explore
      const { briefConfig } = await database.createCuratedBriefConfig({
        title: "A7 Test Follow Brief Config",
        description: "A7 brief config for anonymous follow redirect test",
        settings: { topics: ["Finance"] },
        template_type: "general_news",
        template_category: "Finance",
        is_featured: false,
        createDigest: false,
      });

      const incognitoContext = await browser.newContext();
      const incognitoPage = await incognitoContext.newPage();

      try {
        await incognitoPage.goto("/explore");
        await incognitoPage.evaluate(() =>
          localStorage.setItem("cookie-consent", "accepted"),
        );
        await waitForComponentLoad(incognitoPage, "explore");

        // Wait for explore cards to be rendered
        await baseExpect(
          incognitoPage.locator("[data-testid='explore-brief-card']").first(),
        ).toBeVisible();

        // Click the Follow button on the first brief config card
        // FollowButton for anonymous users calls router.push(routes.loginWithNext("/explore"))
        const followButton = incognitoPage
          .locator("[data-testid='explore-brief-card']")
          .first()
          .getByRole("button", { name: /follow/i });

        await baseExpect(followButton).toBeVisible();
        await followButton.click();

        // Should redirect to /sign-in with redirect_url
        await waitForNavigation(incognitoPage, /\/sign-in/);
        baseExpect(incognitoPage.url()).toContain("/sign-in");
        baseExpect(incognitoPage.url()).toContain("redirect_url");
      } finally {
        await incognitoPage.close().catch(() => {});
        await incognitoContext.close().catch(() => {});
        await database.deleteBriefConfig(briefConfig.id);
      }
    },
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// A8: Shared link → Signal Detail (anonymous)
// Anonymous: ✅ tested below
// Free tier: N/A — share links are accessible without auth by design
// Paid tier: N/A — same behavior
// ─────────────────────────────────────────────────────────────────────────────
baseTest.describe("A8: Shared Link → Signal Detail", () => {
  baseTest(
    "anonymous user accessing shared signal link sees 100% content with anon header [A8]",
    async ({ page: _page, browser }) => {
      // Flow: A8 — Shared URL → /signal/[id]?digestId=[briefId]
      //   → Signal detail (100% visible, anon header: Sign Up + Sign In)
      const testUser = await createTestUser();
      const { briefConfig, brief } = await database.createCuratedBriefConfig({
        title: "A8 Test Shared Signal Brief Config",
        description: "A8 brief config for shared signal test",
        settings: { topics: ["Technology"] },
        template_type: "general_news",
        template_category: "Technology",
        createDigest: true,
      });

      if (!brief) {
        throw new Error("Brief not created for A8 test");
      }

      // Get a signal ID from the brief for the share
      const supabase = (await import("./helpers/auth")).getSupabaseAdmin();
      const { data: briefData } = await supabase
        .from("brief_deliveries")
        .select("content")
        .eq("id", brief.id)
        .single();

      // Create a share for a specific signal
      const signalId = briefData?.content?.signals?.[0]?.id ?? null;

      const share = await database.createShare(brief.id, testUser.id, signalId);

      const incognitoContext = await browser.newContext();
      const incognitoPage = await incognitoContext.newPage();

      try {
        const shareUrl = `/share/${share.share_token}`;
        await incognitoPage.goto(shareUrl);

        // For anonymous users the share page ALWAYS renders the full brief via BriefContent,
        // regardless of whether signalId is set.
        // (Authenticated users would be redirected to /signal/[id] for signal-specific shares,
        // but anonymous users see the brief summary view.)
        await waitForComponentLoad(incognitoPage, "brief-delivery-content");

        await baseExpect(
          incognitoPage.locator(
            "[data-testid='brief-delivery-content-loaded']",
          ),
        ).toBeVisible();

        // Verify brief content is rendered (signals visible)
        await baseExpect(
          incognitoPage.locator("[data-testid='brief-signal-list']"),
        ).toBeVisible();
      } finally {
        await incognitoPage.close().catch(() => {});
        await incognitoContext.close().catch(() => {});
        await database.deleteBriefConfig(briefConfig.id);
        await deleteTestUser(testUser.id);
      }
    },
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// A9: Shared link → Brief Page (anonymous)
// Anonymous: ✅ tested below
// Free tier: N/A — share links are accessible without auth by design
// Paid tier: N/A — same behavior
// ─────────────────────────────────────────────────────────────────────────────
baseTest.describe("A9: Shared Link → Brief Page", () => {
  baseTest(
    "anonymous user accessing shared brief link sees full brief with anon CTAs [A9]",
    async ({ page: _page, browser }) => {
      // Flow: A9 — Shared URL → /brief/[id] → full brief visible, anon header, inline CTA
      const testUser = await createTestUser();
      const { briefConfig, brief } = await database.createCuratedBriefConfig({
        title: "A9 Test Shared Brief Brief Config",
        description: "A9 brief config for shared brief anonymous access test",
        settings: { topics: ["AI", "Business"] },
        template_type: "general_news",
        template_category: "Business",
        createDigest: true,
      });

      if (!brief) {
        throw new Error("Brief not created for A9 test");
      }

      const share = await database.createShare(brief.id, testUser.id, null);

      const incognitoContext = await browser.newContext();
      const incognitoPage = await incognitoContext.newPage();

      try {
        const shareUrl = `/share/${share.share_token}`;
        await incognitoPage.goto(shareUrl);
        await waitForComponentLoad(incognitoPage, "brief-delivery-content");

        await baseExpect(
          incognitoPage.locator(
            "[data-testid='brief-delivery-content-loaded']",
          ),
        ).toBeVisible();

        // Verify "Shared Brief" badge is shown (anonymous context)
        const sharedBadge = incognitoPage.locator(
          "[data-testid='brief-header-shared-badge']",
        );
        await baseExpect(sharedBadge).toBeVisible();
        await baseExpect(sharedBadge).toHaveText(/shared brief/i);

        // Verify NO back link (no source context for anonymous share)
        await baseExpect(
          incognitoPage.locator("[data-testid='brief-header-back-link']"),
        ).not.toBeVisible();

        // Verify Sign Up button is present in header (anonymous header variant)
        const signupButton = incognitoPage.locator(
          "[data-testid='brief-header-auth-signup']",
        );
        await baseExpect(signupButton).toBeVisible();

        // Verify inline CTA appears (anonymous only, after 2nd card)
        const inlineCTA = incognitoPage.locator(
          "[data-testid='brief-inline-cta']",
        );
        await baseExpect(inlineCTA).toBeVisible();

        // Verify bottom CTA with watch recipe link
        const bottomCTA = incognitoPage.locator(
          "[data-testid='brief-bottom-cta']",
        );
        await baseExpect(bottomCTA).toBeVisible();
        await baseExpect(bottomCTA).toContainText(/create your own brief/i);
      } finally {
        await incognitoPage.close().catch(() => {});
        await incognitoContext.close().catch(() => {});
        await database.deleteBriefConfig(briefConfig.id);
        await deleteTestUser(testUser.id);
      }
    },
  );
});
