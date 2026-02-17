/** @jest-environment jsdom */
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { ProfileSection } from "../ProfileSection";
import { INDUSTRY_OPTIONS, ROLE_OPTIONS, COMPANY_SIZE_OPTIONS } from "@/contracts/user-profile";

// Mock fetch
global.fetch = jest.fn();

describe("ProfileSection", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default mock: empty profile
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({
        industry: null,
        role: null,
        companySize: null,
      }),
    });
  });

  it("renders loading state initially", () => {
    render(<ProfileSection />);

    expect(screen.getByTestId("settings-profile-section")).toBeInTheDocument();
    expect(screen.getByText("Loading profile settings...")).toBeInTheDocument();
  });

  it("loads and renders profile data", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({
        industry: "Technology",
        role: "Executive",
        companySize: "51-200",
      }),
    });

    render(<ProfileSection />);

    await waitFor(() => {
      expect(screen.queryByText("Loading profile settings...")).not.toBeInTheDocument();
    });

    // Check that dropdowns are rendered
    expect(screen.getByTestId("settings-profile-industry")).toBeInTheDocument();
    expect(screen.getByTestId("settings-profile-role")).toBeInTheDocument();
    expect(screen.getByTestId("settings-profile-company-size")).toBeInTheDocument();

    // Check that values are set
    const industrySelect = screen.getByTestId("settings-profile-industry") as HTMLSelectElement;
    expect(industrySelect.value).toBe("Technology");

    const roleSelect = screen.getByTestId("settings-profile-role") as HTMLSelectElement;
    expect(roleSelect.value).toBe("Executive");

    const companySizeSelect = screen.getByTestId("settings-profile-company-size") as HTMLSelectElement;
    expect(companySizeSelect.value).toBe("51-200");
  });

  it("renders all dropdown options", async () => {
    render(<ProfileSection />);

    await waitFor(() => {
      expect(screen.queryByText("Loading profile settings...")).not.toBeInTheDocument();
    });

    const industrySelect = screen.getByTestId("settings-profile-industry") as HTMLSelectElement;
    const roleSelect = screen.getByTestId("settings-profile-role") as HTMLSelectElement;
    const companySizeSelect = screen.getByTestId("settings-profile-company-size") as HTMLSelectElement;

    // Check industry options
    const industryOptions = Array.from(industrySelect.options).map(opt => opt.value).filter(v => v !== "");
    expect(industryOptions).toEqual(INDUSTRY_OPTIONS);

    // Check role options
    const roleOptions = Array.from(roleSelect.options).map(opt => opt.value).filter(v => v !== "");
    expect(roleOptions).toEqual(ROLE_OPTIONS);

    // Check company size options
    const companySizeOptions = Array.from(companySizeSelect.options).map(opt => opt.value).filter(v => v !== "");
    expect(companySizeOptions).toEqual(COMPANY_SIZE_OPTIONS);
  });

  it("auto-saves on dropdown change", async () => {
    render(<ProfileSection />);

    await waitFor(() => {
      expect(screen.queryByText("Loading profile settings...")).not.toBeInTheDocument();
    });

    // Mock PATCH response
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        industry: "Finance",
        role: null,
        companySize: null,
      }),
    });

    const industrySelect = screen.getByTestId("settings-profile-industry");
    fireEvent.change(industrySelect, { target: { value: "Finance" } });

    // Should show saving state
    await waitFor(() => {
      expect(screen.getByText("Saving...")).toBeInTheDocument();
    });

    // Should call PATCH endpoint
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/profile",
        expect.objectContaining({
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ industry: "Finance" }),
        })
      );
    });

    // Should clear saving state
    await waitFor(() => {
      expect(screen.queryByText("Saving...")).not.toBeInTheDocument();
    });
  });

  it("handles save errors gracefully", async () => {
    render(<ProfileSection />);

    await waitFor(() => {
      expect(screen.queryByText("Loading profile settings...")).not.toBeInTheDocument();
    });

    // Mock PATCH error
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    const roleSelect = screen.getByTestId("settings-profile-role");
    fireEvent.change(roleSelect, { target: { value: "Manager" } });

    // Should show error message
    await waitFor(() => {
      expect(screen.getByText("Failed to save changes")).toBeInTheDocument();
    });

    // Should revert optimistic update
    const roleSelectAfter = screen.getByTestId("settings-profile-role") as HTMLSelectElement;
    expect(roleSelectAfter.value).toBe(""); // Should revert to empty
  });

  it("handles load errors gracefully", async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    render(<ProfileSection />);

    await waitFor(() => {
      expect(screen.getByText("Failed to load profile settings")).toBeInTheDocument();
    });
  });

  it("disables dropdowns while saving", async () => {
    render(<ProfileSection />);

    await waitFor(() => {
      expect(screen.queryByText("Loading profile settings...")).not.toBeInTheDocument();
    });

    // Mock slow PATCH response
    (global.fetch as jest.Mock).mockImplementationOnce(
      () => new Promise((resolve) => setTimeout(() => resolve({
        ok: true,
        json: async () => ({ industry: "Healthcare", role: null, companySize: null }),
      }), 100))
    );

    const industrySelect = screen.getByTestId("settings-profile-industry") as HTMLSelectElement;
    fireEvent.change(industrySelect, { target: { value: "Healthcare" } });

    // Dropdowns should be disabled during save
    await waitFor(() => {
      expect(industrySelect.disabled).toBe(true);
      expect((screen.getByTestId("settings-profile-role") as HTMLSelectElement).disabled).toBe(true);
      expect((screen.getByTestId("settings-profile-company-size") as HTMLSelectElement).disabled).toBe(true);
    });
  });

  it("allows clearing a value (set to null)", async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        industry: "Technology",
        role: null,
        companySize: null,
      }),
    });

    render(<ProfileSection />);

    await waitFor(() => {
      expect(screen.queryByText("Loading profile settings...")).not.toBeInTheDocument();
    });

    // Mock PATCH response for clearing
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        industry: null,
        role: null,
        companySize: null,
      }),
    });

    const industrySelect = screen.getByTestId("settings-profile-industry");
    fireEvent.change(industrySelect, { target: { value: "" } });

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/profile",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ industry: null }),
        })
      );
    });
  });
});
