/**
 * WatchForm Component Tests
 * Tests for the shared watch form component
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest } from "@jest/globals";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WatchForm, type WatchFormProps } from "../WatchForm";

describe("WatchForm", () => {
  const mockOnSubmit = jest.fn(() => Promise.resolve());

  const defaultProps: WatchFormProps = {
    mode: "create",
    onSubmit: mockOnSubmit as () => Promise<void>,
    submitLabel: "Create Brief",
    showTitleField: true,
    showBriefPreview: false,
    showCadencePicker: false,
  };

  const tierContext = {
    tier: "pro" as const,
    dailySlotsUsed: 2,
    dailySlotsMax: 5,
    weeklySlotsUsed: 10,
    weeklySlotsMax: 20,
    creditsRemaining: 1000,
  };

  beforeEach(() => {
    mockOnSubmit.mockClear();
  });

  it("renders with all required fields", () => {
    render(<WatchForm {...defaultProps} />);

    expect(screen.getByTestId("watch-form-loaded")).toBeInTheDocument();
    expect(screen.getByLabelText(/what to brief on/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/why it matters to you/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/industry/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/actions for/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/geographic focus/i)).toBeInTheDocument();
  });

  it("shows title field when showTitleField is true", () => {
    render(<WatchForm {...defaultProps} showTitleField={true} />);
    expect(screen.getByLabelText(/brief name/i)).toBeInTheDocument();
  });

  it("hides title field when showTitleField is false", () => {
    render(<WatchForm {...defaultProps} showTitleField={false} />);
    expect(screen.queryByLabelText(/brief name/i)).not.toBeInTheDocument();
  });

  it("shows cadence picker when showCadencePicker is true and tierContext provided", () => {
    render(
      <WatchForm
        {...defaultProps}
        showCadencePicker={true}
        tierContext={tierContext}
      />,
    );
    expect(screen.getByTestId("cadence-picker-loaded")).toBeInTheDocument();
  });

  it("hides cadence picker when showCadencePicker is false", () => {
    render(<WatchForm {...defaultProps} showCadencePicker={false} />);
    expect(
      screen.queryByTestId("cadence-picker-loaded"),
    ).not.toBeInTheDocument();
  });

  it("pre-fills fields with initialValues", () => {
    const initialValues = {
      title: "Test Watch",
      watchFor: "Track AI developments in healthcare",
      whyItMatters: "Important for our business strategy",
      industry: "Healthcare",
      actionsFor: "Executive Team",
      geographicFocus: "US",
      cadence: "weekly" as const,
    };

    render(<WatchForm {...defaultProps} initialValues={initialValues} />);

    expect(screen.getByDisplayValue("Test Watch")).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("Track AI developments in healthcare"),
    ).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("Important for our business strategy"),
    ).toBeInTheDocument();
  });

  it("pre-fills context fields from profileDefaults", () => {
    const profileDefaults = {
      industry: "Technology",
      role: "Executive",
      primaryMarket: "US",
    };

    render(<WatchForm {...defaultProps} profileDefaults={profileDefaults} />);

    const industrySelect = screen.getByLabelText(
      /industry/i,
    ) as HTMLSelectElement;
    const geoSelect = screen.getByLabelText(
      /geographic focus/i,
    ) as HTMLSelectElement;

    expect(industrySelect.value).toBe("Technology");
    expect(geoSelect.value).toBe("US");
  });

  it("displays character count for watchFor textarea", async () => {
    const user = userEvent.setup();
    render(<WatchForm {...defaultProps} />);

    const watchForTextarea = screen.getByTestId("watch-for-textarea");

    await user.type(watchForTextarea, "Test content");

    expect(screen.getByText("12/200")).toBeInTheDocument();
  });

  it("displays character count for whyItMatters textarea", async () => {
    const user = userEvent.setup();
    render(<WatchForm {...defaultProps} />);

    const whyItMattersTextarea = screen.getByTestId("why-it-matters-textarea");

    await user.type(whyItMattersTextarea, "Test content");

    expect(screen.getByText("12/200")).toBeInTheDocument();
  });

  it("disables submit button when form is invalid", () => {
    render(<WatchForm {...defaultProps} />);

    const submitButton = screen.getByTestId("submit-button");
    expect(submitButton).toBeDisabled();
  });

  it("enables submit button when both required fields are valid", async () => {
    const user = userEvent.setup();
    render(<WatchForm {...defaultProps} />);

    const watchForTextarea = screen.getByTestId("watch-for-textarea");
    const whyItMattersTextarea = screen.getByTestId("why-it-matters-textarea");

    await user.type(watchForTextarea, "Track when major banks announce AI");
    await user.type(whyItMattersTextarea, "Important for advisory revenue");

    const submitButton = screen.getByTestId("submit-button");
    expect(submitButton).toBeEnabled();
  });

  it("validates minimum character length (10 chars)", async () => {
    const user = userEvent.setup();
    render(<WatchForm {...defaultProps} />);

    const watchForTextarea = screen.getByTestId("watch-for-textarea");

    // Type less than 10 characters
    await user.type(watchForTextarea, "Short");

    const submitButton = screen.getByTestId("submit-button");
    expect(submitButton).toBeDisabled();
  });

  it("enforces maximum character length (200 chars)", () => {
    render(<WatchForm {...defaultProps} />);

    const watchForTextarea = screen.getByTestId(
      "watch-for-textarea",
    ) as HTMLTextAreaElement;
    const whyItMattersTextarea = screen.getByTestId(
      "why-it-matters-textarea",
    ) as HTMLTextAreaElement;

    // Check that maxLength attribute is set to 200
    expect(watchForTextarea).toHaveAttribute("maxlength", "200");
    expect(whyItMattersTextarea).toHaveAttribute("maxlength", "200");
  });

  it("calls onSubmit with correct data when form is submitted", async () => {
    const user = userEvent.setup();
    render(<WatchForm {...defaultProps} showTitleField={true} />);

    // Fill in required fields using fireEvent for speed
    const titleInput = screen.getByLabelText(/brief name/i);
    const watchForTextarea = screen.getByTestId("watch-for-textarea");
    const whyItMattersTextarea = screen.getByTestId("why-it-matters-textarea");

    fireEvent.change(titleInput, { target: { value: "Test Watch" } });
    fireEvent.change(watchForTextarea, {
      target: { value: "Track AI developments in healthcare" },
    });
    fireEvent.change(whyItMattersTextarea, {
      target: { value: "Important for our business strategy" },
    });

    // Submit form
    const submitButton = screen.getByTestId("submit-button");
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Test Watch",
          watchFor: "Track AI developments in healthcare",
          whyItMatters: "Important for our business strategy",
        }),
      );
    });
  });

  it("includes cadence in submit data when showCadencePicker is true", async () => {
    const user = userEvent.setup();
    render(
      <WatchForm
        {...defaultProps}
        showCadencePicker={true}
        tierContext={tierContext}
      />,
    );

    // Fill in required fields
    await user.type(
      screen.getByTestId("watch-for-textarea"),
      "Track AI developments",
    );
    await user.type(
      screen.getByTestId("why-it-matters-textarea"),
      "Important for business",
    );

    // Select weekly cadence
    const weeklyCadence = screen.getByTestId("cadence-weekly");
    await user.click(weeklyCadence);

    // Submit form
    const submitButton = screen.getByTestId("submit-button");
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          cadence: "weekly",
        }),
      );
    });
  });

  it("displays loading state during submission", async () => {
    const user = userEvent.setup();
    const slowSubmit = jest.fn(
      () => new Promise((resolve) => setTimeout(resolve, 100)),
    );

    render(
      <WatchForm
        {...defaultProps}
        onSubmit={slowSubmit as () => Promise<void>}
      />,
    );

    // Fill in required fields
    await user.type(
      screen.getByTestId("watch-for-textarea"),
      "Track AI developments",
    );
    await user.type(
      screen.getByTestId("why-it-matters-textarea"),
      "Important for business",
    );

    // Submit form
    const submitButton = screen.getByTestId("submit-button");
    await user.click(submitButton);

    // Should show loading state
    expect(screen.getByText("Saving...")).toBeInTheDocument();
    expect(submitButton).toBeDisabled();
  });

  it("shows helper text for profile-prefilled fields", () => {
    const profileDefaults = {
      industry: "Technology",
    };

    render(<WatchForm {...defaultProps} profileDefaults={profileDefaults} />);

    expect(
      screen.getByText("Pre-filled from your profile, can edit"),
    ).toBeInTheDocument();
  });

  it("displays actions-for options based on profile role", () => {
    const profileDefaults = {
      role: "Executive",
    };

    render(<WatchForm {...defaultProps} profileDefaults={profileDefaults} />);

    const actionsForSelect = screen.getByLabelText(/actions for/i);

    // Check that select is rendered
    expect(actionsForSelect).toBeInTheDocument();
  });

  it("groups geographic options correctly", () => {
    render(<WatchForm {...defaultProps} />);

    const geoSelect = screen.getByLabelText(/geographic focus/i);

    // Should have optgroups
    const optgroups = geoSelect.querySelectorAll("optgroup");
    expect(optgroups.length).toBeGreaterThan(0);
  });

  it("handles all three modes correctly", () => {
    // Test onboarding mode
    const { rerender } = render(
      <WatchForm {...defaultProps} mode="onboarding" />,
    );
    expect(screen.getByTestId("watch-form-loaded")).toBeInTheDocument();

    // Test create mode
    rerender(<WatchForm {...defaultProps} mode="create" />);
    expect(screen.getByTestId("watch-form-loaded")).toBeInTheDocument();

    // Test edit mode
    rerender(<WatchForm {...defaultProps} mode="edit" />);
    expect(screen.getByTestId("watch-form-loaded")).toBeInTheDocument();
  });

  it("displays correct submit label", () => {
    render(<WatchForm {...defaultProps} submitLabel="Save Changes" />);
    expect(screen.getByText("Save Changes")).toBeInTheDocument();
  });

  it("handles empty optional context fields", async () => {
    const user = userEvent.setup();
    render(<WatchForm {...defaultProps} />);

    // Fill in required fields
    await user.type(
      screen.getByTestId("watch-for-textarea"),
      "Track AI developments",
    );
    await user.type(
      screen.getByTestId("why-it-matters-textarea"),
      "Important for business",
    );

    // Submit without filling optional fields
    const submitButton = screen.getByTestId("submit-button");
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          industry: null,
          actionsFor: null,
          geographicFocus: null,
        }),
      );
    });
  });

  it("shows brief preview when both required fields are valid and showBriefPreview is true", async () => {
    const user = userEvent.setup();
    render(<WatchForm {...defaultProps} showBriefPreview={true} />);

    // Initially no preview
    expect(screen.queryByText("Brief Preview")).not.toBeInTheDocument();

    // Fill in required fields
    await user.type(
      screen.getByTestId("watch-for-textarea"),
      "Track AI developments in healthcare sector",
    );
    await user.type(
      screen.getByTestId("why-it-matters-textarea"),
      "Important for our business strategy and growth",
    );

    // Preview should appear
    expect(screen.getByText("Brief Preview")).toBeInTheDocument();
  });
});
