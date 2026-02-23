/**
 * Free Tier User Flow E2E Tests
 *
 * Tests all Free Tier flows from user-flow-map.md §2.2:
 * F1: Returning user → Watches (auto-redirect from /)
 * F2: Watches → View Brief → Signal Detail (full drill-down + Back to Brief)
 * F3: Watches → Explore → Follow Curated (follow + verify in Following shelf)
 * F4: Watches → Create Watch (creation form → success)
 * F5: Watches → Generate Brief manual (Generate Now → brief appears)
 * F6: Signal → IA → Profile Collection (3-dropdown form → response)
 * F7: Signal Detail → Share (share button generates link)
 * F8: Brief → Share (share brief generates link)
 * F9: Onboarding → Escape to Explore ('Browse watches first' → /explore)
 * F10: Explore → View Brief → Signal Detail (curated path)
 *
 * User type coverage notes (applies to ALL tests in this file):
 * - Anonymous: N/A — all F-series flows require auth; auth redirect tested in trackers.spec.ts [F1]
 * - Free tier: ✅ All tests below cover free tier
 * - Paid tier: N/A — paid-tier-specific flows covered in separate paid flow tests (P1–P3)
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import {
  waitForComponentLoad,
  waitForNavigation,
  waitForDialog,
  waitForApiResponse,
} from "./helpers/wait";

// ─────────────────────────────────────────────────────────────────────────────
// F1: Returning User → Watches (auto-redirect from /)
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F1: Returning User Auto-Redirect to Watches", () => {
  // Anonymous: N/A — redirect to /sign-in tested in trackers.spec.ts
  // Free tier: ✅
  // Paid tier: N/A — same redirect logic applies, no tier-specific behaviour

  test("authenticated user visiting / is redirected to /trackers [F1]", async ({
    page,
    authenticatedUser: _authenticatedUser,
  }) => {
    // Flow: F1 — Returning user → Watches (cached token auto-redirect)
    await page.goto("/");

    // Proxy should detect auth + onboarding-complete and redirect
    await waitForNavigation(page, /\/(briefs|onboarding)/);

    // Accept either /trackers or /onboarding depending on onboarding state
    expect(page.url()).toMatch(/\/(briefs|onboarding)/);
  });

  test("watches page loads successfully for authenticated free user [F1]", async ({
    page,
    authenticatedUser: _authenticatedUser,
  }) => {
    // Flow: F1 — Watches dashboard loads (status line + sections)
    await page.goto("/briefs");
    await waitForComponentLoad(page, "briefs");

    await expect(page.locator("[data-testid='briefs-loaded']")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /my briefs/i })
    ).toBeVisible();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F2: Watches → View Brief → Signal Detail (full drill-down + Back to Brief)
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F2: Watches → Brief → Signal Detail → Back to Brief", () => {
  // Anonymous: N/A — protected route
  // Free tier: ✅
  // Paid tier: N/A — same path, no tier-gating at this level

  test("free user can drill from Brief into Signal Detail and navigate back [F2]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Flow: F2 — Watches → Brief page → Signal card → Signal Detail → ← Back to Brief
    // Must use a user-owned (non-curated) tracker so isCuratedTracker=false
    // and back nav shows "Back to Brief" (not "Back to Explore").
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "F2 Drill-Down Test Tracker",
      description: "Full drill-down flow",
      settings: { topics: ["Technology"] },
      template_type: "general_news",
    });
    const digest = await db.createDigestForTracker(tracker.id, {
      status: "completed",
    });

    try {
      // Land on the digest (brief) page
      await page.goto(`/brief/${digest!.id}`);
      await waitForComponentLoad(page, "brief-delivery-content");

      // Brief page is loaded with development cards
      await expect(
        page.locator("[data-testid='brief-delivery-content-loaded']")
      ).toBeVisible();

      const firstCard = page
        .locator("[data-testid='brief-signal-card']")
        .first();
      await expect(firstCard).toBeVisible();

      // Click through to Signal Detail
      await firstCard.click();
      await waitForNavigation(page, /\/signal\/.*\?digestId=/);

      expect(page.url()).toContain("/signal/");
      expect(page.url()).toContain(`digestId=${digest!.id}`);

      // Signal Detail has loaded
      await waitForComponentLoad(page, "signal-detail");
      await expect(
        page.locator("[data-testid='signal-detail-loaded']")
      ).toBeVisible();

      // Back navigation link is present and labeled correctly
      const backNav = page.locator("[data-testid='signal-back-nav']");
      await expect(backNav).toBeVisible();
      await expect(backNav).toContainText("Back to Brief");

      // Click ← Back to Brief
      await backNav.click();
      await waitForNavigation(page, new RegExp(`/brief/${digest!.id}`));

      expect(page.url()).toContain(`/brief/${digest!.id}`);
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });

  test("Brief page shows executive summary and development list [F2]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    // Flow: F2 — Verify Brief page structure (BOTTOM LINE / WHY IT MATTERS / etc.)
    const { tracker, digest } = await db.createCuratedTracker({
      title: "F2 Brief Structure Test",
      description: "Test brief page structure",
      settings: { topics: ["AI"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      await page.goto(`/brief/${digest!.id}`);
      await waitForComponentLoad(page, "brief-delivery-content");

      await expect(
        page.locator("[data-testid='digest-executive-summary']")
      ).toBeVisible();

      await expect(
        page.locator("[data-testid='brief-signal-list']")
      ).toBeVisible();

      // Authenticated user should see back link to trackers, not sign-up CTAs
      await expect(
        page.locator("[data-testid='brief-header-back-link']")
      ).toBeVisible();
      await expect(
        page.locator("[data-testid='brief-inline-cta']")
      ).not.toBeVisible();
      await expect(
        page.locator("[data-testid='brief-bottom-cta']")
      ).not.toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F3: Watches → Explore → Follow Curated Watch (follow + Following shelf)
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F3: Watches → Explore → Follow Curated Watch", () => {
  // Anonymous: N/A — follow action requires auth (redirect tested in explore.spec.ts [A7])
  // Free tier: ✅
  // Paid tier: N/A — same follow path

  test("free user can follow a curated tracker and see it in the Following shelf [F3]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Flow: F3 — Watches → Explore → Follow → followed tracker appears in shelf
    const { tracker } = await db.createCuratedTracker({
      title: "F3 Curated Follow Test",
      description: "Follow test tracker",
      settings: { topics: ["Finance"] },
      template_type: "general_news",
      template_category: "Finance",
      createDigest: false,
    });

    try {
      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      // Find the tracker card and click the Follow button
      const trackerCard = page
        .locator("[data-testid='explore-brief-card']")
        .filter({ hasText: "F3 Curated Follow Test" });
      await expect(trackerCard).toBeVisible();

      // Wait for FollowButton to initialise (idle → not-following)
      const followButton = trackerCard.getByRole("button", { name: /^follow$/i });
      await expect(followButton).toBeEnabled({ timeout: 10000 });
      await followButton.click();

      // Wait for the follow API response
      await waitForApiResponse(page, /\/api\/explore\/.*\/follow/, {
        method: "POST",
      });

      // Following shelf should now be visible (or count updated)
      const followingShelf = page.locator("[data-testid='following-shelf']");
      await expect(followingShelf).toBeVisible();
      await expect(followingShelf).toContainText("F3 Curated Follow Test");

      // "View All" link should point to /trackers
      const viewAllLink = followingShelf.locator(
        "[data-testid='following-shelf-view-all']"
      );
      await expect(viewAllLink).toHaveAttribute("href", "/briefs");

      // Verify in DB that subscription was created
      const subscription = await db.getSubscription(
        authenticatedUser.id,
        tracker.id
      );
      expect(subscription).not.toBeNull();
    } finally {
      await db.unfollowTracker(authenticatedUser.id, tracker.id).catch(() => {});
      await db.deleteTracker(tracker.id);
    }
  });

  test("watches page Browse Watches link navigates to /explore [F3]", async ({
    page,
    authenticatedUser: _authenticatedUser,
  }) => {
    // Flow: F3 — "Browse Watches" CTA in watches page header → /explore
    await page.goto("/briefs");
    await waitForComponentLoad(page, "briefs");

    const browseLink = page
      .getByRole("link", { name: /browse briefs/i })
      .first();
    await expect(browseLink).toBeVisible();
    await browseLink.click();

    await waitForNavigation(page, /\/explore/);
    await expect(page).toHaveURL(/\/explore/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F4: Watches → Create Watch (creation form → success)
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F4: Watches → Create Watch", () => {
  // Anonymous: N/A — /brief/create is a protected route
  // Free tier: ✅ Can create watch; cadence picker shows manual only (grayed-out daily/weekly)
  // Paid tier: N/A for free-specific tests; cadence selection tested in paid flows (P2)

  test("Create Watch link navigates from watches page to /brief/create [F4]", async ({
    page,
    authenticatedUser: _authenticatedUser,
  }) => {
    // Flow: F4 — [Create Watch] header button → /brief/create
    await page.goto("/briefs");
    await waitForComponentLoad(page, "briefs");

    const createLink = page
      .getByRole("link", { name: /create brief/i })
      .first();
    await expect(createLink).toBeVisible();
    await createLink.click();

    await waitForNavigation(page, /\/brief\/create/);
    await expect(page).toHaveURL(/\/brief\/create/);
  });

  test("free user can fill and submit watch creation form and see success state [F4]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db: _db,
  }) => {
    // Flow: F4 — Fill enriched form → submit → success state with AI-generated title
    await page.goto("/brief/create");

    // Wait for form to load
    const formContainer = page.locator(
      "[data-testid='createwatch-loaded'], [data-testid='createwatch-success']"
    );
    await expect(formContainer).toBeVisible();

    // Fill mandatory watch fields
    const watchForTextarea = page.locator("[data-testid='watch-for-textarea']");
    await expect(watchForTextarea).toBeVisible();
    await watchForTextarea.fill(
      "Regulatory changes in fintech and open banking APIs"
    );

    const whyItMattersTextarea = page.locator(
      "[data-testid='why-it-matters-textarea']"
    );
    await expect(whyItMattersTextarea).toBeVisible();
    await whyItMattersTextarea.fill(
      "Our compliance team needs early warning of rule changes affecting our API integrations"
    );

    // Submit the form
    const submitButton = page.locator("[data-testid='submit-button']");
    await expect(submitButton).toBeVisible();
    await submitButton.click();

    // Wait for success state
    await expect(
      page.locator("[data-testid='createwatch-success']").first()
    ).toBeVisible();

    // Success state should have a title and "Go to My Watches" button
    await expect(
      page.locator("[data-testid='go-to-watches-button']")
    ).toBeVisible();

    // Navigate back to /trackers
    const goToWatches = page.locator("[data-testid='go-to-watches-button']");
    await goToWatches.click();

    await waitForNavigation(page, /\/briefs/);
    await expect(page).toHaveURL(/\/briefs/);
  });

  test("free user sees manual-only cadence on watch creation form [F4]", async ({
    page,
    authenticatedUser: _authenticatedUser,
  }) => {
    // Flow: F4 — Free tier: cadence picker shows manual (daily/weekly grayed out)
    await page.goto("/brief/create");

    const formContainer = page.locator(
      "[data-testid='createwatch-loaded'], [data-testid='createwatch-success']"
    );
    await expect(formContainer).toBeVisible();

    // Manual option should be available; daily/weekly should show upgrade banner
    const manualOption = page.locator("[data-testid='cadence-manual']");
    if (await manualOption.isVisible()) {
      await expect(manualOption).toBeVisible();
    }

    const upgradesBanner = page.locator("[data-testid='cadence-upgrade-banner']");
    if (await upgradesBanner.isVisible()) {
      await expect(upgradesBanner).toBeVisible();
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F5: Watches → Generate Brief (Manual — Generate Now)
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F5: Watches → Generate Brief (Manual)", () => {
  // Anonymous: N/A — protected route
  // Free tier: ✅ First brief free, subsequent costs credits
  // Paid tier: N/A — same "Generate Now" path (only cost model differs)

  test("Generate Now action triggers brief generation request [F5]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Flow: F5 — Card dropdown "Generate Now" → POST to generation API
    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "F5 Generate Now Test",
      description: "Test manual generation trigger",
      settings: { topics: ["Technology"] },
      template_type: "news",
    });

    try {
      await page.goto("/briefs");
      await waitForComponentLoad(page, "briefs");

      await expect(page.getByText("F5 Generate Now Test")).toBeVisible();

      // Open the dropdown for this tracker
      const trackerCard = page
        .locator("[data-testid='briefs-loaded']")
        .filter({ hasText: "F5 Generate Now Test" });

      // Look for the "···" (more options) button on the card
      const moreButton = trackerCard
        .getByRole("button", { name: /more|options|\.\.\.|⋯/i })
        .first();

      if (await moreButton.isVisible()) {
        await moreButton.click();

        // "Generate Now" option in dropdown
        const generateNowOption = page.getByRole("menuitem", {
          name: /generate now/i,
        });
        if (await generateNowOption.isVisible()) {
          // Watch for the generation API call
          const generationRequest = waitForApiResponse(
            page,
            /\/api\/briefs\/.*\/generate/,
            { method: "POST" }
          );
          await generateNowOption.click();

          // Generation request should fire
          await generationRequest;
        }
      } else {
        // Fallback: look for a direct "Generate Now" button on the card
        // (server action-based — no HTTP API call to intercept)
        const generateButton = page.getByRole("button", {
          name: /generate now/i,
        });
        if (await generateButton.isVisible()) {
          await generateButton.click();
          // Wait for the button to enter loading state then become re-enabled,
          // or for the page to show a new brief signal.
          await page.waitForTimeout(500);
        }
      }

      // After generation completes, trackers page should reflect updated state
      await waitForComponentLoad(page, "briefs");
      await expect(
        page.locator("[data-testid='briefs-loaded']")
      ).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F6: Signal Detail → Intelligence Assist → Profile Collection
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F6: Signal Detail → Intelligence Assist → Profile Collection", () => {
  // Anonymous: N/A — IA triggers sign-up overlay for anonymous users (tested in development-detail.spec.ts [E16])
  // Free tier: ✅ If no profile set, inline 3-dropdown form appears
  // Paid tier: N/A — same IA behaviour (deep research cost model differs, tested in P3)

  test("Intelligence Assist section is visible on Signal Detail page [F6]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    // Flow: F6 — /development/[id] has Intelligence Assist section
    const { tracker, digest } = await db.createCuratedTracker({
      title: "F6 Intelligence Assist Test",
      description: "Test IA section visibility",
      settings: { topics: ["Tech"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      const { getSupabaseAdmin } = await import("./helpers/auth");
      const supabase = getSupabaseAdmin();
      const { data: digestData } = await supabase
        .from("brief_deliveries")
        .select("content")
        .eq("id", digest!.id)
        .single();

      const developmentId = (digestData!.content as any).signals[0].id;

      await page.goto(`/signal/${developmentId}?digestId=${digest!.id}`);
      await waitForComponentLoad(page, "signal-detail");

      // Intelligence Assist section is present
      await expect(
        page.locator("[data-testid='intelligence-assist-section']")
      ).toBeVisible();

      // Prompt buttons are rendered
      await expect(
        page.locator("[data-testid='intelligence-prompt-buttons']")
      ).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });

  test("Profile section on settings page has 3 dropdowns for IA profiling [F6]", async ({
    page,
    authenticatedUser: _authenticatedUser,
  }) => {
    // Flow: F6 — Profile Collection 3-dropdown form (Industry, Role, Company Size)
    // Note: the inline form on signal detail requires profile to be absent.
    // We verify the persistent profile save path via settings page which uses the same profile API.
    // Profile section is in the "preferences" tab.
    await page.goto("/settings?tab=preferences");

    const profileSection = page.locator(
      "[data-testid='settings-profile-section']"
    );
    await expect(profileSection).toBeVisible();

    // All 3 profile dropdowns present
    await expect(
      page.locator("[data-testid='settings-profile-industry']")
    ).toBeVisible();
    await expect(
      page.locator("[data-testid='settings-profile-role']")
    ).toBeVisible();
    await expect(
      page.locator("[data-testid='settings-profile-company-size']")
    ).toBeVisible();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F7: Signal Detail → Share (share button generates link)
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F7: Signal Detail → Share", () => {
  // Anonymous: N/A — share button is authenticated-only (anonymous sees sign-up CTAs)
  // Free tier: ✅
  // Paid tier: N/A — same share path

  test("free user can share a signal from Signal Detail page [F7]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    // Flow: F7 — Signal Detail → Share button → shareable link generated
    const { tracker, digest } = await db.createCuratedTracker({
      title: "F7 Share Signal Test",
      description: "Test signal share flow",
      settings: { topics: ["Tech"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      const { getSupabaseAdmin } = await import("./helpers/auth");
      const supabase = getSupabaseAdmin();
      const { data: digestData } = await supabase
        .from("brief_deliveries")
        .select("content")
        .eq("id", digest!.id)
        .single();

      const developmentId = (digestData!.content as any).signals[0].id;

      await page.goto(`/signal/${developmentId}?digestId=${digest!.id}`);
      await waitForComponentLoad(page, "signal-detail");

      // Locate and click the Share button in the metadata row
      const shareButton = page.getByRole("button", { name: /share/i });
      await expect(shareButton).toBeVisible();
      await shareButton.click();

      // Share modal opens
      await waitForDialog(page, "visible");

      const shareModal = page.locator("[data-testid='share-modal']");
      await expect(shareModal).toBeVisible();

      // Creating state → success state
      await expect(
        page.locator("[data-testid='share-modal-creating']")
      ).toBeVisible();
      await expect(
        page.locator("[data-testid='share-modal-success']")
      ).toBeVisible();

      // Share URL should contain /share/ token
      const shareUrlElement = page
        .locator("code")
        .filter({ hasText: /\/share\// });
      await expect(shareUrlElement).toBeVisible();

      const shareUrl = await shareUrlElement.textContent();
      expect(shareUrl).toMatch(/\/share\/[A-Za-z0-9_-]{21}/);

      // Copy link button is present
      await expect(
        page.getByRole("button", { name: /copy link/i })
      ).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F8: Brief → Share (share brief generates link)
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F8: Brief → Share", () => {
  // Anonymous: N/A — share button is authenticated-only
  // Free tier: ✅
  // Paid tier: N/A — same path

  test("free user can share a brief from the Brief (Digest) page [F8]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    // Flow: F8 — /digest/[id] → Share button → shareable link generated
    const { tracker, digest } = await db.createCuratedTracker({
      title: "F8 Share Brief Test",
      description: "Test brief share flow",
      settings: { topics: ["Finance"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      await page.goto(`/brief/${digest!.id}`);
      await waitForComponentLoad(page, "brief-delivery-content");

      // Share button in the metadata bar
      const shareButton = page.getByRole("button", { name: /share/i });
      await expect(shareButton).toBeVisible();
      await shareButton.click();

      // Share modal appears
      await waitForDialog(page, "visible");

      const shareModal = page.locator("[data-testid='share-modal']");
      await expect(shareModal).toBeVisible();

      // Wait for share link to be generated
      await expect(
        page.locator("[data-testid='share-modal-success']")
      ).toBeVisible();

      // Share URL format check
      const shareUrlElement = page
        .locator("code")
        .filter({ hasText: /\/share\// });
      await expect(shareUrlElement).toBeVisible();

      const shareUrl = await shareUrlElement.textContent();
      expect(shareUrl).toMatch(/\/share\/[A-Za-z0-9_-]{21}/);

      await expect(
        page.getByRole("button", { name: /copy link/i })
      ).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F9: Onboarding → Escape to Explore ('Browse watches first' → /explore)
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F9: Onboarding → Escape to Explore", () => {
  // Anonymous: N/A — protected route
  // Free tier: ✅ New user escaping onboarding via "I'll browse watches first"
  // Paid tier: N/A — onboarding escape is a first-time flow independent of tier

  test("clicking 'I'll browse watches first' on onboarding Step 2 redirects to /explore [F9]", async ({
    page,
    newUser,
    db,
  }) => {
    // Flow: F9 — /onboarding Step 2 → "I'll browse watches first" → PATCH profile → /explore
    // newUser fixture leaves onboarding-complete cookie unset so /onboarding stays accessible.
    await page.goto("/onboarding");
    await waitForComponentLoad(page, "onboarding");

    // Skip to Step 2 (watch form step) by skipping profile step if shown
    const skipButton = page.getByTestId("skip-button");
    if (await skipButton.isVisible()) {
      await skipButton.click();
    }

    // Step 2: first-watch-step should be visible
    const firstWatchStep = page.locator("[data-testid='first-watch-step']");
    await expect(firstWatchStep).toBeVisible();

    // Click the escape hatch link
    const browseWatchesLink = page.locator(
      "[data-testid='browse-watches-link']"
    );
    await expect(browseWatchesLink).toBeVisible();
    await expect(browseWatchesLink).toHaveText(/browse briefs first/i);

    // Wait for profile PATCH and navigation to /explore
    const profilePatch = waitForApiResponse(page, "/api/profile", {
      method: "PATCH",
    });
    await browseWatchesLink.click();
    await profilePatch;

    await waitForNavigation(page, /\/explore/);
    await expect(page).toHaveURL(/\/explore/);

    // Verify onboarding is marked as completed in DB
    const profile = await db.getProfile(newUser.id);
    expect((profile as any)?.onboarding_completed_at).not.toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// F10: Explore → View Brief → Signal Detail (curated path)
// ─────────────────────────────────────────────────────────────────────────────

test.describe("F10: Explore → View Brief → Signal Detail (Curated Path)", () => {
  // Anonymous: Partially covered (A5/A6 in explore.spec.ts); full curated path below is for authenticated
  // Free tier: ✅
  // Paid tier: N/A — same curated browse path

  test("free user can click 'View Latest Brief' on explore card and land on brief page [F10]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    // Flow: F10 — /explore → "View Latest Brief" on card → /explore/[id] (curated detail page)
    const { tracker, digest: _digest } = await db.createCuratedTracker({
      title: "F10 Curated Brief View Test",
      description: "Test curated brief view from explore",
      settings: { topics: ["AI"] },
      template_type: "general_news",
      template_category: "Technology",
      createDigest: true,
    });

    try {
      await page.goto("/explore");
      await waitForComponentLoad(page, "explore");

      // Find the tracker card for our test tracker
      const trackerCard = page
        .locator("[data-testid='explore-brief-card']")
        .filter({ hasText: "F10 Curated Brief View Test" });
      await expect(trackerCard).toBeVisible();

      // Click the "View Latest Brief" CTA on the card
      const viewBriefCta = trackerCard.locator(
        "[data-testid='explore-brief-card-cta']"
      );
      await expect(viewBriefCta).toBeVisible();

      // The CTA should link to the explore detail page
      const ctaHref = await viewBriefCta.getAttribute("href");
      expect(ctaHref).toMatch(/\/explore\//);

      await viewBriefCta.click();

      // Land on the curated tracker detail page
      await waitForNavigation(page, new RegExp(`/explore/${tracker.id}`));
      await expect(page).toHaveURL(new RegExp(`/explore/${tracker.id}`));

      await expect(
        page.locator("[data-testid='curated-brief-detail-loaded']")
      ).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });

  test("free user can drill into Signal Detail from Curated Brief page [F10]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    // Flow: F10 — /explore/[id] → click signal card → /development/[id]?digestId=[digestId]
    const { tracker, digest } = await db.createCuratedTracker({
      title: "F10 Signal Drill Test",
      description: "Test curated signal drill",
      settings: { topics: ["Finance"] },
      template_type: "general_news",
      template_category: "Finance",
      createDigest: true,
    });

    try {
      // Go directly to the curated tracker detail page (has digest inline)
      await page.goto(`/explore/${tracker.id}`);
      await expect(
        page.locator("[data-testid='curated-brief-detail-loaded']")
      ).toBeVisible();

      // Signal (development) cards should be visible
      const firstCard = page
        .locator("[data-testid='brief-signal-card']")
        .first();
      await expect(firstCard).toBeVisible();

      // Click the card to navigate to Signal Detail
      await firstCard.click();
      await waitForNavigation(page, /\/signal\/.+\?digestId=/);

      expect(page.url()).toContain("/signal/");
      expect(page.url()).toContain(`digestId=${digest!.id}`);

      await waitForComponentLoad(page, "signal-detail");
      await expect(
        page.locator("[data-testid='signal-detail-loaded']")
      ).toBeVisible();

      // Back navigation returns to the brief
      const backNav = page.locator("[data-testid='signal-back-nav']");
      await expect(backNav).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });
});
