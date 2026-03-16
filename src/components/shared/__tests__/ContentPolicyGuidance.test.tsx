/**
 * @jest-environment jsdom
 */
import { render, screen } from "@testing-library/react";
import { ContentPolicyGuidance } from "../ContentPolicyGuidance";
import type { ViolationCategory } from "@/contracts/content-validation";

describe("ContentPolicyGuidance", () => {
  // -------------------------------------------------------------------------
  // Guidance variant
  // -------------------------------------------------------------------------

  describe("guidance variant", () => {
    it("should render with default guidance text", () => {
      render(<ContentPolicyGuidance variant="guidance" />);
      expect(
        screen.getByText(
          /Use general descriptions. Avoid personal data, confidential figures, or system instructions./,
        ),
      ).toBeInTheDocument();
    });

    it("should render with custom guidanceText when provided", () => {
      render(
        <ContentPolicyGuidance
          variant="guidance"
          guidanceText="Custom guidance here."
        />,
      );
      expect(screen.getByText("Custom guidance here.")).toBeInTheDocument();
    });

    it("should have role='note'", () => {
      render(<ContentPolicyGuidance variant="guidance" />);
      expect(screen.getByRole("note")).toBeInTheDocument();
    });

    it("should have aria-label on the guidance container", () => {
      render(<ContentPolicyGuidance variant="guidance" />);
      expect(screen.getByRole("note")).toHaveAttribute(
        "aria-label",
        "Content policy guidance",
      );
    });

    it("should render icon with aria-hidden='true'", () => {
      const { container } = render(
        <ContentPolicyGuidance variant="guidance" />,
      );
      const svg = container.querySelector("svg");
      expect(svg).toHaveAttribute("aria-hidden", "true");
    });

    it("should apply the provided id prop", () => {
      render(<ContentPolicyGuidance variant="guidance" id="guidance-hint" />);
      expect(screen.getByRole("note")).toHaveAttribute("id", "guidance-hint");
    });
  });

  // -------------------------------------------------------------------------
  // Error variant
  // -------------------------------------------------------------------------

  describe("error variant", () => {
    it("should render with role='alert'", () => {
      render(
        <ContentPolicyGuidance variant="error" category="personal_info" />,
      );
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    it("should render violation message for personal_info category", () => {
      render(
        <ContentPolicyGuidance variant="error" category="personal_info" />,
      );
      expect(
        screen.getByText(
          /personal information.*email addresses.*phone numbers/i,
        ),
      ).toBeInTheDocument();
    });

    it("should render violation message for confidential_data category", () => {
      render(
        <ContentPolicyGuidance variant="error" category="confidential_data" />,
      );
      expect(
        screen.getByText(/confidential business data/i),
      ).toBeInTheDocument();
    });

    it("should render violation message for prompt_injection category", () => {
      render(
        <ContentPolicyGuidance variant="error" category="prompt_injection" />,
      );
      expect(
        screen.getByText(/doesn't match expected content/i),
      ).toBeInTheDocument();
    });

    it("should render violation message for harmful_content category", () => {
      render(
        <ContentPolicyGuidance variant="error" category="harmful_content" />,
      );
      expect(screen.getByText(/inappropriate content/i)).toBeInTheDocument();
    });

    it("should render each known category without throwing", () => {
      const categories: ViolationCategory[] = [
        "personal_info",
        "confidential_data",
        "prompt_injection",
        "harmful_content",
      ];
      categories.forEach((category) => {
        const { unmount } = render(
          <ContentPolicyGuidance variant="error" category={category} />,
        );
        expect(screen.getByRole("alert")).toBeInTheDocument();
        unmount();
      });
    });

    it("should render icon with aria-hidden='true' in error state", () => {
      const { container } = render(
        <ContentPolicyGuidance variant="error" category="personal_info" />,
      );
      const svg = container.querySelector("svg");
      expect(svg).toHaveAttribute("aria-hidden", "true");
    });

    it("should apply the provided id prop in error variant", () => {
      render(
        <ContentPolicyGuidance
          variant="error"
          category="personal_info"
          id="field-error"
        />,
      );
      expect(screen.getByRole("alert")).toHaveAttribute("id", "field-error");
    });
  });
});
