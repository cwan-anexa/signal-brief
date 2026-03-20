/**
 * Share Page E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * E9: Shared signal link (anonymous access to shared brief)
 * E10: Shared brief link (anonymous access)
 * E16/E17: Share flows (share creation and access)
 *
 * Authenticated Flow (A10):
 * - Authenticated user visiting signal share → redirect to /signal/[id]?digestId=[briefId]
 * - Authenticated user visiting brief share → redirect to /brief/[briefConfigId]
 *
 * NOTE: Run with --workers=1 to avoid race conditions:
 *   pnpm exec playwright test e2e/share-page.spec.ts --workers=1
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import { test as baseTest, expect as baseExpect } from "@playwright/test";
import * as database from "./helpers/database";
import { createTestUser, deleteTestUser } from "./helpers/auth";
import { waitForComponentLoad } from "./helpers/wait";

// Flow: E9/E10 — Shared signal/brief link (anonymous access)
baseTest.describe("Share Page - Anonymous Flow [E9][E10]", () => {
  baseTest(
    "should display shared brief with all anonymous UI elements [E9][E10]",
    async ({ page, browser }) => {
      const testUser = await createTestUser();
      const { briefConfig, brief } = await database.createCuratedBriefConfig({
        title: "E2E Shared Brief Config",
        description: "Test brief config description for share page",
        settings: { topics: ["AI", "Technology"] },
        template_type: "general_news",
        template_category: "Technology",
        createDigest: true,
      });

      if (!brief) {
        throw new Error("Brief not created");
      }

      const share = await database.createShare(brief.id, testUser.id, null);

      const shareUrl = `/share/${share.share_token}`;

      try {
        const incognitoContext = await browser.newContext();
        const incognitoPage = await incognitoContext.newPage();

        await incognitoPage.goto(shareUrl);
        await waitForComponentLoad(incognitoPage, "brief-delivery-content");

        await baseExpect(
          incognitoPage.locator(
            "[data-testid='brief-delivery-content-loaded']",
          ),
        ).toBeVisible();

        // Verify "Shared Brief" badge (anonymous mode)
        const sharedBadge = incognitoPage.locator(
          "[data-testid='brief-header-shared-badge']",
        );
        await baseExpect(sharedBadge).toBeVisible();
        await baseExpect(sharedBadge).toHaveText(/shared brief/i);

        // Verify NO back link (anonymous mode)
        await baseExpect(
          incognitoPage.locator("[data-testid='brief-header-back-link']"),
        ).not.toBeVisible();

        // Verify Sign Up / Sign In buttons in header
        const signupButton = incognitoPage.locator(
          "[data-testid='brief-header-auth-signup']",
        );
        await baseExpect(signupButton).toBeVisible();

        // Verify inline CTA (anonymous mode)
        const inlineCTA = incognitoPage.locator(
          "[data-testid='brief-inline-cta']",
        );
        await baseExpect(inlineCTA).toBeVisible();

        // Verify bottom CTA (anonymous mode)
        const bottomCTA = incognitoPage.locator(
          "[data-testid='brief-bottom-cta']",
        );
        await baseExpect(bottomCTA).toBeVisible();
        await baseExpect(bottomCTA).toContainText(/create your own brief/i);

        await incognitoPage.close();
        await incognitoContext.close();
      } finally {
        await database.deleteBriefConfig(briefConfig.id);
        await deleteTestUser(testUser.id);
      }
    },
  );

  // Flow: E10 — Signal cards still clickable from share page
  baseTest(
    "should allow clicking signal cards to navigate [E10]",
    async ({ page, browser }) => {
      const testUser = await createTestUser();
      const { briefConfig, brief } = await database.createCuratedBriefConfig({
        title: "Clickable Card Test Brief Config",
        description: "Test signal card navigation",
        settings: { topics: ["Test"] },
        template_type: "general_news",
        createDigest: true,
      });

      if (!brief) {
        throw new Error("Brief not created");
      }

      const share = await database.createShare(brief.id, testUser.id, null);

      const shareUrl = `/share/${share.share_token}`;

      try {
        const incognitoContext = await browser.newContext();
        const incognitoPage = await incognitoContext.newPage();

        await incognitoPage.goto(shareUrl);
        await waitForComponentLoad(incognitoPage, "brief-delivery-content");

        const firstCard = incognitoPage
          .locator("[data-testid='brief-signal-card']")
          .first();
        await baseExpect(firstCard).toBeVisible();
        await firstCard.click();

        await incognitoPage.waitForURL(/\/signal\//);
        baseExpect(incognitoPage.url()).toContain("/signal/");
        baseExpect(incognitoPage.url()).toContain(`digestId=${brief.id}`);

        await incognitoPage.close();
        await incognitoContext.close();
      } finally {
        await database.deleteBriefConfig(briefConfig.id);
        await deleteTestUser(testUser.id);
      }
    },
  );
});

// Flow: E16/E17 — Share flows (edge cases)
baseTest.describe("Share Page - Share Flow Edge Cases [E16][E17]", () => {
  baseTest("should handle expired share link [E16]", async ({ page }) => {
    const testUser = await createTestUser();
    const { briefConfig, brief } = await database.createCuratedBriefConfig({
      title: "Expired Share Test",
      description: "Test expired share handling",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    if (!brief) {
      throw new Error("Brief not created");
    }

    const share = await database.createShare(brief.id, testUser.id, null);

    const { getSupabaseAdmin } = await import("./helpers/auth");
    const supabase = getSupabaseAdmin();
    const expiredDate = new Date();
    expiredDate.setDate(expiredDate.getDate() - 1);

    await supabase
      .from("shares")
      .update({ expires_at: expiredDate.toISOString() })
      .eq("id", share.id);

    const shareUrl = `/share/${share.share_token}`;

    try {
      await page.goto(shareUrl);

      await baseExpect(
        page.getByRole("heading", { name: /link expired/i }),
      ).toBeVisible();
      await baseExpect(page.getByText(/this link has expired/i)).toBeVisible();

      await baseExpect(
        page.getByRole("link", { name: /create your own brief/i }),
      ).toBeVisible();

      await baseExpect(
        page.locator("[data-testid='brief-delivery-content-loaded']"),
      ).not.toBeVisible();
    } finally {
      await database.deleteBriefConfig(briefConfig.id);
      await deleteTestUser(testUser.id);
    }
  });

  baseTest("should handle invalid share token [E17]", async ({ page }) => {
    await page.goto("/share/invalid-token-12345");

    await baseExpect(
      page.getByRole("heading", { name: /share not found/i }),
    ).toBeVisible();

    await baseExpect(
      page.getByRole("link", { name: /create your own brief/i }),
    ).toBeVisible();

    await baseExpect(
      page.locator("[data-testid='brief-delivery-content-loaded']"),
    ).not.toBeVisible();
  });
});
