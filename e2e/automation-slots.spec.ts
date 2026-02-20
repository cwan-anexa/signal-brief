/**
 * E2E Tests: Automation Slots
 *
 * Tests mapped to user-flow-map.md:
 * P1: Automated delivery (slot assignment for scheduled digests)
 * P2: Cadence (slot reassignment and removal)
 */

import { test, expect } from "./fixtures";
import { waitForDialog, waitForComponentLoad } from "./helpers/wait";

test.describe("Automation Slots - Slot Assignment [P1]", () => {
  // Flow: P1 — Automated delivery (assign to daily slot, starter tier)
  test("should assign tracker to daily slot (starter: 1 max) [P1]", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    // Upgrade to starter tier
    await stripeHelpers.simulateCheckoutCompleted(
      baseURL,
      authenticatedUser.id,
      "starter"
    );

    // Wait for upgrade to complete
    await db.waitForProfileState(
      authenticatedUser.id,
      (profile) => profile.subscription_tier === "starter",
      { timeout: 5000 }
    );

    // Create first tracker
    const tracker1 = await db.createTracker(authenticatedUser.id, {
      title: "Tracker 1",
      description: "First tracker for daily slot",
      settings: { topics: ["AI"] },
      template_type: "news",
    });

    // Navigate to trackers
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");
    await expect(page.getByText("Tracker 1").first()).toBeVisible();

    // Open slot assignment dialog
    const scheduleButton = page
      .getByRole("button", { name: /change schedule/i })
      .first();
    await scheduleButton.click();

    // Wait for dialog
    await waitForDialog(page, "visible");

    // Verify daily slot shows 0/1 available
    await expect(page.getByText(/0\/1 slots used/i).first()).toBeVisible();

    // Select daily option
    const dailyOption = page.locator("button:has-text('Daily')").first();
    await dailyOption.click();

    // Save assignment
    await page.getByRole("button", { name: /^Save$/i }).click();

    // Wait for dialog to close
    await waitForDialog(page, "hidden");

    // Verify daily badge appears on tracker card
    await expect(page.getByText("Daily").first()).toBeVisible();

    // Verify slot was assigned in database
    const slots = await db.getAutomationSlots(authenticatedUser.id);
    expect(slots).toHaveLength(1);
    expect(slots[0].slot_type).toBe("daily");
    expect(slots[0].tracker_id).toBe(tracker1.id);

    // Create second tracker
    await db.createTracker(authenticatedUser.id, {
      title: "Tracker 2",
      description: "Second tracker - should hit limit",
      settings: { topics: ["Tech"] },
      template_type: "news",
    });

    // Refresh page to see both trackers
    await page.reload();
    await waitForComponentLoad(page, "trackers");
    await expect(page.getByText("Tracker 2").first()).toBeVisible();

    // Try to assign second tracker to daily slot
    const scheduleButtons2 = page.getByRole("button", { name: /change schedule/i });
    await scheduleButtons2.first().click();

    // Wait for dialog
    await waitForDialog(page, "visible");

    // Verify daily slot shows 1/1 (full)
    await expect(page.getByText(/1\/1 slots used/i).first()).toBeVisible();

    // Verify daily option is disabled with upgrade message
    await expect(
      page.locator("text=/Daily slot limit reached/i")
    ).toBeVisible();
  });
});

test.describe("Automation Slots - Cadence [P2]", () => {
  // Flow: P2 — Cadence (reassign from daily to weekly)
  test("should reassign from daily to weekly [P2]", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    // Upgrade to starter
    await stripeHelpers.simulateCheckoutCompleted(
      baseURL,
      authenticatedUser.id,
      "starter"
    );

    await db.waitForProfileState(
      authenticatedUser.id,
      (profile) => profile.subscription_tier === "starter",
      { timeout: 5000 }
    );

    // Create tracker and assign to daily slot
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "Reassignment Tracker",
      description: "Testing slot reassignment",
      settings: { topics: ["Sports"] },
      template_type: "news",
    });

    // Assign to daily slot via database
    await db.assignSlot(authenticatedUser.id, tracker.id, "daily");

    // Navigate to trackers
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");
    await expect(page.getByText("Reassignment Tracker").first()).toBeVisible();

    // Verify daily badge is shown
    await expect(page.getByText("Daily").first()).toBeVisible();

    // Open slot assignment
    await page.getByRole("button", { name: /change schedule/i }).first().click();
    await waitForDialog(page, "visible");

    // Change to weekly
    const weeklyOption = page.locator("button:has-text('Weekly')").first();
    await weeklyOption.click();

    // Save
    await page.getByRole("button", { name: /^Save$/i }).click();
    await waitForDialog(page, "hidden");

    // Verify badge changed to Weekly
    await expect(page.getByText("Weekly").first()).toBeVisible();

    // Verify in database
    const slots = await db.getAutomationSlots(authenticatedUser.id);
    expect(slots).toHaveLength(1);
    expect(slots[0].slot_type).toBe("weekly");
    expect(slots[0].tracker_id).toBe(tracker.id);
  });

  // Flow: P2 — Cadence (remove from slot, revert to manual)
  test("should allow removing from slot back to manual [P2]", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    // Upgrade to Starter
    await stripeHelpers.simulateCheckoutCompleted(
      baseURL,
      authenticatedUser.id,
      "starter"
    );

    await db.waitForProfileState(
      authenticatedUser.id,
      (profile) => profile.subscription_tier === "starter",
      { timeout: 5000 }
    );

    // Create tracker and assign to daily slot
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "Manual Test Tracker",
      description: "Testing removal from slot",
      settings: { topics: ["Manual"] },
      template_type: "news",
    });

    await db.assignSlot(authenticatedUser.id, tracker.id, "daily");

    // Navigate to trackers
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");
    await expect(page.getByText("Manual Test Tracker").first()).toBeVisible();

    // Verify Daily badge is shown
    await expect(page.getByText("Daily").first()).toBeVisible();

    // Open slot assignment
    await page.getByRole("button", { name: /change schedule/i }).first().click();
    await waitForDialog(page, "visible");

    // Select manual option (removes from slot)
    const manualButton = page.locator("button:has-text('Manual')").first();
    await manualButton.click();

    // Save
    await page.getByRole("button", { name: /^Save$/i }).click();
    await waitForDialog(page, "hidden");

    // Verify Manual badge is shown
    await expect(page.getByText("Manual").first()).toBeVisible();

    // Verify Daily badge is gone
    const dailyBadges = page.getByText("Daily");
    await expect(dailyBadges).not.toBeVisible();

    // Verify slot was removed in database
    const slots = await db.getAutomationSlots(authenticatedUser.id);
    expect(slots).toHaveLength(0);
  });
});
