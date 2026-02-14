/**
 * Development Detail Page E2E Tests
 *
 * Tests the development detail page redesign including:
 * - Page structure with all sections (SITUATION, IMPACT, ACTION, OUTLOOK, SOURCES)
 * - High importance styling (amber border + HIGH IMPACT badge)
 * - Graceful degradation (optional sections)
 * - Back navigation to digest
 * - Intelligence Assist (authenticated and anonymous)
 * - Free-form input expansion and submission
 * - Settings profile (industry, role, company size)
 *
 * NOTE: Run with --workers=1 to avoid race conditions:
 *   pnpm exec playwright test e2e/development-detail.spec.ts --workers=1
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad, waitForNavigation, waitForApiResponse } from "./helpers/wait";

test.describe("Development Detail Page", () => {
  test("should display page structure with all sections", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create tracker with digest containing full development
    const { getSupabaseAdmin } = await import("./helpers/auth");
    const supabase = getSupabaseAdmin();

    const { tracker } = await db.createCuratedTracker({
      title: "Development Structure Test",
      description: "Test all sections present",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: false,
    });

    // Create digest with complete development
    const { data: digest, error } = await supabase
      .from("digests")
      .insert({
        tracker_id: tracker.id,
        status: "completed",
        run_date: new Date().toISOString().split("T")[0],
        content: {
          title: "Test Digest",
          summary: {
            bottomLine: "Test bottom line",
            whyItMatters: "Test why it matters",
            actionNeeded: "Test action needed",
            whatToWatch: "Test what to watch",
          },
          trackerTitle: "Development Structure Test",
          trackerDescription: "Test all sections present",
          generatedAt: new Date().toISOString(),
          developments: [
            {
              id: "dev-1",
              title: "Complete Development with All Sections",
              bullets: ["Bullet 1", "Bullet 2"], // Required: min 2
              fullSummary: ["Summary point 1", "Summary point 2", "Summary point 3"],
              whyItMatters: ["Impact 1", "Impact 2", "Impact 3"],
              actionItems: ["Action 1", "Action 2", "Action 3"],
              outlook: ["Outlook 1", "Outlook 2", "Outlook 3"],
              significance: "This is a significant development that impacts the industry.",
              actionHint: "Teams should take immediate action.",
              importance: "medium",
              sourceCount: 5,
              sources: [
                { url: "https://example.com/1", title: "Source 1", publisher: "Publisher 1" },
                { url: "https://example.com/2", title: "Source 2", publisher: "Publisher 2" },
                { url: "https://example.com/3", title: "Source 3", publisher: "Publisher 3" },
                { url: "https://example.com/4", title: "Source 4", publisher: "Publisher 4" },
                { url: "https://example.com/5", title: "Source 5", publisher: "Publisher 5" },
              ],
              publishedAt: new Date().toISOString(),
            },
          ],
        },
        sources: [],
        token_usage: 0,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create digest: ${error.message}`);
    }

    try {
      // Navigate to development detail page
      await page.goto(`/development/dev-1?digestId=${digest.id}`);

      // 🎯 GOLD STANDARD - Wait for component to load
      await waitForComponentLoad(page, "development-detail");

      // Verify loaded state
      await expect(page.locator("[data-testid='development-detail-loaded']")).toBeVisible();

      // Verify title metadata
      await expect(page.locator("[data-testid='development-title-metadata']")).toBeVisible();
      await expect(page.locator("[data-testid='development-title-metadata']")).toContainText(
        "Complete Development with All Sections"
      );
      await expect(page.locator("[data-testid='development-title-metadata']")).toContainText("5 sources");

      // Verify significance block
      await expect(page.locator("[data-testid='development-significance']")).toBeVisible();
      await expect(page.locator("[data-testid='development-significance']")).toContainText(
        "This is a significant development that impacts the industry."
      );

      // Verify SITUATION section (always present)
      const situationSection = page.locator("section").filter({ hasText: "SITUATION" });
      await expect(situationSection).toBeVisible();
      await expect(situationSection.locator("h2")).toHaveText("SITUATION");
      await expect(situationSection).toContainText("Summary point 1");
      await expect(situationSection).toContainText("Summary point 2");
      await expect(situationSection).toContainText("Summary point 3");

      // Verify IMPACT section (always present) - use first() to avoid strict mode violation
      const impactSection = page.locator("section").filter({ hasText: "IMPACT" }).first();
      await expect(impactSection).toBeVisible();
      await expect(impactSection.locator("h2")).toHaveText("IMPACT");
      await expect(impactSection).toContainText("Impact 1");
      await expect(impactSection).toContainText("Impact 2");
      await expect(impactSection).toContainText("Impact 3");

      // Verify ACTION section (conditional)
      const actionSection = page.locator("section").filter({ hasText: /^ACTION/ });
      await expect(actionSection).toBeVisible();
      await expect(actionSection.locator("h2")).toHaveText("ACTION");
      await expect(actionSection).toContainText("Action 1");
      await expect(actionSection).toContainText("Action 2");
      await expect(actionSection).toContainText("Action 3");

      // Verify OUTLOOK section (conditional)
      const outlookSection = page.locator("section").filter({ hasText: "OUTLOOK" });
      await expect(outlookSection).toBeVisible();
      await expect(outlookSection.locator("h2")).toHaveText("OUTLOOK");
      await expect(outlookSection).toContainText("Outlook 1");
      await expect(outlookSection).toContainText("Outlook 2");
      await expect(outlookSection).toContainText("Outlook 3");

      // Verify SOURCES section (using data-testid)
      const sourcesSection = page.locator("[data-testid='development-sources-section']");
      await expect(sourcesSection).toBeVisible();
      await expect(sourcesSection.locator("h2")).toHaveText("SOURCES");
      // Should show 5 source cards
      const sourceCards = sourcesSection.locator("a[target='_blank']");
      await expect(sourceCards).toHaveCount(5);

      // Verify Intelligence Assist section
      await expect(page.locator("[data-testid='intelligence-assist-section']")).toBeVisible();
      await expect(page.locator("[data-testid='intelligence-prompt-buttons']")).toBeVisible();
    } finally {
      // Cleanup
      await db.deleteTracker(tracker.id);
    }
  });

  test("should display high importance styling with amber border and badge", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create tracker with high importance development
    const { getSupabaseAdmin } = await import("./helpers/auth");
    const supabase = getSupabaseAdmin();

    const { tracker } = await db.createCuratedTracker({
      title: "High Importance Test",
      description: "Test high importance styling",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: false,
    });

    const { data: digest, error } = await supabase
      .from("digests")
      .insert({
        tracker_id: tracker.id,
        status: "completed",
        run_date: new Date().toISOString().split("T")[0],
        content: {
          title: "High Impact Digest",
          summary: "Executive summary for high impact digest.",
          generatedAt: new Date().toISOString(),
          developments: [
            {
              id: "high-dev",
              title: "High Impact Development",
              bullets: ["Bullet 1", "Bullet 2"], // Required: min 2
              fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
              whyItMatters: ["Impact 1", "Impact 2", "Impact 3"],
              significance: "Critical development",
              importance: "high",
              sourceCount: 3,
              sources: [
                { url: "https://example.com/1", title: "Source 1" },
                { url: "https://example.com/2", title: "Source 2" },
                { url: "https://example.com/3", title: "Source 3" },
              ],
              publishedAt: new Date().toISOString(),
            },
          ],
        },
        sources: [],
        token_usage: 0,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create digest: ${error.message}`);
    }

    try {
      await page.goto(`/development/high-dev?digestId=${digest.id}`);
      await waitForComponentLoad(page, "development-detail");

      // Verify title metadata has amber border-l-4
      const titleMetadata = page.locator("[data-testid='development-title-metadata']");
      await expect(titleMetadata).toBeVisible();

      // Check for amber border class (border-l-4 and border-amber-500)
      const className = await titleMetadata.getAttribute("class");
      expect(className).toContain("border-l-4");
      expect(className).toContain("border-amber-500");

      // Verify HIGH IMPACT badge is visible (use getByText with exact match to avoid title match)
      const badge = titleMetadata.getByText("HIGH IMPACT", { exact: true });
      await expect(badge).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });

  test("should gracefully handle missing actionItems and outlook sections", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create development without actionItems and outlook
    const { getSupabaseAdmin } = await import("./helpers/auth");
    const supabase = getSupabaseAdmin();

    const { tracker } = await db.createCuratedTracker({
      title: "Minimal Development Test",
      description: "Test graceful degradation",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: false,
    });

    const { data: digest, error } = await supabase
      .from("digests")
      .insert({
        tracker_id: tracker.id,
        status: "completed",
        run_date: new Date().toISOString().split("T")[0],
        content: {
          title: "Minimal Digest",
          summary: "Executive summary for minimal digest.",
          generatedAt: new Date().toISOString(),
          developments: [
            {
              id: "minimal-dev",
              title: "Minimal Development",
              bullets: ["Bullet 1", "Bullet 2"], // Required: min 2
              fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
              whyItMatters: ["Impact 1", "Impact 2", "Impact 3"],
              // No actionItems
              // No outlook
              significance: "Minimal development",
              importance: "medium",
              sourceCount: 2,
              sources: [
                { url: "https://example.com/1", title: "Source 1" },
                { url: "https://example.com/2", title: "Source 2" },
              ],
              publishedAt: new Date().toISOString(),
            },
          ],
        },
        sources: [],
        token_usage: 0,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create digest: ${error.message}`);
    }

    try {
      await page.goto(`/development/minimal-dev?digestId=${digest.id}`);
      await waitForComponentLoad(page, "development-detail");

      // Verify SITUATION and IMPACT sections ARE present (use first() to avoid strict mode)
      await expect(page.locator("section").filter({ hasText: "SITUATION" })).toBeVisible();
      await expect(page.locator("section").filter({ hasText: "IMPACT" }).first()).toBeVisible();

      // Verify ACTION section is NOT present
      const actionSection = page.locator("section").filter({ hasText: /^ACTION/ });
      await expect(actionSection).not.toBeVisible();

      // Verify OUTLOOK section is NOT present
      const outlookSection = page.locator("section").filter({ hasText: "OUTLOOK" });
      await expect(outlookSection).not.toBeVisible();

      // Verify SOURCES section IS present (using data-testid)
      await expect(page.locator("[data-testid='development-sources-section']")).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });

  test("should navigate back to digest when clicking back link", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Back Navigation Test",
      description: "Test back navigation",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      // Navigate to development detail (use first development ID from digest)
      const { getSupabaseAdmin } = await import("./helpers/auth");
      const supabase = getSupabaseAdmin();
      const { data: digestData } = await supabase
        .from("digests")
        .select("content")
        .eq("id", digest!.id)
        .single();

      const developmentId = digestData!.content.developments[0].id;

      await page.goto(`/development/${developmentId}?digestId=${digest!.id}`);
      await waitForComponentLoad(page, "development-detail");

      // Click "Back to Brief" link
      const backLink = page.locator("[data-testid='development-back-nav']");
      await expect(backLink).toBeVisible();
      await expect(backLink).toHaveText("← Back to Brief");

      await backLink.click();

      // Verify navigation to digest page
      await waitForNavigation(page, new RegExp(`/digest/${digest!.id}`));
      expect(page.url()).toContain(`/digest/${digest!.id}`);
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });

  test("should handle Intelligence Assist for authenticated users", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Intelligence Assist Test",
      description: "Test Intelligence Assist",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      // Get development ID
      const { getSupabaseAdmin } = await import("./helpers/auth");
      const supabase = getSupabaseAdmin();
      const { data: digestData } = await supabase
        .from("digests")
        .select("content")
        .eq("id", digest!.id)
        .single();

      const developmentId = digestData!.content.developments[0].id;

      // Mock the Intelligence Assist API
      await page.route(`**/api/development/${developmentId}/analyze`, async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            analysis: "This is a mock analysis of the development.",
            implications: [
              "Implication 1: Market shift expected",
              "Implication 2: Regulatory changes likely",
            ],
            bottomLine: "The development signals a major industry transition.",
            followUps: [
              { label: "What's the timeline?", promptKey: "timeline" },
              { label: "Who's affected most?", promptKey: "affected" },
            ],
          }),
        });
      });

      await page.goto(`/development/${developmentId}?digestId=${digest!.id}`);
      await waitForComponentLoad(page, "development-detail");

      // Verify Intelligence Assist section is visible
      await expect(page.locator("[data-testid='intelligence-assist-section']")).toBeVisible();

      // Click a prompt button
      const promptButtons = page.locator("[data-testid='intelligence-prompt-buttons']");
      await expect(promptButtons).toBeVisible();

      const firstButton = promptButtons.locator("button").first();
      await firstButton.click();

      // Wait for API response (loading state may be too fast to catch with mocked API)
      // So we skip checking for "Analyzing..." and just wait for the response
      await waitForApiResponse(page, `/api/development/${developmentId}/analyze`, {
        method: "POST",
      });

      // Verify response block appears
      const responseBlock = page.locator("[data-testid='intelligence-response-block']");
      await expect(responseBlock).toBeVisible();

      // Verify analysis content
      await expect(responseBlock).toContainText("This is a mock analysis of the development.");
      await expect(responseBlock).toContainText("ANALYSIS");
      await expect(responseBlock).toContainText("IMPLICATIONS");
      await expect(responseBlock).toContainText("Implication 1: Market shift expected");
      await expect(responseBlock).toContainText("Implication 2: Regulatory changes likely");
      await expect(responseBlock).toContainText("BOTTOM LINE");
      await expect(responseBlock).toContainText("The development signals a major industry transition.");

      // Verify "Deepen with web research" CTA visible (instant tier)
      await expect(responseBlock.locator("text=/Deepen with web research/i")).toBeVisible();
      await expect(responseBlock.locator("text=/10 credits/i")).toBeVisible();

      // Verify follow-up buttons appear
      const followUpButton = page.locator("button", { hasText: "What's the timeline?" });
      await expect(followUpButton).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });

  test("should show sign-up overlay for anonymous users on Intelligence Assist", async ({
    page,
    db,
  }) => {
    // Setup (no authenticatedUser fixture - anonymous)
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Anonymous Intelligence Test",
      description: "Test anonymous overlay",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      // Get development ID
      const { getSupabaseAdmin } = await import("./helpers/auth");
      const supabase = getSupabaseAdmin();
      const { data: digestData } = await supabase
        .from("digests")
        .select("content")
        .eq("id", digest!.id)
        .single();

      const developmentId = digestData!.content.developments[0].id;

      // Navigate as anonymous user
      await page.goto(`/development/${developmentId}?digestId=${digest!.id}`);
      await waitForComponentLoad(page, "development-detail");

      // Click a prompt button
      const promptButtons = page.locator("[data-testid='intelligence-prompt-buttons']");
      const firstButton = promptButtons.locator("button").first();
      await firstButton.click();

      // Verify anonymous overlay appears
      const overlay = page.locator("[data-testid='intelligence-anonymous-overlay']");
      await expect(overlay).toBeVisible();
      await expect(overlay).toContainText("Sign up to get Intelligence Assist");
      await expect(overlay.locator("button", { hasText: "Sign Up Free" })).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });

  test("should handle free-form input expansion and submission", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Free-form Input Test",
      description: "Test free-form input",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      // Get development ID
      const { getSupabaseAdmin } = await import("./helpers/auth");
      const supabase = getSupabaseAdmin();
      const { data: digestData } = await supabase
        .from("digests")
        .select("content")
        .eq("id", digest!.id)
        .single();

      const developmentId = digestData!.content.developments[0].id;

      // Mock API
      await page.route(`**/api/development/${developmentId}/analyze`, async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            analysis: "Response to free-form query",
            bottomLine: "Free-form bottom line",
          }),
        });
      });

      await page.goto(`/development/${developmentId}?digestId=${digest!.id}`);
      await waitForComponentLoad(page, "development-detail");

      // Click "Ask something specific" toggle
      const toggle = page.locator("[data-testid='intelligence-freeform-toggle']");
      await expect(toggle).toBeVisible();
      await expect(toggle).toHaveText("Ask something specific ›");
      await toggle.click();

      // Verify input expands
      const freeformInput = page.locator("[data-testid='intelligence-freeform-input']");
      await expect(freeformInput).toBeVisible();

      // Type query
      const input = freeformInput.locator("input[type='text']");
      await input.fill("How does this affect startups?");

      // Submit
      const analyzeButton = freeformInput.locator("button", { hasText: "Analyze" });
      await expect(analyzeButton).toBeEnabled();
      await analyzeButton.click();

      // Wait for response
      await waitForApiResponse(page, `/api/development/${developmentId}/analyze`, {
        method: "POST",
      });

      // Verify response appears
      const responseBlock = page.locator("[data-testid='intelligence-response-block']");
      await expect(responseBlock).toBeVisible();
      await expect(responseBlock).toContainText("How does this affect startups?");
      await expect(responseBlock).toContainText("Response to free-form query");
      await expect(responseBlock).toContainText("Free-form bottom line");
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });

  test("should persist profile settings (industry, role, company size)", async ({
    page,
    authenticatedUser,
  }) => {
    // Mock GET /api/profile - initial state
    await page.route("**/api/profile", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            industry: null,
            role: null,
            companySize: null,
          }),
        });
      } else if (route.request().method() === "PATCH") {
        // Mock PATCH response - return updated profile
        const body = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            industry: body.industry ?? null,
            role: body.role ?? null,
            companySize: body.companySize ?? null,
          }),
        });
      }
    });

    // Navigate to settings page
    await page.goto("/settings");

    // Wait for profile section to load
    const profileSection = page.locator("[data-testid='settings-profile-section']");
    await expect(profileSection).toBeVisible();

    // Fill industry dropdown
    const industrySelect = page.locator("[data-testid='settings-profile-industry']");
    await expect(industrySelect).toBeVisible();
    await industrySelect.selectOption("Technology");

    // Wait for PATCH request
    await waitForApiResponse(page, "/api/profile", { method: "PATCH" });

    // Fill role dropdown
    const roleSelect = page.locator("[data-testid='settings-profile-role']");
    await roleSelect.selectOption("Manager");
    await waitForApiResponse(page, "/api/profile", { method: "PATCH" });

    // Fill company size dropdown
    const companySizeSelect = page.locator("[data-testid='settings-profile-company-size']");
    await companySizeSelect.selectOption("51-200");
    await waitForApiResponse(page, "/api/profile", { method: "PATCH" });

    // Mock GET response with saved values for reload verification
    await page.route("**/api/profile", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            industry: "Technology",
            role: "Manager",
            companySize: "51-200",
          }),
        });
      }
    });

    // Reload page to verify persistence
    await page.reload();

    // Wait for profile section to load again
    await expect(profileSection).toBeVisible();

    // Verify values are retained
    await expect(industrySelect).toHaveValue("Technology");
    await expect(roleSelect).toHaveValue("Manager");
    await expect(companySizeSelect).toHaveValue("51-200");
  });
});
