/**
 * Watch Card Generation State E2E Tests
 *
 * Tests the digestStatus-driven UI on the Watches page card footer.
 * All flows map to F5 (Watches → Generate Brief, Manual).
 *
 * User type coverage (applies to ALL tests in this file):
 * - Anonymous: N/A — protected route; redirect tested in trackers.spec.ts [F1]
 * - Free tier: ✅ All tests below
 * - Paid tier: N/A — button visibility logic is identical; only credit cost differs
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad, waitForApiResponse } from "./helpers/wait";

// ─────────────────────────────────────────────────────────────────────────────
// F5: Manual watch with no digest — 'Generate Now' button visible
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F5: Manual watch with no digest shows Generate Now button", () => {
  // Anonymous: N/A — protected route
  // Free tier: ✅
  // Paid tier: N/A — same button visibility logic

  test("manual custom watch with no digest shows Generate Now button [F5]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Flow: F5 — Card footer shows "Generate Now" when no digest exists on a manual custom watch
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "F5 No Digest Manual Watch",
      description: "Manual watch awaiting first brief",
      settings: { topics: ["Technology"] },
      template_type: "news",
    });

    try {
      await page.goto("/trackers");
      await waitForComponentLoad(page, "trackers");

      // Find this tracker card
      const trackerCard = page
        .locator("[data-testid='tracker-card']")
        .filter({ hasText: "F5 No Digest Manual Watch" });
      await expect(trackerCard).toBeVisible();

      // "Generate Now" button is present (no digest → isManual → GenerateNowButton rendered)
      const generateButton = trackerCard.locator(
        "[data-testid='generate-now-button']"
      );
      await expect(generateButton).toBeVisible();
      await expect(generateButton).toContainText("Generate Now");

      // Regenerate icon button must NOT be present (only shown when digest already exists)
      const regenerateButton = trackerCard.locator(
        "[data-testid='regenerate-brief-button']"
      );
      await expect(regenerateButton).not.toBeVisible();

      // "View Brief" / "View New Updates" must NOT be present either
      const viewBriefButton = trackerCard.locator(
        "[data-testid='view-brief-button']"
      );
      await expect(viewBriefButton).not.toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F5: Manual watch with existing digest — Regenerate icon visible next to View Brief
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F5: Manual watch with existing digest shows Regenerate icon + View Brief", () => {
  // Anonymous: N/A — protected route
  // Free tier: ✅
  // Paid tier: N/A — same button visibility logic

  test("manual custom watch with existing digest shows Regenerate icon and View Brief button [F5]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Flow: F5 — Card footer shows RefreshCw icon + "View Brief" for manual custom watches that have a digest
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "F5 Existing Digest Manual Watch",
      description: "Manual watch with brief",
      settings: { topics: ["AI"] },
      template_type: "news",
    });

    await db.createDigestForTracker(tracker.id, { status: "completed" });

    try {
      await page.goto("/trackers");
      await waitForComponentLoad(page, "trackers");

      const trackerCard = page
        .locator("[data-testid='tracker-card']")
        .filter({ hasText: "F5 Existing Digest Manual Watch" });
      await expect(trackerCard).toBeVisible();

      // "View Brief" link button is visible
      const viewBriefButton = trackerCard.locator(
        "[data-testid='view-brief-button']"
      );
      await expect(viewBriefButton).toBeVisible();

      // Regenerate icon button is visible alongside View Brief
      const regenerateButton = trackerCard.locator(
        "[data-testid='regenerate-brief-button']"
      );
      await expect(regenerateButton).toBeVisible();
      await expect(regenerateButton).toHaveAttribute(
        "aria-label",
        "Regenerate brief"
      );

      // Generate Now button must NOT be present (digest already exists)
      const generateButton = trackerCard.locator(
        "[data-testid='generate-now-button']"
      );
      await expect(generateButton).not.toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F5: Automated (daily/weekly) watch with existing digest — no Regenerate icon
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F5: Automated watch with existing digest does NOT show Regenerate icon", () => {
  // Anonymous: N/A — protected route
  // Free tier: ✅
  // Paid tier: N/A — applies equally

  test("daily automated watch with existing digest shows only View Brief, no Regenerate icon [F5]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Flow: F5 — Automated (daily) watches have cadence !== "manual";
    //             isManualCustomWatch is false → regenerate icon is NOT rendered

    // Create a user tracker and assign a daily automation slot to simulate an automated watch
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "F5 Automated Daily Watch",
      description: "Automated daily watch with brief",
      settings: { topics: ["Finance"] },
      template_type: "news",
    });

    // Assign a daily slot — the status API derives cadence from automation_slots, not generation_cadence
    await db.assignSlot(authenticatedUser.id, tracker.id, "daily");

    await db.createDigestForTracker(tracker.id, { status: "completed" });

    try {
      await page.goto("/trackers");
      await waitForComponentLoad(page, "trackers");

      const trackerCard = page
        .locator("[data-testid='tracker-card']")
        .filter({ hasText: "F5 Automated Daily Watch" });
      await expect(trackerCard).toBeVisible();

      // "View Brief" is visible
      const viewBriefButton = trackerCard.locator(
        "[data-testid='view-brief-button']"
      );
      await expect(viewBriefButton).toBeVisible();

      // Regenerate button must NOT be present for automated watches
      const regenerateButton = trackerCard.locator(
        "[data-testid='regenerate-brief-button']"
      );
      await expect(regenerateButton).not.toBeVisible();

      // Generate Now button must NOT be present either (digest exists)
      const generateButton = trackerCard.locator(
        "[data-testid='generate-now-button']"
      );
      await expect(generateButton).not.toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F5: Curated followed watch with existing digest — no Regenerate icon
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F5: Followed curated watch with existing digest does NOT show Regenerate icon", () => {
  // Anonymous: N/A — protected route
  // Free tier: ✅
  // Paid tier: N/A — applies equally

  test("curated followed watch with existing digest shows only View Brief, no Regenerate icon [F5]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Flow: F5 — Curated watches have variant="curated"; isUserOwned is false →
    //             isManualCustomWatch is false → regenerate icon is NOT rendered
    const { tracker, digest } = await db.createCuratedTracker({
      title: "F5 Curated Watch With Digest",
      description: "Curated tracker for regenerate visibility test",
      settings: { topics: ["Climate"] },
      template_type: "general_news",
      template_category: "Climate",
      createDigest: true,
    });

    await db.followTracker(authenticatedUser.id, tracker.id);

    try {
      await page.goto("/trackers");
      await waitForComponentLoad(page, "trackers");

      const trackerCard = page
        .locator("[data-testid='tracker-card']")
        .filter({ hasText: "F5 Curated Watch With Digest" });
      await expect(trackerCard).toBeVisible();

      // "View Brief" is visible
      const viewBriefButton = trackerCard.locator(
        "[data-testid='view-brief-button']"
      );
      await expect(viewBriefButton).toBeVisible();

      // Regenerate button must NOT appear on curated watches
      const regenerateButton = trackerCard.locator(
        "[data-testid='regenerate-brief-button']"
      );
      await expect(regenerateButton).not.toBeVisible();

      // Generate Now button must NOT appear either
      const generateButton = trackerCard.locator(
        "[data-testid='generate-now-button']"
      );
      await expect(generateButton).not.toBeVisible();
    } finally {
      await db.unfollowTracker(authenticatedUser.id, tracker.id).catch(() => {});
      await db.deleteTracker(tracker.id);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F5: digestStatus processing on page load → Generate button shows 'Generating...' immediately
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F5: digestStatus processing on load initialises Generate button to 'Generating...'", () => {
  // Anonymous: N/A — protected route
  // Free tier: ✅
  // Paid tier: N/A — same initialisation logic

  test("manual watch with digestStatus='processing' shows Generating... on page load [F5]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Flow: F5 — GenerateNowButton initialises isGenerating=true when digestStatus is "processing",
    //             so the button shows "Generating..." spinner immediately without user interaction
    const supabase = (await import("./helpers/auth")).getSupabaseAdmin();

    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "F5 In-Progress Generation Watch",
      description: "Watch with a digest already being generated",
      settings: { topics: ["Healthcare"] },
      template_type: "news",
    });

    // Insert a digest row with status="processing" (simulating an in-flight generation)
    await supabase.from("digests").insert({
      tracker_id: tracker.id,
      status: "processing",
      run_date: new Date().toISOString().split("T")[0],
      content: {},
      sources: [],
      token_usage: 0,
    });

    try {
      await page.goto("/trackers");
      await waitForComponentLoad(page, "trackers");

      const trackerCard = page
        .locator("[data-testid='tracker-card']")
        .filter({ hasText: "F5 In-Progress Generation Watch" });
      await expect(trackerCard).toBeVisible();

      // Generate Now button is present and shows "Generating..." state immediately
      const generateButton = trackerCard.locator(
        "[data-testid='generate-now-button']"
      );
      await expect(generateButton).toBeVisible();
      await expect(generateButton).toContainText("Generating...");

      // Button is disabled while generating
      await expect(generateButton).toBeDisabled();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F5: Double-click protection — rapid clicking does not fire duplicate generation
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F5: Generate Now double-click protection prevents duplicate generation requests", () => {
  // Anonymous: N/A — protected route
  // Free tier: ✅
  // Paid tier: N/A — same disabled-during-generation guard

  test("clicking Generate Now disables the button immediately, preventing duplicate requests [F5]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Flow: F5 — After clicking Generate Now, the button is immediately disabled.
    //             A second click before generation completes is a no-op.
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "F5 Double Click Protection Watch",
      description: "Watch for double-click guard test",
      settings: { topics: ["Energy"] },
      template_type: "news",
    });

    try {
      await page.goto("/trackers");
      await waitForComponentLoad(page, "trackers");

      const trackerCard = page
        .locator("[data-testid='tracker-card']")
        .filter({ hasText: "F5 Double Click Protection Watch" });
      await expect(trackerCard).toBeVisible();

      const generateButton = trackerCard.locator(
        "[data-testid='generate-now-button']"
      );
      await expect(generateButton).toBeVisible();
      await expect(generateButton).toBeEnabled();

      // Count generation requests fired
      let requestCount = 0;
      page.on("request", (req) => {
        // Server Action requests go to the current URL via POST
        if (
          req.method() === "POST" &&
          (req.url().includes("trackers") || req.url().includes("digest") || req.url().includes("actions"))
        ) {
          requestCount++;
        }
      });

      // Click once to kick off generation
      await generateButton.click();

      // Button must be disabled immediately after first click
      await expect(generateButton).toBeDisabled();

      // Attempt rapid second click — button is disabled, so this is a no-op
      await generateButton.click({ force: true });

      // Wait for the generation server action to respond
      await waitForApiResponse(page, /\/(api|_next\/server)/, { method: "POST" }).catch(() => {
        // If the action URL pattern doesn't match, the important check is button state above
      });

      // Button was disabled — second click could not fire a second independent request
      // The requestCount check: only 1 request should have been dispatched by the button
      // (force click on a disabled button does not invoke onClick in React)
      expect(requestCount).toBeLessThanOrEqual(1);
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F5 (E25): SWR polling — digestStatus processing → completed → UI auto-transitions
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F5 (E25): SWR polling transitions card from Generating... to View Brief automatically", () => {
  // Anonymous: N/A — protected route
  // Free tier: ✅
  // Paid tier: N/A — same SWR polling logic

  test("card auto-transitions from Generating... to View Brief when digest completes [F5][E25]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Flow: F5 (E25) — SWR polls /api/trackers/status every 3s while digestStatus is "processing".
    //                   When DB updates to "completed", next poll triggers card UI to show "View Brief".
    const supabase = (await import("./helpers/auth")).getSupabaseAdmin();

    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "F5 E25 Polling Completion Watch",
      description: "Watch for SWR polling transition test",
      settings: { topics: ["Technology"] },
      template_type: "news",
    });

    // Insert a digest with status="processing" — triggers SWR polling on load
    const { data: digest } = await supabase
      .from("digests")
      .insert({
        tracker_id: tracker.id,
        status: "processing",
        run_date: new Date().toISOString().split("T")[0],
        content: {},
        sources: [],
        token_usage: 0,
      })
      .select("id")
      .single();

    try {
      await page.goto("/trackers");
      await waitForComponentLoad(page, "trackers");

      const trackerCard = page
        .locator("[data-testid='tracker-card']")
        .filter({ hasText: "F5 E25 Polling Completion Watch" });
      await expect(trackerCard).toBeVisible();

      // Verify initial state: button shows "Generating..." and is disabled
      const generateButton = trackerCard.locator("[data-testid='generate-now-button']");
      await expect(generateButton).toBeVisible();
      await expect(generateButton).toContainText("Generating...");
      await expect(generateButton).toBeDisabled();

      // Simulate background job completing: update digest to "completed"
      await supabase
        .from("digests")
        .update({
          status: "completed",
          content: {
            summary: "Test summary",
            developments: [],
          },
        })
        .eq("id", digest!.id);

      // SWR polls every 3s — wait for UI to auto-transition (up to 10s)
      // "View Brief" appearing confirms the poll detected the status change
      const viewBriefButton = trackerCard.locator("[data-testid='view-brief-button']");
      await expect(viewBriefButton).toBeVisible({ timeout: 10000 });

      // Generate Now button should no longer show "Generating..."
      await expect(generateButton).not.toContainText("Generating...");
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});
