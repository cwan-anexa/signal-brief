/**
 * Share Page Tests
 * Tests public share page rendering and edge states
 *
 * @jest-environment jsdom
 */

/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";

// Mock nanoid first (before share-repository import)
jest.mock("nanoid", () => ({
  nanoid: jest.fn(() => "V1StGXR8_Z5jdHi6B-myT"),
}));

// Mock dependencies before importing the page
jest.mock("@/lib/db/repositories/share-repository");
jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("notFound");
  }),
}));

// Import after mocking
import SharePage, { generateMetadata } from "../page";
import * as shareRepo from "@/lib/db/repositories/share-repository";

const mockFindByToken = shareRepo.findByToken as jest.MockedFunction<
  typeof shareRepo.findByToken
>;

// Mock Next.js Link component
jest.mock("next/link", () => {
  return function MockLink({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) {
    return <a href={href}>{children}</a>;
  };
});

describe("Share Page", () => {
  const VALID_TOKEN = "V1StGXR8_Z5jdHi6B-myT";

  const mockDigestContent = {
    stories: [
      {
        id: "story-1",
        title: "Breaking News Story",
        summary: ["Summary point 1", "Summary point 2", "Summary point 3"],
        whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
        sources: [
          {
            url: "https://example.com/article",
            title: "Article Title",
            publisher: "Example Publisher",
          },
        ],
        publishedAt: "2026-02-04T10:00:00Z",
        imageUrl: "https://example.com/image.jpg",
        topics: ["Technology", "AI"],
      },
      {
        id: "story-2",
        title: "Second Story",
        summary: ["Another summary"],
        whyItMatters: ["Another reason"],
        sources: [
          {
            url: "https://example.com/article2",
            publisher: "News Source",
          },
        ],
      },
    ],
    trackerTitle: "Tech News Digest",
    generatedAt: "2026-02-04T09:00:00Z",
  };

  const mockValidShare = {
    id: "share-id",
    share_token: VALID_TOKEN,
    digest_id: "digest-id",
    story_id: null,
    created_by: null,
    expires_at: "2026-03-04T00:00:00Z", // Future date
    revoked_at: null,
    created_at: "2026-02-04T00:00:00Z",
    digest: {
      id: "digest-id",
      tracker_id: "tracker-id",
      run_date: "2026-02-04T09:00:00Z",
      content: mockDigestContent,
      status: "completed",
    },
  };

  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe("Valid Share", () => {
    it("renders digest content with stories", async () => {
      mockFindByToken.mockResolvedValue(mockValidShare);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      render(await SharePage(props));

      // Check header
      expect(screen.getByText("Shared Brief")).toBeInTheDocument();
      expect(screen.getByText("Tech News Digest")).toBeInTheDocument();
      expect(
        screen.getByText(/This is an unlisted snapshot link/i)
      ).toBeInTheDocument();

      // Check stories are rendered
      expect(screen.getByText("Breaking News Story")).toBeInTheDocument();
      expect(screen.getByText("Second Story")).toBeInTheDocument();

      // Check CTA
      expect(
        screen.getByText(/Want your own personalized news digest?/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/Create your own tracker/i)).toBeInTheDocument();
    });

    it("displays generated date from digest run_date", async () => {
      mockFindByToken.mockResolvedValue(mockValidShare);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      render(await SharePage(props));

      // Check that generated date is displayed (format may vary by locale)
      expect(screen.getByText(/Generated on/i)).toBeInTheDocument();
    });

    it("renders story cards without links", async () => {
      mockFindByToken.mockResolvedValue(mockValidShare);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      const { container } = render(await SharePage(props));

      // Story cards should not contain links to /story/[id]
      const storyLinks = container.querySelectorAll('a[href^="/story/"]');
      expect(storyLinks.length).toBe(0);
    });
  });

  describe("Not Found", () => {
    it("renders not found message when share does not exist", async () => {
      mockFindByToken.mockResolvedValue(null);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      render(await SharePage(props));

      expect(screen.getByText("Share Not Found")).toBeInTheDocument();
      expect(
        screen.getByText(
          /This link is no longer available. It may have been revoked or never existed./i
        )
      ).toBeInTheDocument();
    });

    it("renders not found message when share is revoked", async () => {
      // findByToken already filters out revoked shares, so it returns null
      mockFindByToken.mockResolvedValue(null);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      render(await SharePage(props));

      expect(screen.getByText("Share Not Found")).toBeInTheDocument();
    });
  });

  describe("Expired Share", () => {
    it("renders expired message when share has expired", async () => {
      const expiredShare = {
        ...mockValidShare,
        expires_at: "2026-01-01T00:00:00Z", // Past date
      };

      mockFindByToken.mockResolvedValue(expiredShare);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      render(await SharePage(props));

      expect(screen.getByText("Link Expired")).toBeInTheDocument();
      expect(
        screen.getByText(/This link has expired. Ask the sender for a new link./i)
      ).toBeInTheDocument();
    });
  });

  describe("Missing or Invalid Digest", () => {
    it("renders error when digest is missing", async () => {
      const shareWithoutDigest = {
        ...mockValidShare,
        digest: null,
      };

      mockFindByToken.mockResolvedValue(shareWithoutDigest);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      render(await SharePage(props));

      expect(screen.getByText("Content Not Available")).toBeInTheDocument();
      expect(
        screen.getByText(/The digest content could not be found./i)
      ).toBeInTheDocument();
    });

    it("renders error when digest content is invalid", async () => {
      const shareWithInvalidContent = {
        ...mockValidShare,
        digest: {
          ...mockValidShare.digest!,
          content: { invalid: "format" }, // Invalid schema
        },
      };

      mockFindByToken.mockResolvedValue(shareWithInvalidContent);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      render(await SharePage(props));

      expect(screen.getByText("Invalid Content Format")).toBeInTheDocument();
      expect(
        screen.getByText(/The digest content could not be parsed./i)
      ).toBeInTheDocument();
    });
  });

  describe("generateMetadata", () => {
    it("generates metadata with tracker title and first story", async () => {
      mockFindByToken.mockResolvedValue(mockValidShare);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      const metadata = await generateMetadata(props);

      expect(metadata.title).toBe("Tech News Digest");
      expect(metadata.description).toBe("Breaking News Story");
      expect(metadata.openGraph?.title).toBe("Tech News Digest");
      expect(metadata.openGraph?.description).toBe("Breaking News Story");
    });

    it("generates fallback metadata when share not found", async () => {
      mockFindByToken.mockResolvedValue(null);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      const metadata = await generateMetadata(props);

      expect(metadata.title).toBe("Shared Brief");
      expect(metadata.description).toBe("View shared news digest");
    });

    it("generates fallback metadata when digest content is invalid", async () => {
      const shareWithInvalidContent = {
        ...mockValidShare,
        digest: {
          ...mockValidShare.digest!,
          content: { stories: [] }, // Empty stories
        },
      };

      mockFindByToken.mockResolvedValue(shareWithInvalidContent);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      const metadata = await generateMetadata(props);

      expect(metadata.title).toBe("Shared Brief");
      expect(metadata.description).toBe("View shared news digest");
    });
  });

  describe("UI Elements", () => {
    it("renders minimal header with logo", async () => {
      mockFindByToken.mockResolvedValue(mockValidShare);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      render(await SharePage(props));

      expect(screen.getByText("NewsAgg")).toBeInTheDocument();
    });

    it("renders all CTA buttons linking to home", async () => {
      mockFindByToken.mockResolvedValue(mockValidShare);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      const { container } = render(await SharePage(props));

      const ctaLinks = container.querySelectorAll('a[href="/"]');
      expect(ctaLinks.length).toBeGreaterThan(0);
    });
  });

  describe("Edge Cases", () => {
    it("handles digest without trackerTitle", async () => {
      const shareWithoutTitle = {
        ...mockValidShare,
        digest: {
          ...mockValidShare.digest!,
          content: {
            ...mockDigestContent,
            trackerTitle: undefined,
          },
        },
      };

      mockFindByToken.mockResolvedValue(shareWithoutTitle);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      render(await SharePage(props));

      // Should fallback to "News Digest"
      expect(screen.getByText("News Digest")).toBeInTheDocument();
    });

    it("handles share with null expires_at", async () => {
      const shareWithoutExpiry = {
        ...mockValidShare,
        expires_at: null,
      };

      mockFindByToken.mockResolvedValue(shareWithoutExpiry);

      const props = { params: Promise.resolve({ token: VALID_TOKEN }) };
      render(await SharePage(props));

      // Should render normally (no expiry check)
      expect(screen.getByText("Tech News Digest")).toBeInTheDocument();
    });
  });
});
