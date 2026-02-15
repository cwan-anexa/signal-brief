/**
 * ContactForm Component Tests
 * Tests for the contact form client component
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import React from "react";
import { ContactForm } from "../ContactForm";

// Mock next/navigation
const mockGet = jest.fn();
jest.mock("next/navigation", () => ({
  useSearchParams: jest.fn(() => ({
    get: mockGet,
  })),
}));

function renderContactForm(props: { userEmail?: string } = {}) {
  return render(
    <React.Suspense fallback={<div>Loading...</div>}>
      <ContactForm {...props} />
    </React.Suspense>
  );
}

describe("ContactForm", () => {
  beforeEach(() => {
    mockGet.mockReturnValue(null);
    global.fetch = jest.fn() as jest.MockedFunction<typeof fetch>;
  });

  it("renders form with all fields", () => {
    renderContactForm();

    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/company/i)).toBeInTheDocument();
    // RadioGroup label isn't associated via htmlFor; check text presence
    expect(screen.getByText(/inquiry type/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/message/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /send message/i })
    ).toBeInTheDocument();
  });

  it("pre-fills email when userEmail prop provided", () => {
    renderContactForm({ userEmail: "test@example.com" });

    const emailInput = screen.getByLabelText(/email/i) as HTMLInputElement;
    expect(emailInput.value).toBe("test@example.com");
  });

  it("pre-selects business_plan when URL has ?type=business", () => {
    mockGet.mockReturnValue("business");

    renderContactForm();

    // Radix RadioGroupItem uses data-state="checked" instead of native checked
    const businessPlanRadio = screen.getByLabelText(/business plan inquiry/i);
    expect(businessPlanRadio).toHaveAttribute("data-state", "checked");
  });

  it("shows loading state on submit", async () => {
    (global.fetch as jest.MockedFunction<typeof fetch>).mockImplementation(
      () =>
        new Promise(() => {
          // Never resolves to keep loading state
        }) as Promise<Response>
    );

    renderContactForm();

    // Fill in required fields
    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: "John Doe" },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "john@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: { value: "This is a test message with enough characters." },
    });

    // Submit form
    const submitButton = screen.getByRole("button", {
      name: /send message/i,
    });
    fireEvent.click(submitButton);

    // Wait for loading state
    await waitFor(() => {
      expect(screen.getByTestId("contact-form-loading")).toBeInTheDocument();
    });
  });

  it("shows success state after successful submission", async () => {
    (global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    } as Response);

    renderContactForm();

    // Fill in required fields
    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: "John Doe" },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "john@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: { value: "This is a test message with enough characters." },
    });

    // Submit form
    const submitButton = screen.getByRole("button", {
      name: /send message/i,
    });
    fireEvent.click(submitButton);

    // Wait for success state
    await waitFor(() => {
      expect(screen.getByTestId("contact-form-success")).toBeInTheDocument();
    });

    expect(screen.getByText(/message sent/i)).toBeInTheDocument();
    expect(
      screen.getByText(/check your inbox at john@example.com/i)
    ).toBeInTheDocument();
  });

  it("shows error state on API failure", async () => {
    (global.fetch as jest.MockedFunction<typeof fetch>).mockResolvedValue({
      ok: false,
      json: async () => ({
        success: false,
        message: "Server error occurred",
      }),
    } as Response);

    renderContactForm();

    // Fill in required fields
    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: "John Doe" },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: "john@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: { value: "This is a test message with enough characters." },
    });

    // Submit form
    const submitButton = screen.getByRole("button", {
      name: /send message/i,
    });
    fireEvent.click(submitButton);

    // Wait for error state
    await waitFor(() => {
      expect(screen.getByText(/server error occurred/i)).toBeInTheDocument();
    });

    // Check for email fallback
    expect(
      screen.getByText(/or email us directly at support@anexalabs.ai/i)
    ).toBeInTheDocument();
  });

  it("required fields have required attribute", () => {
    renderContactForm();

    const nameInput = screen.getByLabelText(/name/i) as HTMLInputElement;
    const emailInput = screen.getByLabelText(/email/i) as HTMLInputElement;
    const messageInput = screen.getByLabelText(/message/i) as HTMLTextAreaElement;

    expect(nameInput.required).toBe(true);
    expect(emailInput.required).toBe(true);
    expect(messageInput.required).toBe(true);
  });

  it("submit button text is 'Send message'", () => {
    renderContactForm();

    const submitButton = screen.getByRole("button", {
      name: /send message/i,
    });
    expect(submitButton).toHaveTextContent("Send message");
  });

  it("displays email fallback link in normal form state", () => {
    renderContactForm();

    const emailLink = screen.getByText(/support@anexalabs.ai/i);
    expect(emailLink.closest("a")).toHaveAttribute(
      "href",
      "mailto:support@anexalabs.ai"
    );
  });

  it("all radio options are rendered", () => {
    renderContactForm();

    expect(screen.getByLabelText(/business plan inquiry/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/general question/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/feature request/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/other/i)).toBeInTheDocument();
  });

  it("defaults to general_question when no URL parameter", () => {
    renderContactForm();

    const generalQuestionRadio = screen.getByLabelText(/general question/i);
    expect(generalQuestionRadio).toHaveAttribute("data-state", "checked");
  });

  it("form inputs have correct name attributes", () => {
    renderContactForm();

    expect(screen.getByLabelText(/^name/i)).toHaveAttribute("name", "name");
    expect(screen.getByLabelText(/email/i)).toHaveAttribute("name", "email");
    expect(screen.getByLabelText(/company/i)).toHaveAttribute(
      "name",
      "company"
    );
    expect(screen.getByLabelText(/message/i)).toHaveAttribute(
      "name",
      "message"
    );
  });

  it("allows user to change inquiry type", () => {
    renderContactForm();

    const featureRequestRadio = screen.getByLabelText(/feature request/i);
    fireEvent.click(featureRequestRadio);

    expect(featureRequestRadio).toHaveAttribute("data-state", "checked");
  });

  it("shows card title and description", () => {
    renderContactForm();

    expect(screen.getByText("Get in Touch")).toBeInTheDocument();
    expect(
      screen.getByText("We'd love to hear from you")
    ).toBeInTheDocument();
  });
});
