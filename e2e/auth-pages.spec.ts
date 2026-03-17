/**
 * Auth Pages E2E Tests — Sign-In & Sign-Up Page Rendering
 *
 * Tests auth page rendering, form elements, cross-navigation, and responsive layout.
 * Does NOT test actual auth completion (requires Clerk testing tokens — see auth.spec.ts).
 *
 * Flows tested:
 * A4: Sign-in page rendering & cross-link to sign-up
 * A2: Sign-up page rendering & cross-link to sign-in
 */

import { test, expect } from "@playwright/test";

test.describe("Sign-In Page Rendering [A4]", () => {
  // Anonymous: ✅ tested below — public page
  // Free tier: N/A — authenticated users redirected to /trackers
  // Paid tier: N/A — authenticated users redirected to /trackers

  test("should render sign-in page with form elements [A4]", async ({
    page,
  }) => {
    // Flow: A4 — Landing → Sign In (page rendering)
    await page.goto("/sign-in");

    // Wait for page to render
    await expect(page.getByTestId("signin-loaded")).toBeVisible();
    await expect(page.getByTestId("auth-form-card")).toBeVisible();

    // Verify heading and subtitle
    await expect(
      page.getByRole("heading", { name: "Welcome back" }),
    ).toBeVisible();
    await expect(
      page.getByText("Sign in to your intelligence briefs"),
    ).toBeVisible();

    // Verify Google OAuth button
    await expect(
      page.getByRole("button", { name: /continue with google/i }),
    ).toBeVisible();

    // Verify email field
    await expect(page.getByText("Email address")).toBeVisible();

    // Verify password field
    await expect(page.getByText("Password", { exact: true })).toBeVisible();

    // Verify forgot password link
    await expect(page.getByText("Forgot password?")).toBeVisible();

    // Verify submit button
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  });

  test("should navigate to sign-up page via cross-link [A4]", async ({
    page,
  }) => {
    // Flow: A4 — Sign-in cross-link navigation to sign-up
    await page.goto("/sign-in");
    await expect(page.getByTestId("signin-loaded")).toBeVisible();

    // Verify cross-link text and label
    await expect(page.getByText("Don't have an account?")).toBeVisible();
    const signUpLink = page.getByRole("link", { name: "Get started free" });
    await expect(signUpLink).toBeVisible();

    // Click cross-link and verify navigation
    await signUpLink.click();
    await expect(page).toHaveURL(/\/sign-up/);
    await expect(page.getByTestId("signup-loaded")).toBeVisible();
  });

  test("should toggle password visibility [A4]", async ({ page }) => {
    // Flow: A4 — Sign-in password visibility toggle
    await page.goto("/sign-in");
    await expect(page.getByTestId("signin-loaded")).toBeVisible();

    // Initially password field should be type="password"
    const showButton = page.getByRole("button", { name: "Show password" });
    await expect(showButton).toBeVisible();

    // Toggle to show password
    await showButton.click();

    // Now the hide button should be visible
    const hideButton = page.getByRole("button", { name: "Hide password" });
    await expect(hideButton).toBeVisible();
  });
});

test.describe("Sign-Up Page Rendering [A2]", () => {
  // Anonymous: ✅ tested below — public page
  // Free tier: N/A — authenticated users redirected to /trackers
  // Paid tier: N/A — authenticated users redirected to /trackers

  test("should render sign-up page with form elements [A2]", async ({
    page,
  }) => {
    // Flow: A2 — Landing → Sign Up (page rendering)
    await page.goto("/sign-up");

    // Wait for page to render
    await expect(page.getByTestId("signup-loaded")).toBeVisible();
    await expect(page.getByTestId("auth-form-card")).toBeVisible();

    // Verify heading and subtitle
    await expect(
      page.getByRole("heading", { name: "Create your account" }),
    ).toBeVisible();
    await expect(
      page.getByText("Start receiving curated intelligence briefs"),
    ).toBeVisible();

    // Verify Google OAuth button
    await expect(
      page.getByRole("button", { name: /continue with google/i }),
    ).toBeVisible();

    // Verify email field
    await expect(page.getByText("Email address")).toBeVisible();

    // Verify password field
    await expect(page.getByText("Password", { exact: true })).toBeVisible();

    // Verify submit button
    await expect(
      page.getByRole("button", { name: "Get Started Free" }),
    ).toBeVisible();

    // Verify legal line
    await expect(
      page.getByText("By continuing, you agree to our"),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Terms" })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Privacy Policy" }),
    ).toBeVisible();
  });

  test("should navigate to sign-in page via cross-link [A2]", async ({
    page,
  }) => {
    // Flow: A2 — Sign-up cross-link navigation to sign-in
    await page.goto("/sign-up");
    await expect(page.getByTestId("signup-loaded")).toBeVisible();

    // Verify cross-link text and label
    await expect(page.getByText("Already have an account?")).toBeVisible();
    const signInLink = page.getByRole("link", { name: "Sign in" });
    await expect(signInLink).toBeVisible();

    // Click cross-link and verify navigation
    await signInLink.click();
    await expect(page).toHaveURL(/\/sign-in/);
    await expect(page.getByTestId("signin-loaded")).toBeVisible();
  });

  test("should toggle password visibility [A2]", async ({ page }) => {
    // Flow: A2 — Sign-up password visibility toggle
    await page.goto("/sign-up");
    await expect(page.getByTestId("signup-loaded")).toBeVisible();

    // Initially password field should be type="password"
    const showButton = page.getByRole("button", { name: "Show password" });
    await expect(showButton).toBeVisible();

    // Toggle to show password
    await showButton.click();

    // Now the hide button should be visible
    const hideButton = page.getByRole("button", { name: "Hide password" });
    await expect(hideButton).toBeVisible();
  });
});

test.describe("Auth Pages — Responsive Layout", () => {
  // Anonymous: ✅ tested below — public pages
  // Free tier: N/A — authenticated users redirected
  // Paid tier: N/A — authenticated users redirected

  test("should show brand panel on desktop viewport [A4]", async ({ page }) => {
    // Flow: A4 — Sign-in brand panel visibility on desktop
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/sign-in");
    await expect(page.getByTestId("signin-loaded")).toBeVisible();

    // Brand panel should be visible on desktop (lg breakpoint)
    await expect(page.getByTestId("auth-brand-panel")).toBeVisible();

    // Verify brand panel content
    await expect(
      page.getByText("Clarity on what matters. Before the chase."),
    ).toBeVisible();
  });

  test("should hide brand panel on mobile viewport [A4]", async ({ page }) => {
    // Flow: A4 — Sign-in brand panel hidden on mobile
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/sign-in");
    await expect(page.getByTestId("signin-loaded")).toBeVisible();

    // Brand panel should be hidden on mobile (below lg breakpoint)
    await expect(page.getByTestId("auth-brand-panel")).not.toBeVisible();

    // Mobile logo should be visible instead (in AuthFormCard)
    await expect(
      page.getByRole("link", { name: "SignalBrief" }).first(),
    ).toBeVisible();
  });

  test("should show brand panel on desktop for sign-up [A2]", async ({
    page,
  }) => {
    // Flow: A2 — Sign-up brand panel visibility on desktop
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/sign-up");
    await expect(page.getByTestId("signup-loaded")).toBeVisible();

    // Brand panel should be visible on desktop
    await expect(page.getByTestId("auth-brand-panel")).toBeVisible();
  });
});

test.describe("Auth Pages — Cross-Navigation Round Trip", () => {
  // Anonymous: ✅ tested below — public pages
  // Free tier: N/A — authenticated users redirected
  // Paid tier: N/A — authenticated users redirected

  test("should navigate sign-in → sign-up → sign-in [A4][A2]", async ({
    page,
  }) => {
    // Flow: A4 + A2 — Cross-link round trip navigation
    await page.goto("/sign-in");
    await expect(page.getByTestId("signin-loaded")).toBeVisible();

    // Navigate to sign-up
    await page.getByRole("link", { name: "Get started free" }).click();
    await expect(page).toHaveURL(/\/sign-up/);
    await expect(page.getByTestId("signup-loaded")).toBeVisible();

    // Navigate back to sign-in
    await page.getByRole("link", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/sign-in/);
    await expect(page.getByTestId("signin-loaded")).toBeVisible();
  });
});
