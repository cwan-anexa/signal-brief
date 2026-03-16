/**
 * @jest-environment jsdom
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EditWatchContent } from "../EditWatchContent";

// Mock next/link
jest.mock("next/link", () => {
  function MockLink({ children, href, ...props }: any) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  }
  return MockLink;
});

// Mock next/navigation
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
  })),
}));

// Mock WatchForm component
jest.mock("@/components/watch/WatchForm", () => ({
  WatchForm: ({ onSubmit, submitLabel, initialValues }: any) => (
    <div data-testid="watch-form">
      <div data-testid="watch-form-watchFor">{initialValues?.watchFor}</div>
      <div data-testid="watch-form-whyItMatters">
        {initialValues?.whyItMatters}
      </div>
      <div data-testid="watch-form-industry">{initialValues?.industry}</div>
      <div data-testid="watch-form-actionsFor">{initialValues?.actionsFor}</div>
      <div data-testid="watch-form-geographicFocus">
        {initialValues?.geographicFocus}
      </div>
      <button
        data-testid="watch-form-submit"
        onClick={() =>
          onSubmit({
            watchFor: "test watchFor",
            whyItMatters: "test whyItMatters",
            industry: "Technology",
            actionsFor: "test actionsFor",
            geographicFocus: "us",
          })
        }
      >
        {submitLabel}
      </button>
    </div>
  ),
}));

const defaultTracker = {
  id: "tracker-123",
  title: "AI Banking Disruption",
  description: "Track AI disruption in banking",
  settings: {
    watchFor: "AI disruption in banking advisory",
    whyItMatters: "Advisory revenue is 40% of our business",
    industry: "Finance",
    actionsFor: "Strategy team",
    geographicFocus: "us",
  },
  title_source: "ai_generated" as const,
};

const defaultTierContext = {
  tier: "starter" as const,
  dailySlotsUsed: 0,
  dailySlotsMax: 1,
  weeklySlotsUsed: 0,
  weeklySlotsMax: 4,
  creditsRemaining: 100,
};

const defaultProfileDefaults = {
  industry: null,
  role: null,
  primaryMarket: null,
};

describe("EditWatchContent", () => {
  beforeEach(() => {
    // Reset fetch mock before each test
    global.fetch = jest.fn() as any;

    // Mock window.matchMedia (not available in jsdom)
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: jest.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });
  });

  it("renders with data-testid='edit-watch-loaded'", () => {
    render(
      <EditWatchContent
        tracker={defaultTracker}
        profileDefaults={defaultProfileDefaults}
        tierContext={defaultTierContext}
        currentCadence="daily"
      />,
    );

    expect(screen.getByTestId("edit-watch-loaded")).toBeInTheDocument();
  });

  it("shows back link to /briefs", () => {
    render(
      <EditWatchContent
        tracker={defaultTracker}
        profileDefaults={defaultProfileDefaults}
        tierContext={defaultTierContext}
        currentCadence="daily"
      />,
    );

    const backLink = screen.getByText(/back to my briefs/i).closest("a");
    expect(backLink).toHaveAttribute("href", "/briefs");
  });

  it("pre-fills title input with tracker title", () => {
    render(
      <EditWatchContent
        tracker={defaultTracker}
        profileDefaults={defaultProfileDefaults}
        tierContext={defaultTierContext}
        currentCadence="daily"
      />,
    );

    const titleInput = screen.getByTestId(
      "edit-title-input",
    ) as HTMLInputElement;
    expect(titleInput.value).toBe("AI Banking Disruption");
  });

  it("shows 'Regenerate' button initially", () => {
    render(
      <EditWatchContent
        tracker={defaultTracker}
        profileDefaults={defaultProfileDefaults}
        tierContext={defaultTierContext}
        currentCadence="daily"
      />,
    );

    expect(screen.getByTestId("regenerate-title-button")).toBeInTheDocument();
  });

  it("clicking 'Regenerate' calls API and updates title, then hides button", async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, title: "New Generated Title" }),
    });
    global.fetch = mockFetch as any;

    render(
      <EditWatchContent
        tracker={defaultTracker}
        profileDefaults={defaultProfileDefaults}
        tierContext={defaultTierContext}
        currentCadence="daily"
      />,
    );

    const regenerateButton = screen.getByTestId("regenerate-title-button");
    fireEvent.click(regenerateButton);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        "/api/briefs/tracker-123/regenerate-title",
        { method: "POST" },
      );
    });

    await waitFor(() => {
      const titleInput = screen.getByTestId(
        "edit-title-input",
      ) as HTMLInputElement;
      expect(titleInput.value).toBe("New Generated Title");
    });

    // Button should be hidden after regeneration
    expect(
      screen.queryByTestId("regenerate-title-button"),
    ).not.toBeInTheDocument();
  });

  it("pre-fills enriched watch form fields from settings", () => {
    render(
      <EditWatchContent
        tracker={defaultTracker}
        profileDefaults={defaultProfileDefaults}
        tierContext={defaultTierContext}
        currentCadence="daily"
      />,
    );

    expect(screen.getByTestId("watch-form-watchFor").textContent).toBe(
      "AI disruption in banking advisory",
    );
    expect(screen.getByTestId("watch-form-whyItMatters").textContent).toBe(
      "Advisory revenue is 40% of our business",
    );
    expect(screen.getByTestId("watch-form-industry").textContent).toBe(
      "Finance",
    );
    expect(screen.getByTestId("watch-form-actionsFor").textContent).toBe(
      "Strategy team",
    );
    expect(screen.getByTestId("watch-form-geographicFocus").textContent).toBe(
      "us",
    );
  });

  it("pre-fills empty watch (settings without enriched fields)", () => {
    const emptyTracker = {
      id: "empty-tracker-123",
      title: "Empty Tracker Title",
      description: null,
      settings: {},
      title_source: null,
    };

    render(
      <EditWatchContent
        tracker={emptyTracker}
        profileDefaults={defaultProfileDefaults}
        tierContext={defaultTierContext}
        currentCadence="weekly"
      />,
    );

    // Should show empty strings for missing fields
    expect(screen.getByTestId("watch-form-watchFor").textContent).toBe("");
  });

  it("shows success banner after save", async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });
    global.fetch = mockFetch as any;

    render(
      <EditWatchContent
        tracker={defaultTracker}
        profileDefaults={defaultProfileDefaults}
        tierContext={defaultTierContext}
        currentCadence="daily"
      />,
    );

    // Click submit button in mocked WatchForm
    const submitButton = screen.getByTestId("watch-form-submit");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByTestId("save-success-banner")).toBeInTheDocument();
    });
  });

  it("save calls PATCH /api/briefs/tracker-123 with correct payload", async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });
    global.fetch = mockFetch as any;

    render(
      <EditWatchContent
        tracker={defaultTracker}
        profileDefaults={defaultProfileDefaults}
        tierContext={defaultTierContext}
        currentCadence="daily"
      />,
    );

    // Click submit button in mocked WatchForm
    const submitButton = screen.getByTestId("watch-form-submit");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith("/api/briefs/tracker-123", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: "AI Banking Disruption",
          title_source: "ai_generated",
          cadence: "daily",
          settings: {
            watchFor: "test watchFor",
            whyItMatters: "test whyItMatters",
            industry: "Technology",
            actionsFor: "test actionsFor",
            geographicFocus: "us",
          },
        }),
      });
    });
  });
});
