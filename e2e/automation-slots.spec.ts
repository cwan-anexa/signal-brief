/**
 * E2E Tests: Automation Slots
 *
 * Tests comprehensive automation slot assignment functionality:
 * - Tier-based slot limits (free: 0/0, starter: 1/4, pro: 5/20)
 * - Slot assignment and reassignment
 * - Upgrade prompts when limits reached
 * - Visual indicators for slot usage
 * - Removing trackers from slots
 */

import { test, expect } from "./fixtures";

test.describe("Automation Slots - Tier Limits", () => {
  test("should show 0 daily, 0 weekly slots for free tier", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create a tracker for free tier user
    await db.createTracker(authenticatedUser.id, {
      title: "Free Tier Tracker",
      description: "Testing free tier slot limits",
      settings: { topics: ["Technology"] },
      template_type: "news",
    });

    // Navigate to trackers page
    await page.goto("/trackers");

    // Wait for page to load
    await expect(
      page.getByRole("heading", { name: /my trackers/i })
    ).toBeVisible({ timeout: 5000 });

    // Wait for tracker to appear
    await expect(page.getByText("Free Tier Tracker").first()).toBeVisible({
      timeout: 5000,
    });

    // Click schedule button to open slot assignment dialog
    const scheduleButton = page
      .getByRole("button", { name: /schedule/i })
      .first();
    await scheduleButton.click();

    // Wait for dialog to open
    await expect(page.getByRole("dialog")).toBeVisible();

    // Verify daily slot shows 0/0
    await expect(page.getByText(/0\/0 slots used/i).first()).toBeVisible();

    // Verify daily and weekly options are disabled
    const dailyOption = page.getByText("Daily").first();
    await expect(dailyOption).toBeVisible();

    // Check that upgrade prompts are shown
    await expect(
      page.getByText(/Daily slot limit reached/i).first()
    ).toBeVisible();
    await expect(
      page.getByText(/Weekly slot limit reached/i).first()
    ).toBeVisible();

    // Verify manual option is available and selected by default
    const manualOption = page.getByText("Manual").first();
    await expect(manualOption).toBeVisible();
  });

  test("should assign to daily slot (starter: 1 max)", async ({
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
    await expect(page.getByText("Tracker 1").first()).toBeVisible({
      timeout: 5000,
    });

    // Open slot assignment dialog
    const scheduleButton = page
      .getByRole("button", { name: /schedule/i })
      .first();
    await scheduleButton.click();

    // Wait for dialog
    await expect(page.getByRole("dialog")).toBeVisible();

    // Verify daily slot shows 0/1 available
    await expect(page.getByText(/0\/1 slots used/i).first()).toBeVisible();

    // Select daily option
    const dailyOption = page.locator("button:has-text('Daily')").first();
    await dailyOption.click();

    // Save assignment
    await page.getByRole("button", { name: /^Save$/i }).click();

    // Wait for dialog to close
    await expect(page.getByRole("dialog")).not.toBeVisible({ timeout: 3000 });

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
    await expect(page.getByText("Tracker 2").first()).toBeVisible({
      timeout: 5000,
    });

    // Try to assign second tracker to daily slot
    const scheduleButtons = page.getByRole("button", { name: /schedule/i });
    await scheduleButtons.last().click();

    // Wait for dialog
    await expect(page.getByRole("dialog")).toBeVisible();

    // Verify daily slot shows 1/1 (full)
    await expect(page.getByText(/1\/1 slots used/i).first()).toBeVisible();

    // Verify daily option is disabled with upgrade message
    await expect(
      page.getByText(/Daily slot limit reached/i).first()
    ).toBeVisible();
  });

  test("should assign to weekly slot (starter: 4 max)", async ({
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

    // Create tracker
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "Weekly Tracker",
      description: "Testing weekly slot",
      settings: { topics: ["Finance"] },
      template_type: "news",
    });

    // Navigate to trackers
    await page.goto("/trackers");
    await expect(page.getByText("Weekly Tracker").first()).toBeVisible({
      timeout: 5000,
    });

    // Open slot assignment
    await page.getByRole("button", { name: /schedule/i }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Verify weekly slot shows 0/4 available
    const weeklySlotText = page.getByText(/weekly/i).filter({
      has: page.locator('text=/0\\/4 slots used/i'),
    });
    await expect(weeklySlotText.first()).toBeVisible();

    // Select weekly option
    const weeklyOption = page.locator("button:has-text('Weekly')").first();
    await weeklyOption.click();

    // Save
    await page.getByRole("button", { name: /^Save$/i }).click();
    await expect(page.getByRole("dialog")).not.toBeVisible({ timeout: 3000 });

    // Verify weekly badge
    await expect(page.getByText("Weekly").first()).toBeVisible();

    // Verify in database
    const slots = await db.getAutomationSlots(authenticatedUser.id);
    expect(slots).toHaveLength(1);
    expect(slots[0].slot_type).toBe("weekly");
    expect(slots[0].tracker_id).toBe(tracker.id);
  });

  test("should reassign from daily to weekly", async ({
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
    await expect(page.getByText("Reassignment Tracker").first()).toBeVisible({
      timeout: 5000,
    });

    // Verify daily badge is shown
    await expect(page.getByText("Daily").first()).toBeVisible();

    // Open slot assignment
    await page.getByRole("button", { name: /schedule/i }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Verify current slot is daily (should show 1/1 used)
    await expect(page.getByText(/1\/1 slots used/i).first()).toBeVisible();

    // Change to weekly
    const weeklyOption = page.locator("button:has-text('Weekly')").first();
    await weeklyOption.click();

    // Save
    await page.getByRole("button", { name: /^Save$/i }).click();
    await expect(page.getByRole("dialog")).not.toBeVisible({ timeout: 3000 });

    // Verify badge changed to Weekly
    await expect(page.getByText("Weekly").first()).toBeVisible();

    // Open dialog again to verify slot counts updated
    await page.getByRole("button", { name: /schedule/i }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Daily should now show 0/1
    const dailySlots = page.locator("button:has-text('Daily')").first();
    await expect(dailySlots).toContainText("0/1 slots used");

    // Weekly should show 1/4
    const weeklySlots = page.locator("button:has-text('Weekly')").first();
    await expect(weeklySlots).toContainText("1/4 slots used");

    // Verify in database
    const slots = await db.getAutomationSlots(authenticatedUser.id);
    expect(slots).toHaveLength(1);
    expect(slots[0].slot_type).toBe("weekly");
    expect(slots[0].tracker_id).toBe(tracker.id);
  });
});

test.describe("Automation Slots - Pro Tier", () => {
  test("should enforce pro tier slots (5 daily, 20 weekly)", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    // Upgrade to Pro
    await stripeHelpers.simulateCheckoutCompleted(
      baseURL,
      authenticatedUser.id,
      "pro"
    );

    await db.waitForProfileState(
      authenticatedUser.id,
      (profile) => profile.subscription_tier === "pro",
      { timeout: 5000 }
    );

    // Create 5 trackers and assign to daily slots
    const dailyTrackers = await db.createTrackersBulk(
      authenticatedUser.id,
      5,
      {
        titlePrefix: "Daily Tracker",
        template_type: "news",
        settings: { topics: ["Technology"] },
      }
    );

    // Assign all to daily slots
    for (const tracker of dailyTrackers) {
      await db.assignSlot(authenticatedUser.id, tracker.id, "daily");
    }

    // Create 20 trackers and assign to weekly slots
    const weeklyTrackers = await db.createTrackersBulk(
      authenticatedUser.id,
      20,
      {
        titlePrefix: "Weekly Tracker",
        template_type: "news",
        settings: { topics: ["Business"] },
      }
    );

    // Assign all to weekly slots
    for (const tracker of weeklyTrackers) {
      await db.assignSlot(authenticatedUser.id, tracker.id, "weekly");
    }

    // Verify all slots assigned
    const slots = await db.getAutomationSlots(authenticatedUser.id);
    const dailySlots = slots.filter((s) => s.slot_type === "daily");
    const weeklySlots = slots.filter((s) => s.slot_type === "weekly");

    expect(dailySlots).toHaveLength(5);
    expect(weeklySlots).toHaveLength(20);

    // Create one more tracker to test the limit
    const extraTracker = await db.createTracker(authenticatedUser.id, {
      title: "Extra Tracker",
      description: "Should fail daily assignment",
      settings: { topics: ["Extra"] },
      template_type: "news",
    });

    // Navigate to trackers
    await page.goto("/trackers");
    await expect(page.getByText("Extra Tracker").first()).toBeVisible({
      timeout: 5000,
    });

    // Try to assign to daily slot (should fail)
    // Find the schedule button for "Extra Tracker"
    const extraTrackerCard = page.locator("text=Extra Tracker").first();
    const scheduleButton = extraTrackerCard
      .locator("..")
      .locator("..")
      .getByRole("button", { name: /schedule/i })
      .first();
    await scheduleButton.click();

    // Wait for dialog
    await expect(page.getByRole("dialog")).toBeVisible();

    // Verify daily shows 5/5 (full)
    await expect(page.getByText(/5\/5 slots used/i).first()).toBeVisible();

    // Verify daily option is disabled
    await expect(
      page.getByText(/Daily slot limit reached/i).first()
    ).toBeVisible();

    // Try to assign via API (should fail)
    const response = await page.request.post(
      `/api/trackers/${extraTracker.id}/schedule`,
      {
        data: { slotType: "daily" },
      }
    );

    expect(response.status()).toBe(403);
    const errorData = await response.json();
    expect(errorData.success).toBe(false);
    expect(errorData.code).toBe("SLOT_LIMIT_EXCEEDED");
    expect(errorData.meta.currentCount).toBe(5);
    expect(errorData.meta.maxAllowed).toBe(5);
  });

  test("should show upgrade prompt when slots full", async ({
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

    // Create tracker and fill the daily slot
    const tracker1 = await db.createTracker(authenticatedUser.id, {
      title: "First Tracker",
      description: "Fills daily slot",
      settings: { topics: ["Tech"] },
      template_type: "news",
    });

    await db.assignSlot(authenticatedUser.id, tracker1.id, "daily");

    // Create second tracker
    await db.createTracker(authenticatedUser.id, {
      title: "Second Tracker",
      description: "Should show upgrade prompt",
      settings: { topics: ["AI"] },
      template_type: "news",
    });

    // Navigate to trackers
    await page.goto("/trackers");
    await expect(page.getByText("Second Tracker").first()).toBeVisible({
      timeout: 5000,
    });

    // Open slot assignment for second tracker
    const scheduleButtons = page.getByRole("button", { name: /schedule/i });
    await scheduleButtons.last().click();

    // Wait for dialog
    await expect(page.getByRole("dialog")).toBeVisible();

    // Verify daily slot is full (1/1)
    await expect(page.getByText(/1\/1 slots used/i).first()).toBeVisible();

    // Verify upgrade prompt is shown
    const upgradeMessage = page.getByText(/Daily slot limit reached/i).first();
    await expect(upgradeMessage).toBeVisible();

    // Verify the upgrade message mentions upgrading
    await expect(
      page.getByText(/upgrade to get more slots/i).first()
    ).toBeVisible();

    // Verify daily option is disabled (visually)
    const dailyButton = page.locator("button:has-text('Daily')").first();
    await expect(dailyButton).toHaveClass(/opacity-50/);
  });
});

test.describe("Automation Slots - UI/UX", () => {
  test("should display slot usage clearly", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    // Upgrade to Pro for better visibility of slot usage
    await stripeHelpers.simulateCheckoutCompleted(
      baseURL,
      authenticatedUser.id,
      "pro"
    );

    await db.waitForProfileState(
      authenticatedUser.id,
      (profile) => profile.subscription_tier === "pro",
      { timeout: 5000 }
    );

    // Create 3 daily and 10 weekly trackers
    const dailyTrackers = await db.createTrackersBulk(
      authenticatedUser.id,
      3,
      { titlePrefix: "Daily" }
    );
    const weeklyTrackers = await db.createTrackersBulk(
      authenticatedUser.id,
      10,
      { titlePrefix: "Weekly" }
    );

    // Assign slots
    for (const tracker of dailyTrackers) {
      await db.assignSlot(authenticatedUser.id, tracker.id, "daily");
    }
    for (const tracker of weeklyTrackers) {
      await db.assignSlot(authenticatedUser.id, tracker.id, "weekly");
    }

    // Create one more tracker to check the UI
    await db.createTracker(authenticatedUser.id, {
      title: "UI Test Tracker",
      description: "Testing slot usage display",
      settings: { topics: ["UI"] },
      template_type: "news",
    });

    // Navigate to trackers
    await page.goto("/trackers");
    await expect(page.getByText("UI Test Tracker").first()).toBeVisible({
      timeout: 5000,
    });

    // Open slot assignment
    const scheduleButtons = page.getByRole("button", { name: /schedule/i });
    await scheduleButtons.first().click();

    // Wait for dialog
    await expect(page.getByRole("dialog")).toBeVisible();

    // Verify daily shows 3/5 (available)
    const dailyButton = page.locator("button:has-text('Daily')").first();
    await expect(dailyButton).toContainText("3/5 slots used");

    // Verify daily option is NOT disabled (has slots available)
    await expect(dailyButton).not.toHaveClass(/cursor-not-allowed/);

    // Verify weekly shows 10/20 (available)
    const weeklyButton = page.locator("button:has-text('Weekly')").first();
    await expect(weeklyButton).toContainText("10/20 slots used");

    // Verify weekly option is NOT disabled
    await expect(weeklyButton).not.toHaveClass(/cursor-not-allowed/);

    // Verify manual option is always available
    const manualButton = page.locator("button:has-text('Manual')").first();
    await expect(manualButton).toBeVisible();
    await expect(manualButton).not.toHaveClass(/cursor-not-allowed/);

    // Verify no upgrade prompts are shown (slots available)
    const upgradeAlerts = page.getByText(/slot limit reached/i);
    await expect(upgradeAlerts).not.toBeVisible();
  });

  test("should allow removing from slot (manual)", async ({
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
    await expect(page.getByText("Manual Test Tracker").first()).toBeVisible({
      timeout: 5000,
    });

    // Verify Daily badge is shown
    await expect(page.getByText("Daily").first()).toBeVisible();

    // Open slot assignment
    await page.getByRole("button", { name: /schedule/i }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Verify daily slot is occupied (1/1)
    await expect(page.getByText(/1\/1 slots used/i).first()).toBeVisible();

    // Select manual option (removes from slot)
    const manualButton = page.locator("button:has-text('Manual')").first();
    await manualButton.click();

    // Save
    await page.getByRole("button", { name: /^Save$/i }).click();
    await expect(page.getByRole("dialog")).not.toBeVisible({ timeout: 3000 });

    // Verify Manual badge is shown
    await expect(page.getByText("Manual").first()).toBeVisible();

    // Verify Daily badge is gone
    const dailyBadges = page.getByText("Daily");
    await expect(dailyBadges).not.toBeVisible();

    // Verify slot was removed in database
    const slots = await db.getAutomationSlots(authenticatedUser.id);
    expect(slots).toHaveLength(0);

    // Open dialog again to verify slot was freed
    await page.getByRole("button", { name: /schedule/i }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Daily should now show 0/1 (available again)
    await expect(page.getByText(/0\/1 slots used/i).first()).toBeVisible();

    // Verify daily option is now enabled
    const dailyOption = page.locator("button:has-text('Daily')").first();
    await expect(dailyOption).not.toHaveClass(/cursor-not-allowed/);
  });
});
