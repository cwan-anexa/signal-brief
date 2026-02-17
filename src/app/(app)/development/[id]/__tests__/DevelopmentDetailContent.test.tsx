/**
 * @jest-environment jsdom
 */

// Mock environment variables BEFORE any imports
process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-key";

import { render, screen, waitFor } from "@testing-library/react";
import { DevelopmentDetailContent } from "../DevelopmentDetailContent";
import { type KeyDevelopment, type DigestResponse } from "@/contracts/digest";

// Mock fetch
global.fetch = jest.fn();

// Mock Supabase client
jest.mock("@/lib/supabase/browser", () => ({
  createBrowserClient: jest.fn(() => ({
    auth: {
      getSession: jest.fn(() =>
        Promise.resolve({
          data: { session: { user: { id: "test-user" } } },
        })
      ),
    },
  })),
}));

// Mock next/navigation (required by IntelligenceAssist child component)
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
  })),
}));

describe("DevelopmentDetailContent", () => {
  const mockDevelopment: KeyDevelopment = {
    id: "dev-1",
    title: "SEC Finalizes AI Disclosure Requirements",
    significance: "New rules require all public companies to disclose AI usage",
    fullSummary: [
      "The SEC voted 3-2 to approve the AI Transparency in Public Companies Act",
      "The rule takes effect Q3 2026, with a 180-day comment period",
    ],
    whyItMatters: [
      "First federal AI disclosure mandate for public companies",
      "Could set precedent for global AI governance standards",
    ],
    actionItems: ["Review current AI usage documentation", "Consult legal team"],
    outlook: ["Expect similar mandates from EU regulators"],
    sources: [
      {
        url: "https://example.com/article",
        title: "SEC Approves AI Rules",
        publisher: "TechNews",
      },
    ],
    sourceCount: 5,
    importance: "high",
    publishedAt: "2026-02-14T10:00:00Z",
    suggestedFollowUps: [
      {
        label: "What are we missing?",
        promptKey: "missing",
        contextAnswerable: true,
      },
    ],
    freeFormExample: "How does this affect startups?",
  };

  const mockDigestResponse: DigestResponse = {
    id: "digest-1",
    trackerId: "tracker-1",
    trackerTitle: "AI Regulation Watch",
    trackerDescription: "Track AI policy developments",
    isCuratedTracker: true,
    developments: [mockDevelopment],
    generatedAt: "2026-02-14T09:00:00Z",
    topics: ["AI Policy"],
    locale: { country: "US" },
    geographicFocus: "US",
    timeframe: "today",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: mockDigestResponse,
      }),
    });
  });

  it("renders loading state initially", () => {
    render(
      <DevelopmentDetailContent developmentId="dev-1" digestId="digest-1" />
    );

    expect(
      screen.getByTestId("development-detail-loading")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Loading development details...")
    ).toBeInTheDocument();
  });

  it("renders all sections with mock data", async () => {
    render(
      <DevelopmentDetailContent developmentId="dev-1" digestId="digest-1" />
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("development-detail-loaded")
      ).toBeInTheDocument();
    });

    // Title and metadata
    expect(screen.getByText(mockDevelopment.title)).toBeInTheDocument();
    expect(screen.getByText("HIGH IMPACT")).toBeInTheDocument();
    expect(screen.getByText("5 sources")).toBeInTheDocument();

    // Significance block
    expect(screen.getByText(mockDevelopment.significance!)).toBeInTheDocument();

    // SITUATION section
    expect(screen.getByText("SITUATION")).toBeInTheDocument();
    expect(
      screen.getByText(mockDevelopment.fullSummary[0])
    ).toBeInTheDocument();

    // IMPACT section
    expect(screen.getByText("IMPACT")).toBeInTheDocument();
    expect(
      screen.getByText(mockDevelopment.whyItMatters[0])
    ).toBeInTheDocument();

    // ACTION section (conditional)
    expect(screen.getByText("ACTION")).toBeInTheDocument();
    expect(screen.getByText(mockDevelopment.actionItems![0])).toBeInTheDocument();

    // OUTLOOK section (conditional)
    expect(screen.getByText("OUTLOOK")).toBeInTheDocument();
    expect(screen.getByText(mockDevelopment.outlook![0])).toBeInTheDocument();

    // Sources section
    expect(screen.getByTestId("development-sources-section")).toBeInTheDocument();

    // Intelligence Assist
    expect(
      screen.getByTestId("intelligence-assist-section")
    ).toBeInTheDocument();
  });

  it("conditionally renders ACTION and OUTLOOK sections", async () => {
    // Create development without ACTION and OUTLOOK
    const developmentWithoutOptionalFields: KeyDevelopment = {
      ...mockDevelopment,
      actionItems: undefined,
      outlook: undefined,
    };

    const digestWithoutOptional: DigestResponse = {
      ...mockDigestResponse,
      developments: [developmentWithoutOptionalFields],
    };

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: digestWithoutOptional,
      }),
    });

    render(
      <DevelopmentDetailContent developmentId="dev-1" digestId="digest-1" />
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("development-detail-loaded")
      ).toBeInTheDocument();
    });

    // SITUATION and IMPACT should still be present
    expect(screen.getByText("SITUATION")).toBeInTheDocument();
    expect(screen.getByText("IMPACT")).toBeInTheDocument();

    // ACTION and OUTLOOK should NOT be present
    expect(screen.queryByText("ACTION")).not.toBeInTheDocument();
    expect(screen.queryByText("OUTLOOK")).not.toBeInTheDocument();
  });

  it("renders high importance styling", async () => {
    render(
      <DevelopmentDetailContent developmentId="dev-1" digestId="digest-1" />
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("development-detail-loaded")
      ).toBeInTheDocument();
    });

    const titleMetadata = screen.getByTestId("development-title-metadata");
    expect(titleMetadata).toHaveClass("border-highlight");
  });

  it("renders error state when digestId is missing", async () => {
    render(<DevelopmentDetailContent developmentId="dev-1" />);

    await waitFor(() => {
      expect(
        screen.getByTestId("development-detail-error")
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText("This development must be accessed from a digest page.")
    ).toBeInTheDocument();
  });

  it("renders error state when development not found", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          ...mockDigestResponse,
          developments: [], // Empty developments
        },
      }),
    });

    render(
      <DevelopmentDetailContent developmentId="dev-1" digestId="digest-1" />
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("development-detail-error")
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText("Development not found in current digest.")
    ).toBeInTheDocument();
  });

  it("renders error state when API fails", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 500,
    });

    render(
      <DevelopmentDetailContent developmentId="dev-1" digestId="digest-1" />
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("development-detail-error")
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText("Failed to load development. Please try again.")
    ).toBeInTheDocument();
  });

  it("shows back navigation when digestId is provided", async () => {
    render(
      <DevelopmentDetailContent developmentId="dev-1" digestId="digest-1" />
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("development-detail-loaded")
      ).toBeInTheDocument();
    });

    expect(screen.getByTestId("development-back-nav")).toBeInTheDocument();
  });
});
