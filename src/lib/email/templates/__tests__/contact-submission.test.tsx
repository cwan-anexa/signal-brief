/**
 * ContactSubmissionEmail Template Tests
 */

import { describe, it, expect } from "@jest/globals";
import { renderToStaticMarkup } from "react-dom/server";
import { ContactSubmissionEmail, getContactEmailSubject } from "../contact-submission";

describe("ContactSubmissionEmail", () => {
  const defaultProps = {
    name: "John Doe",
    email: "john@example.com",
    company: "Acme Corp",
    inquiryType: "general_question",
    message: "I have a question about your platform.",
    submittedAt: "2026-01-15T10:30:00Z",
  };

  it("should render sender details", () => {
    const html = renderToStaticMarkup(ContactSubmissionEmail(defaultProps));

    expect(html).toContain("John Doe");
    expect(html).toContain("john@example.com");
    expect(html).toContain("Acme Corp");
  });

  it("should render inquiry type label", () => {
    const html = renderToStaticMarkup(ContactSubmissionEmail(defaultProps));

    expect(html).toContain("General Question");
  });

  it("should render message body", () => {
    const html = renderToStaticMarkup(ContactSubmissionEmail(defaultProps));

    expect(html).toContain("I have a question about your platform.");
  });

  it("should handle missing company", () => {
    const html = renderToStaticMarkup(
      ContactSubmissionEmail({ ...defaultProps, company: undefined })
    );

    expect(html).toContain("Not provided");
  });

  it("should render business plan inquiry type", () => {
    const html = renderToStaticMarkup(
      ContactSubmissionEmail({ ...defaultProps, inquiryType: "business_plan" })
    );

    expect(html).toContain("Business Plan Inquiry");
  });
});

describe("getContactEmailSubject", () => {
  it("should return correct subject for general_question", () => {
    expect(getContactEmailSubject("general_question")).toBe(
      "[SignalBrief Contact] General Question"
    );
  });

  it("should return correct subject for business_plan", () => {
    expect(getContactEmailSubject("business_plan")).toBe(
      "[SignalBrief Contact] Business Plan Inquiry"
    );
  });

  it("should return correct subject for feature_request", () => {
    expect(getContactEmailSubject("feature_request")).toBe(
      "[SignalBrief Contact] Feature Request"
    );
  });

  it("should return fallback for unknown inquiry type", () => {
    expect(getContactEmailSubject("unknown_type")).toBe(
      "[SignalBrief Contact] Contact Form Submission"
    );
  });
});
