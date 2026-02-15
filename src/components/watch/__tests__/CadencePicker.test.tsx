/**
 * CadencePicker Component Tests
 * Tests for tier-aware cadence selection (daily/weekly/manual)
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CadencePicker, type CadencePickerProps } from "../CadencePicker";
import type { CadenceType } from "@/contracts/watch";
import type { SubscriptionTier } from "@/lib/tier/limits";

describe("CadencePicker", () => {
  const mockOnChange = jest.fn();

  beforeEach(() => {
    mockOnChange.mockClear();
  });

  describe("Free user scenario", () => {
    const freeUserProps: CadencePickerProps = {
      value: "manual" as CadenceType,
      onChange: mockOnChange,
      tierContext: {
        tier: "free" as SubscriptionTier,
        dailySlotsUsed: 0,
        dailySlotsMax: 0,
        weeklySlotsUsed: 0,
        weeklySlotsMax: 0,
      },
    };

    it("disables daily option for free user", () => {
      render(<CadencePicker {...freeUserProps} />);

      const dailyButton = screen.getByTestId("cadence-daily");
      expect(dailyButton).toBeDisabled();
      expect(dailyButton).toHaveClass("cursor-not-allowed", "opacity-50");
    });

    it("disables weekly option for free user", () => {
      render(<CadencePicker {...freeUserProps} />);

      const weeklyButton = screen.getByTestId("cadence-weekly");
      expect(weeklyButton).toBeDisabled();
      expect(weeklyButton).toHaveClass("cursor-not-allowed", "opacity-50");
    });

    it("allows manual option for free user", () => {
      render(<CadencePicker {...freeUserProps} />);

      const manualButton = screen.getByTestId("cadence-manual");
      expect(manualButton).not.toBeDisabled();
      expect(manualButton).toHaveClass("cursor-pointer");
    });

    it("shows upgrade banner for free user", () => {
      render(<CadencePicker {...freeUserProps} />);

      const banner = screen.getByTestId("cadence-upgrade-banner");
      expect(banner).toBeInTheDocument();
      expect(banner).toHaveTextContent("Upgrade to Starter for 1 daily + 4 weekly automatic briefings");
      expect(screen.getByText("See Plans →")).toHaveAttribute("href", "/pricing");
    });

    it("displays lock icon on daily for free user", () => {
      render(<CadencePicker {...freeUserProps} />);

      const dailyButton = screen.getByTestId("cadence-daily");
      expect(dailyButton.textContent).toContain("Daily");
      expect(dailyButton.textContent).toContain("Requires a paid plan");
    });

    it("displays lock icon on weekly for free user", () => {
      render(<CadencePicker {...freeUserProps} />);

      const weeklyButton = screen.getByTestId("cadence-weekly");
      expect(weeklyButton.textContent).toContain("Weekly");
      expect(weeklyButton.textContent).toContain("Requires a paid plan");
    });
  });

  describe("Paid user with slots available scenario", () => {
    const paidUserProps: CadencePickerProps = {
      value: "manual" as CadenceType,
      onChange: mockOnChange,
      tierContext: {
        tier: "pro" as SubscriptionTier,
        dailySlotsUsed: 2,
        dailySlotsMax: 5,
        weeklySlotsUsed: 10,
        weeklySlotsMax: 20,
      },
    };

    it("enables all 3 options (daily, weekly, manual)", () => {
      render(<CadencePicker {...paidUserProps} />);

      const dailyButton = screen.getByTestId("cadence-daily");
      const weeklyButton = screen.getByTestId("cadence-weekly");
      const manualButton = screen.getByTestId("cadence-manual");

      expect(dailyButton).not.toBeDisabled();
      expect(weeklyButton).not.toBeDisabled();
      expect(manualButton).not.toBeDisabled();
    });

    it("does not show upgrade banner", () => {
      render(<CadencePicker {...paidUserProps} />);

      expect(screen.queryByTestId("cadence-upgrade-banner")).not.toBeInTheDocument();
    });

    it("shows slot usage for daily option", () => {
      render(<CadencePicker {...paidUserProps} />);

      const dailyButton = screen.getByTestId("cadence-daily");
      expect(dailyButton).toHaveTextContent("2 of 5 used");
    });

    it("shows slot usage for weekly option", () => {
      render(<CadencePicker {...paidUserProps} />);

      const weeklyButton = screen.getByTestId("cadence-weekly");
      expect(weeklyButton).toHaveTextContent("10 of 20 used");
    });
  });

  describe("Daily full, weekly available scenario", () => {
    const dailyFullProps: CadencePickerProps = {
      value: "weekly" as CadenceType,
      onChange: mockOnChange,
      tierContext: {
        tier: "starter" as SubscriptionTier,
        dailySlotsUsed: 1,
        dailySlotsMax: 1,
        weeklySlotsUsed: 2,
        weeklySlotsMax: 4,
      },
    };

    it("disables daily option when daily slots full", () => {
      render(<CadencePicker {...dailyFullProps} />);

      const dailyButton = screen.getByTestId("cadence-daily");
      expect(dailyButton).toBeDisabled();
      expect(dailyButton).toHaveClass("cursor-not-allowed", "opacity-50");
    });

    it("enables weekly option when slots available", () => {
      render(<CadencePicker {...dailyFullProps} />);

      const weeklyButton = screen.getByTestId("cadence-weekly");
      expect(weeklyButton).not.toBeDisabled();
    });

    it("shows daily full banner with manage watches link", () => {
      render(<CadencePicker {...dailyFullProps} />);

      const banner = screen.getByTestId("cadence-upgrade-banner");
      expect(banner).toHaveTextContent("All daily slots in use. Choose weekly or free up a slot.");
      expect(screen.getByText("Manage Watches")).toHaveAttribute("href", "/trackers");
    });

    it("highlights daily slot usage in red when full", () => {
      render(<CadencePicker {...dailyFullProps} />);

      const dailyButton = screen.getByTestId("cadence-daily");
      const slotUsage = dailyButton.querySelector(".text-destructive");
      expect(slotUsage).toBeInTheDocument();
      expect(slotUsage).toHaveTextContent("1 of 1 used");
    });
  });

  describe("All slots full scenario (non-business)", () => {
    const allFullProps: CadencePickerProps = {
      value: "manual" as CadenceType,
      onChange: mockOnChange,
      tierContext: {
        tier: "pro" as SubscriptionTier,
        dailySlotsUsed: 5,
        dailySlotsMax: 5,
        weeklySlotsUsed: 20,
        weeklySlotsMax: 20,
      },
    };

    it("disables both daily and weekly options", () => {
      render(<CadencePicker {...allFullProps} />);

      const dailyButton = screen.getByTestId("cadence-daily");
      const weeklyButton = screen.getByTestId("cadence-weekly");

      expect(dailyButton).toBeDisabled();
      expect(weeklyButton).toBeDisabled();
    });

    it("shows all slots full banner", () => {
      render(<CadencePicker {...allFullProps} />);

      const banner = screen.getByTestId("cadence-upgrade-banner");
      expect(banner).toHaveTextContent("All slots in use.");
    });

    it("includes upgrade link for non-business tier", () => {
      render(<CadencePicker {...allFullProps} />);

      expect(screen.getByText("See Plans →")).toHaveAttribute("href", "/pricing");
    });

    it("includes manage watches link", () => {
      render(<CadencePicker {...allFullProps} />);

      expect(screen.getByText("Manage Watches")).toHaveAttribute("href", "/trackers");
    });
  });

  describe("Business tier at max slots scenario", () => {
    const businessMaxProps: CadencePickerProps = {
      value: "manual" as CadenceType,
      onChange: mockOnChange,
      tierContext: {
        tier: "business" as SubscriptionTier,
        dailySlotsUsed: 20,
        dailySlotsMax: 20,
        weeklySlotsUsed: 100,
        weeklySlotsMax: 100,
      },
    };

    it("disables both daily and weekly options", () => {
      render(<CadencePicker {...businessMaxProps} />);

      const dailyButton = screen.getByTestId("cadence-daily");
      const weeklyButton = screen.getByTestId("cadence-weekly");

      expect(dailyButton).toBeDisabled();
      expect(weeklyButton).toBeDisabled();
    });

    it("shows all slots full banner", () => {
      render(<CadencePicker {...businessMaxProps} />);

      const banner = screen.getByTestId("cadence-upgrade-banner");
      expect(banner).toHaveTextContent("All slots in use.");
    });

    it("does NOT include upgrade link for business tier", () => {
      render(<CadencePicker {...businessMaxProps} />);

      expect(screen.queryByText("See Plans →")).not.toBeInTheDocument();
    });

    it("still includes manage watches link", () => {
      render(<CadencePicker {...businessMaxProps} />);

      expect(screen.getByText("Manage Watches")).toHaveAttribute("href", "/trackers");
    });
  });

  describe("Click handler behavior", () => {
    it("calls onChange when clicking available daily option", async () => {
      const user = userEvent.setup();
      const props: CadencePickerProps = {
        value: "manual" as CadenceType,
        onChange: mockOnChange,
        tierContext: {
          tier: "pro" as SubscriptionTier,
          dailySlotsUsed: 0,
          dailySlotsMax: 5,
          weeklySlotsUsed: 0,
          weeklySlotsMax: 20,
        },
      };

      render(<CadencePicker {...props} />);

      const dailyButton = screen.getByTestId("cadence-daily");
      await user.click(dailyButton);

      expect(mockOnChange).toHaveBeenCalledTimes(1);
      expect(mockOnChange).toHaveBeenCalledWith("daily");
    });

    it("calls onChange when clicking available weekly option", async () => {
      const user = userEvent.setup();
      const props: CadencePickerProps = {
        value: "manual" as CadenceType,
        onChange: mockOnChange,
        tierContext: {
          tier: "pro" as SubscriptionTier,
          dailySlotsUsed: 0,
          dailySlotsMax: 5,
          weeklySlotsUsed: 0,
          weeklySlotsMax: 20,
        },
      };

      render(<CadencePicker {...props} />);

      const weeklyButton = screen.getByTestId("cadence-weekly");
      await user.click(weeklyButton);

      expect(mockOnChange).toHaveBeenCalledTimes(1);
      expect(mockOnChange).toHaveBeenCalledWith("weekly");
    });

    it("calls onChange when clicking manual option", async () => {
      const user = userEvent.setup();
      const props: CadencePickerProps = {
        value: "daily" as CadenceType,
        onChange: mockOnChange,
        tierContext: {
          tier: "pro" as SubscriptionTier,
          dailySlotsUsed: 0,
          dailySlotsMax: 5,
          weeklySlotsUsed: 0,
          weeklySlotsMax: 20,
        },
      };

      render(<CadencePicker {...props} />);

      const manualButton = screen.getByTestId("cadence-manual");
      await user.click(manualButton);

      expect(mockOnChange).toHaveBeenCalledTimes(1);
      expect(mockOnChange).toHaveBeenCalledWith("manual");
    });

    it("does NOT call onChange when clicking disabled daily option", async () => {
      const user = userEvent.setup();
      const props: CadencePickerProps = {
        value: "manual" as CadenceType,
        onChange: mockOnChange,
        tierContext: {
          tier: "free" as SubscriptionTier,
          dailySlotsUsed: 0,
          dailySlotsMax: 0,
          weeklySlotsUsed: 0,
          weeklySlotsMax: 0,
        },
      };

      render(<CadencePicker {...props} />);

      const dailyButton = screen.getByTestId("cadence-daily");
      await user.click(dailyButton);

      expect(mockOnChange).not.toHaveBeenCalled();
    });

    it("does NOT call onChange when clicking disabled weekly option", async () => {
      const user = userEvent.setup();
      const props: CadencePickerProps = {
        value: "manual" as CadenceType,
        onChange: mockOnChange,
        tierContext: {
          tier: "free" as SubscriptionTier,
          dailySlotsUsed: 0,
          dailySlotsMax: 0,
          weeklySlotsUsed: 0,
          weeklySlotsMax: 0,
        },
      };

      render(<CadencePicker {...props} />);

      const weeklyButton = screen.getByTestId("cadence-weekly");
      await user.click(weeklyButton);

      expect(mockOnChange).not.toHaveBeenCalled();
    });

    it("does NOT call onChange when clicking daily option with full slots", async () => {
      const user = userEvent.setup();
      const props: CadencePickerProps = {
        value: "manual" as CadenceType,
        onChange: mockOnChange,
        tierContext: {
          tier: "starter" as SubscriptionTier,
          dailySlotsUsed: 1,
          dailySlotsMax: 1,
          weeklySlotsUsed: 0,
          weeklySlotsMax: 4,
        },
      };

      render(<CadencePicker {...props} />);

      const dailyButton = screen.getByTestId("cadence-daily");
      await user.click(dailyButton);

      expect(mockOnChange).not.toHaveBeenCalled();
    });
  });

  describe("Component rendering", () => {
    it("renders with loaded state testid", () => {
      const props: CadencePickerProps = {
        value: "manual" as CadenceType,
        onChange: mockOnChange,
        tierContext: {
          tier: "pro" as SubscriptionTier,
          dailySlotsUsed: 0,
          dailySlotsMax: 5,
          weeklySlotsUsed: 0,
          weeklySlotsMax: 20,
        },
      };

      render(<CadencePicker {...props} />);

      expect(screen.getByTestId("cadence-picker-loaded")).toBeInTheDocument();
    });

    it("displays BRIEF SCHEDULE section label", () => {
      const props: CadencePickerProps = {
        value: "manual" as CadenceType,
        onChange: mockOnChange,
        tierContext: {
          tier: "pro" as SubscriptionTier,
          dailySlotsUsed: 0,
          dailySlotsMax: 5,
          weeklySlotsUsed: 0,
          weeklySlotsMax: 20,
        },
      };

      render(<CadencePicker {...props} />);

      expect(screen.getByText("BRIEF SCHEDULE")).toBeInTheDocument();
    });

    it("shows visual indicator for selected value", () => {
      const props: CadencePickerProps = {
        value: "daily" as CadenceType,
        onChange: mockOnChange,
        tierContext: {
          tier: "pro" as SubscriptionTier,
          dailySlotsUsed: 0,
          dailySlotsMax: 5,
          weeklySlotsUsed: 0,
          weeklySlotsMax: 20,
        },
      };

      render(<CadencePicker {...props} />);

      const dailyButton = screen.getByTestId("cadence-daily");
      expect(dailyButton).toHaveClass("border-primary", "bg-primary/5");
    });

    it("shows manual description text", () => {
      const props: CadencePickerProps = {
        value: "manual" as CadenceType,
        onChange: mockOnChange,
        tierContext: {
          tier: "pro" as SubscriptionTier,
          dailySlotsUsed: 0,
          dailySlotsMax: 5,
          weeklySlotsUsed: 0,
          weeklySlotsMax: 20,
        },
      };

      render(<CadencePicker {...props} />);

      expect(screen.getByText("No automation, generate on demand")).toBeInTheDocument();
    });
  });
});
