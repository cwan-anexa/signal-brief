/**
 * @jest-environment jsdom
 */
import { render, screen } from "@testing-library/react";

import { AuthLayout } from "../AuthLayout";

jest.mock("../AuthBrandPanel", () => ({
  AuthBrandPanel: () => <div data-testid="auth-brand-panel" />,
}));

describe("AuthLayout", () => {
  it("should render children content", () => {
    render(
      <AuthLayout>
        <p>Test child content</p>
      </AuthLayout>,
    );

    expect(screen.getByText("Test child content")).toBeInTheDocument();
  });

  it("should render AuthBrandPanel", () => {
    render(
      <AuthLayout>
        <p>Content</p>
      </AuthLayout>,
    );

    expect(screen.getByTestId("auth-brand-panel")).toBeInTheDocument();
  });

  it("should contain both brand panel and form panel sections", () => {
    render(
      <AuthLayout>
        <p>Form content</p>
      </AuthLayout>,
    );

    expect(screen.getByTestId("auth-brand-panel")).toBeInTheDocument();
    expect(screen.getByText("Form content")).toBeInTheDocument();
  });
});
