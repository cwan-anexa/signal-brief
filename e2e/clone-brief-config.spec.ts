/**
 * Brief Config Cloning E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * F3: Clone flow from explore
 */

import { test, expect } from "./fixtures";
import {
  waitForDialog,
  waitForNavigation,
  waitForComponentLoad,
} from "./helpers/wait";

test.describe("Brief Config Cloning - Clone from Explore [F3]", () => {
  // Flow: F3 — Clone flow from explore (basic clone)
  test("should clone brief config without customization [F3]", async ({
    page,
    authenticatedUser,
    db,
    posthog,
  }) => {
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
    });

    const { briefConfig } = await db.createCuratedBriefConfig({
      title: "AI Industry Brief Config",
      description: "Track AI industry signals",
      settings: { topics: ["Artificial Intelligence", "Machine Learning"] },
      template_type: "tech_news",
      template_category: "Technology",
      template_outcome: "Stay updated on AI innovations",
      createDigest: true,
    });

    await page.goto(`/explore/${briefConfig.id}`);
    await waitForComponentLoad(page, "curated-brief-detail");

    await expect(
      page.getByRole("heading", { name: "AI Industry Brief Config" }),
    ).toBeVisible();

    const cloneButton = page.getByRole("button", { name: "Clone Tracker" });
    await cloneButton.click();

    await waitForDialog(page, "visible");
    await expect(
      page.getByText("Clone: AI Industry Brief Config"),
    ).toBeVisible();

    const confirmButton = page.getByRole("button", { name: "Clone" });
    await confirmButton.click();

    await waitForNavigation(page, /\/briefs$/);

    const userBriefConfigs = await db.getBriefConfigs(authenticatedUser.id);
    expect(userBriefConfigs).toHaveLength(1);
    expect(userBriefConfigs[0].title).toBe("AI Industry Brief Config");

    await posthog.assertEvent("brief_cloned", {
      brief_id: briefConfig.id,
      brief_title: "AI Industry Brief Config",
      category: "Technology",
      customized_title: false,
      customized_topics: false,
      is_replacement: false,
    });
  });

  // Flow: F3 — Clone flow from explore (with replacement at limit)
  test("should clone with replacement at free tier limit [F3]", async ({
    page,
    authenticatedUser,
    db,
    posthog,
  }) => {
    const existingBriefConfig = await db.createBriefConfig(
      authenticatedUser.id,
      {
        title: "Old Brief Config to Replace",
        settings: { topics: ["old"] },
        template_type: "general_news",
      },
    );

    const { briefConfig } = await db.createCuratedBriefConfig({
      title: "New Tech Brief Config",
      settings: { topics: ["Technology"] },
      template_type: "tech_news",
      createDigest: true,
    });

    await page.goto(`/explore/${briefConfig.id}`);
    await waitForComponentLoad(page, "curated-brief-detail");
    await expect(
      page.getByRole("heading", { name: "New Tech Brief Config" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Clone Tracker" }).click();
    await waitForDialog(page, "visible");

    const dropdown = page.locator("select").first();
    await dropdown.selectOption({ label: "Old Brief Config to Replace" });

    const cloneButton = page.getByRole("button", { name: "Clone" });
    await expect(cloneButton).toBeEnabled();
    await cloneButton.click();

    await waitForNavigation(page, /\/briefs$/);

    const userBriefConfigs = await db.getBriefConfigs(authenticatedUser.id);
    expect(userBriefConfigs).toHaveLength(1);
    expect(userBriefConfigs[0].title).toBe("New Tech Brief Config");
    expect(userBriefConfigs[0].id).not.toBe(existingBriefConfig.id);

    await posthog.assertEvent("brief_cloned", {
      is_replacement: true,
    });
  });
});
