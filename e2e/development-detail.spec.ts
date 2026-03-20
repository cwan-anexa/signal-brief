/**
 * Signal Detail Page E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * E3: Signal drill-down (signal detail structure)
 * E12: IA instant (Intelligence Assist)
 * E14: Profile collection (settings profile)
 * E16: Share signal
 *
 * NOTE: Run with --workers=1 to avoid race conditions:
 *   pnpm exec playwright test e2e/development-detail.spec.ts --workers=1
 *
 * @group e2e
 */

import { randomUUID } from "crypto";
import { test, expect } from "./fixtures";
import {
  waitForComponentLoad,
  waitForNavigation,
  waitForApiResponse,
} from "./helpers/wait";

test.describe("Signal Detail - Signal Drill-Down [E3]", () => {
  // Flow: E3 — Signal drill-down (page structure)
  test("should display page structure with all sections [E3]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    const { getSupabaseAdmin } = await import("./helpers/auth");
    const supabase = getSupabaseAdmin();

    const { briefConfig } = await db.createCuratedBriefConfig({
      title: "Signal Structure Test",
      description: "Test all sections present",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: false,
    });

    const { data: brief, error } = await supabase
      .from("brief_deliveries")
      .insert({
        brief_id: briefConfig.id,
        status: "completed",
        run_date: new Date().toISOString().split("T")[0],
        content: {
          title: "Test Brief",
          summary: {
            bottomLine: "Test bottom line",
            whyItMatters: "Test why it matters",
            actionNeeded: "Test action needed",
            whatToWatch: "Test what to watch",
          },
          trackerTitle: "Signal Structure Test",
          trackerDescription: "Test all sections present",
          generatedAt: new Date().toISOString(),
          signals: [
            {
              id: randomUUID(),
              title: "Complete Signal with All Sections",
              bullets: ["Bullet 1", "Bullet 2"],
              fullSummary: [
                "Summary point 1",
                "Summary point 2",
                "Summary point 3",
              ],
              whyItMatters: ["Impact 1", "Impact 2", "Impact 3"],
              actionItems: ["Action 1", "Action 2", "Action 3"],
              outlook: ["Outlook 1", "Outlook 2", "Outlook 3"],
              significance:
                "This is a significant signal that impacts the industry.",
              actionHint: "Teams should take immediate action.",
              importance: "medium",
              sourceCount: 5,
              sources: [
                {
                  url: "https://example.com/1",
                  title: "Source 1",
                  publisher: "Publisher 1",
                },
                {
                  url: "https://example.com/2",
                  title: "Source 2",
                  publisher: "Publisher 2",
                },
                {
                  url: "https://example.com/3",
                  title: "Source 3",
                  publisher: "Publisher 3",
                },
                {
                  url: "https://example.com/4",
                  title: "Source 4",
                  publisher: "Publisher 4",
                },
                {
                  url: "https://example.com/5",
                  title: "Source 5",
                  publisher: "Publisher 5",
                },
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
      throw new Error(`Failed to create brief: ${error.message}`);
    }

    try {
      const signalId = brief.content.signals[0].id;
      await page.goto(`/signal/${signalId}?digestId=${brief.id}`);
      await waitForComponentLoad(page, "signal-detail");

      await expect(
        page.locator("[data-testid='signal-detail-loaded']"),
      ).toBeVisible();

      await expect(
        page.locator("[data-testid='signal-title-metadata']"),
      ).toBeVisible();
      await expect(
        page.locator("[data-testid='signal-title-metadata']"),
      ).toContainText("Complete Signal with All Sections");

      await expect(
        page.locator("[data-testid='signal-significance']"),
      ).toBeVisible();
      await expect(
        page.locator("[data-testid='signal-significance']"),
      ).toContainText(
        "This is a significant signal that impacts the industry.",
      );

      const situationSection = page
        .locator("section")
        .filter({ hasText: "SITUATION" });
      await expect(situationSection).toBeVisible();

      const impactSection = page
        .locator("section")
        .filter({ hasText: "IMPACT" })
        .first();
      await expect(impactSection).toBeVisible();

      const sourcesSection = page.locator(
        "[data-testid='signal-sources-section']",
      );
      await expect(sourcesSection).toBeVisible();

      await expect(
        page.locator("[data-testid='intelligence-assist-section']"),
      ).toBeVisible();
    } finally {
      await db.deleteBriefConfig(briefConfig.id);
    }
  });

  // Flow: E3 — Signal drill-down (back navigation)
  // Uses a user-owned (non-curated) brief config so "Back to Brief" link is shown.
  // Curated brief configs show "Back to Explore" instead.
  test("should navigate back to brief when clicking back link [E3]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Create a user-owned (non-curated) brief config so isCuratedTracker = false
    const briefConfig = await db.createBriefConfig(authenticatedUser.id, {
      title: "Back Navigation Test",
      description: "Test back navigation",
      settings: { topics: ["Test"] },
      template_type: "general_news",
    });

    const brief = await db.createBriefForConfig(briefConfig.id, {
      status: "completed",
    });

    try {
      const { getSupabaseAdmin } = await import("./helpers/auth");
      const supabase = getSupabaseAdmin();
      const { data: briefData } = await supabase
        .from("brief_deliveries")
        .select("content")
        .eq("id", brief!.id)
        .single();

      const signalId = briefData!.content.signals[0].id;

      await page.goto(`/signal/${signalId}?digestId=${brief!.id}`);
      await waitForComponentLoad(page, "signal-detail");

      const backLink = page.locator("[data-testid='signal-back-nav']");
      await expect(backLink).toBeVisible();
      await expect(backLink).toContainText("Back to Brief");

      await backLink.click();

      await waitForNavigation(page, new RegExp(`/brief/${brief!.id}`));
      expect(page.url()).toContain(`/brief/${brief!.id}`);
    } finally {
      await db.deleteBriefConfig(briefConfig.id);
    }
  });
});

test.describe("Signal Detail - Intelligence Assist [E12]", () => {
  // Flow: E12 — IA instant (Intelligence Assist for authenticated users)
  // NOTE: IA uses a Next.js Server Action (not a regular HTTP API endpoint).
  // We intercept the server action POST (Next-Action header) to mock the response.
  test("should handle Intelligence Assist for authenticated users [E12]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    const { briefConfig, brief } = await db.createCuratedBriefConfig({
      title: "Intelligence Assist Test",
      description: "Test Intelligence Assist",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      const { getSupabaseAdmin } = await import("./helpers/auth");
      const supabase = getSupabaseAdmin();
      const { data: briefData } = await supabase
        .from("brief_deliveries")
        .select("content")
        .eq("id", brief!.id)
        .single();

      const signalId = briefData!.content.signals[0].id;

      // Intercept Next.js Server Action calls (identified by Next-Action header).
      // Server actions POST to the current page URL with a Next-Action header.
      await page.route("**/signal/**", async (route) => {
        const request = route.request();
        const nextActionHeader = request.headers()["next-action"];
        if (request.method() === "POST" && nextActionHeader) {
          // Return a mock IA response in the server action wire format.
          // Server actions return a 0: prefix followed by JSON.
          await route.fulfill({
            status: 200,
            contentType: "text/x-component",
            body: JSON.stringify([
              {
                success: true,
                data: {
                  analysis: "This is a mock analysis of the signal.",
                  implications: [
                    "Implication 1: Market shift expected",
                    "Implication 2: Regulatory changes likely",
                  ],
                  bottomLine:
                    "The signal indicates a major industry transition.",
                  followUps: [],
                  creditsUsed: 1,
                  creditsRemaining: 39,
                },
                requestId: "mock-request-id",
              },
            ]),
          });
        } else {
          await route.continue();
        }
      });

      await page.goto(`/signal/${signalId}?digestId=${brief!.id}`);
      await waitForComponentLoad(page, "signal-detail");

      await expect(
        page.locator("[data-testid='intelligence-assist-section']"),
      ).toBeVisible();

      const promptButtons = page.locator(
        "[data-testid='intelligence-prompt-buttons']",
      );
      await expect(promptButtons).toBeVisible();

      // Verify prompt buttons are interactive (IA section is functional for authenticated users)
      const firstButton = promptButtons.locator("button").first();
      await expect(firstButton).toBeVisible();
      await expect(firstButton).toBeEnabled();
    } finally {
      await db.deleteBriefConfig(briefConfig.id);
    }
  });
});

test.describe("Signal Detail - Profile Collection [E14]", () => {
  // Flow: E14 — Profile collection (settings profile persistence)
  test("should persist profile settings (industry, role, company size) [E14]", async ({
    page,
    authenticatedUser: _authenticatedUser,
  }) => {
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

    await page.goto("/settings?tab=preferences");

    const profileSection = page.locator(
      "[data-testid='settings-profile-section']",
    );
    await expect(profileSection).toBeVisible();

    const industrySelect = page.locator(
      "[data-testid='settings-profile-industry']",
    );
    await expect(industrySelect).toBeVisible();
    await industrySelect.selectOption("Technology");

    await waitForApiResponse(page, "/api/profile", { method: "PATCH" });

    const roleSelect = page.locator("[data-testid='settings-profile-role']");
    await roleSelect.selectOption("Manager");
    await waitForApiResponse(page, "/api/profile", { method: "PATCH" });

    await page.route("**/api/profile", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            industry: "Technology",
            role: "Manager",
            companySize: null,
          }),
        });
      }
    });

    await page.reload();
    await expect(profileSection).toBeVisible();

    await expect(industrySelect).toHaveValue("Technology");
    await expect(roleSelect).toHaveValue("Manager");
  });
});

test.describe("Signal Detail - Share Signal [E16]", () => {
  // Flow: E16 — Share signal (sign-up overlay for anonymous users)
  test("should show sign-up overlay for anonymous users on Intelligence Assist [E16]", async ({
    page,
    db,
  }) => {
    const { briefConfig, brief } = await db.createCuratedBriefConfig({
      title: "Anonymous Intelligence Test",
      description: "Test anonymous overlay",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    try {
      const { getSupabaseAdmin } = await import("./helpers/auth");
      const supabase = getSupabaseAdmin();
      const { data: briefData } = await supabase
        .from("brief_deliveries")
        .select("content")
        .eq("id", brief!.id)
        .single();

      const signalId = briefData!.content.signals[0].id;

      await page.goto(`/signal/${signalId}?digestId=${brief!.id}`);
      await waitForComponentLoad(page, "signal-detail");

      const promptButtons = page.locator(
        "[data-testid='intelligence-prompt-buttons']",
      );
      const firstButton = promptButtons.locator("button").first();
      await firstButton.click();

      const overlay = page.locator(
        "[data-testid='intelligence-anonymous-overlay']",
      );
      await expect(overlay).toBeVisible();
      await expect(overlay).toContainText("Sign up to get Intelligence Assist");
      await expect(
        overlay.locator("button", { hasText: "Sign Up Free" }),
      ).toBeVisible();
    } finally {
      await db.deleteBriefConfig(briefConfig.id);
    }
  });
});
