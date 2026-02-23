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
  test.skip("should assign tracker to daily slot (starter: 1 max) [P1]", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    // Skipped: "Change Schedule" button removed from StatusTrackerCard in taxonomy migration.
    // Slot assignment UI needs to be re-added before these tests can run.
  });
});

test.describe("Automation Slots - Cadence [P2]", () => {
  // Flow: P2 — Cadence (reassign from daily to weekly)
  test.skip("should reassign from daily to weekly [P2]", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    // Skipped: "Change Schedule" button removed from StatusTrackerCard in taxonomy migration.
    // Slot assignment UI needs to be re-added before these tests can run.
  });

  // Flow: P2 — Cadence (remove from slot, revert to manual)
  test.skip("should allow removing from slot back to manual [P2]", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    // Skipped: "Change Schedule" button removed from StatusTrackerCard in taxonomy migration.
    // Slot assignment UI needs to be re-added before these tests can run.
  });
});
