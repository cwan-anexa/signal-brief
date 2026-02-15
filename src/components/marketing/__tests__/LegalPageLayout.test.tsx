/**
 * LegalPageLayout Component Tests
 * Tests for the shared legal page layout component
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { LegalPageLayout } from "../LegalPageLayout";

// Mock Next.js Link component
jest.mock("next/link", () => {
  return jest.fn(({ children, href, ...props }: React.PropsWithChildren<{ href: string }>) => {
    return <a href={href} {...props}>{children}</a>;
  });
});

const mockSections = [
  {
    id: "information-we-collect",
    title: "Information We Collect",
    content: <p>We collect various types of information...</p>,
  },
  {
    id: "how-we-use-information",
    title: "How We Use Your Information",
    content: <p>We use your information for...</p>,
  },
  {
    id: "data-sharing",
    title: "Data Sharing and Disclosure",
    content: <p>We may share your data with...</p>,
  },
];

describe("LegalPageLayout", () => {
  const defaultProps = {
    structuralLabel: "PRIVACY POLICY",
    title: "Privacy Policy",
    lastUpdated: "February 15, 2026",
    sections: mockSections,
    contactEmail: "support@anexalabs.ai",
  };

  it("renders structural label in uppercase", () => {
    render(<LegalPageLayout {...defaultProps} />);

    const label = screen.getByText("PRIVACY POLICY");
    expect(label).toBeInTheDocument();
    expect(label).toHaveClass("uppercase");
  });

  it("renders title as h1", () => {
    render(<LegalPageLayout {...defaultProps} />);

    const title = screen.getByRole("heading", { level: 1, name: "Privacy Policy" });
    expect(title).toBeInTheDocument();
  });

  it("renders lastUpdated date", () => {
    render(<LegalPageLayout {...defaultProps} />);

    expect(screen.getByText(/Last updated: February 15, 2026/i)).toBeInTheDocument();
  });

  it("renders effectiveDate when provided", () => {
    render(
      <LegalPageLayout
        {...defaultProps}
        effectiveDate="January 1, 2026"
      />
    );

    expect(screen.getByText(/Effective: January 1, 2026/i)).toBeInTheDocument();
  });

  it("does NOT render effectiveDate when not provided", () => {
    render(<LegalPageLayout {...defaultProps} />);

    expect(screen.queryByText(/Effective:/i)).not.toBeInTheDocument();
  });

  it("renders disclaimer banner with contact email", () => {
    render(<LegalPageLayout {...defaultProps} />);

    const banner = screen.getByText(/This Privacy Policy contains placeholder content/i);
    expect(banner).toBeInTheDocument();
    expect(banner).toHaveTextContent("support@anexalabs.ai");

    // Check banner styling
    const bannerContainer = banner.closest("div");
    expect(bannerContainer).toHaveClass(
      "bg-yellow-50",
      "border",
      "border-yellow-200",
      "text-yellow-800",
      "rounded-lg"
    );
  });

  it('renders TOC with "ON THIS PAGE" heading', () => {
    render(<LegalPageLayout {...defaultProps} />);

    const tocHeading = screen.getByText("ON THIS PAGE");
    expect(tocHeading).toBeInTheDocument();
    expect(tocHeading.tagName).toBe("H2");
  });

  it("TOC links have correct href anchors", () => {
    render(<LegalPageLayout {...defaultProps} />);

    const link1 = screen.getByRole("link", { name: "Information We Collect" });
    expect(link1).toHaveAttribute("href", "#information-we-collect");

    const link2 = screen.getByRole("link", { name: "How We Use Your Information" });
    expect(link2).toHaveAttribute("href", "#how-we-use-information");

    const link3 = screen.getByRole("link", { name: "Data Sharing and Disclosure" });
    expect(link3).toHaveAttribute("href", "#data-sharing");
  });

  it("renders all section headings as h2 with correct IDs", () => {
    render(<LegalPageLayout {...defaultProps} />);

    const section1 = screen.getByRole("heading", { level: 2, name: "Information We Collect" });
    expect(section1).toHaveAttribute("id", "information-we-collect");

    const section2 = screen.getByRole("heading", { level: 2, name: "How We Use Your Information" });
    expect(section2).toHaveAttribute("id", "how-we-use-information");

    const section3 = screen.getByRole("heading", { level: 2, name: "Data Sharing and Disclosure" });
    expect(section3).toHaveAttribute("id", "data-sharing");
  });

  it("section h2 elements have scroll-mt-20 class", () => {
    render(<LegalPageLayout {...defaultProps} />);

    const section1 = screen.getByRole("heading", { level: 2, name: "Information We Collect" });
    expect(section1).toHaveClass("scroll-mt-20");

    const section2 = screen.getByRole("heading", { level: 2, name: "How We Use Your Information" });
    expect(section2).toHaveClass("scroll-mt-20");
  });

  it("renders contact footer with email", () => {
    render(<LegalPageLayout {...defaultProps} />);

    expect(screen.getByText(/Questions about this Privacy Policy?/i)).toBeInTheDocument();

    const emailLink = screen.getByRole("link", { name: "support@anexalabs.ai" });
    expect(emailLink).toHaveAttribute("href", "mailto:support@anexalabs.ai");
  });

  it("renders children when provided", () => {
    render(
      <LegalPageLayout {...defaultProps}>
        <div data-testid="custom-child">Custom child content</div>
      </LegalPageLayout>
    );

    expect(screen.getByTestId("custom-child")).toBeInTheDocument();
    expect(screen.getByText("Custom child content")).toBeInTheDocument();
  });

  describe("Styling", () => {
    it("has correct max-width container", () => {
      const { container } = render(<LegalPageLayout {...defaultProps} />);

      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper).toHaveClass("max-w-4xl", "mx-auto", "px-4", "py-12");
    });

    it("TOC has correct styling", () => {
      render(<LegalPageLayout {...defaultProps} />);

      const tocNav = screen.getByRole("navigation");
      const tocContainer = tocNav.closest("div");
      expect(tocContainer).toHaveClass("bg-muted/30", "rounded-lg", "p-6");
    });

    it("TOC links have hover styles", () => {
      render(<LegalPageLayout {...defaultProps} />);

      const link = screen.getByRole("link", { name: "Information We Collect" });
      expect(link).toHaveClass(
        "text-sm",
        "text-muted-foreground",
        "hover:text-foreground",
        "transition-colors"
      );
    });

    it("section titles have correct styling", () => {
      render(<LegalPageLayout {...defaultProps} />);

      const sectionHeading = screen.getByRole("heading", { level: 2, name: "Information We Collect" });
      expect(sectionHeading).toHaveClass(
        "text-2xl",
        "font-semibold",
        "text-foreground",
        "mb-4"
      );
    });
  });
});
