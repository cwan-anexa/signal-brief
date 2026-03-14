/**
 * @jest-environment jsdom
 */
import { render, screen } from "@testing-library/react";

import { AuthFormCard } from "../AuthFormCard";

const defaultProps = {
  title: "Welcome back",
  subtitle: "Sign in to your account",
  crossLinkText: "Don't have an account?",
  crossLinkLabel: "Sign up",
  crossLinkHref: "/sign-up",
};

describe("AuthFormCard", () => {
  it("should render title and subtitle", () => {
    render(
      <AuthFormCard {...defaultProps}>
        <div />
      </AuthFormCard>,
    );

    expect(screen.getByText("Welcome back")).toBeInTheDocument();
    expect(screen.getByText("Sign in to your account")).toBeInTheDocument();
  });

  it("should render children content", () => {
    render(
      <AuthFormCard {...defaultProps}>
        <button>Submit</button>
      </AuthFormCard>,
    );

    expect(screen.getByText("Submit")).toBeInTheDocument();
  });

  it("should render cross-link with correct text and href", () => {
    render(
      <AuthFormCard {...defaultProps}>
        <div />
      </AuthFormCard>,
    );

    expect(screen.getByText("Don't have an account?")).toBeInTheDocument();
    const link = screen.getByText("Sign up");
    expect(link).toBeInTheDocument();
    expect(link.closest("a")).toHaveAttribute("href", "/sign-up");
  });

  it("should render legal line when legalLine is true", () => {
    render(
      <AuthFormCard {...defaultProps} legalLine>
        <div />
      </AuthFormCard>,
    );

    expect(screen.getByText("Terms")).toBeInTheDocument();
    expect(screen.getByText("Privacy Policy")).toBeInTheDocument();
    expect(screen.getByText("Terms").closest("a")).toHaveAttribute(
      "href",
      "/terms",
    );
    expect(screen.getByText("Privacy Policy").closest("a")).toHaveAttribute(
      "href",
      "/privacy",
    );
  });

  it("should not render legal line when legalLine is false", () => {
    render(
      <AuthFormCard {...defaultProps} legalLine={false}>
        <div />
      </AuthFormCard>,
    );

    expect(screen.queryByText("Terms")).not.toBeInTheDocument();
    expect(screen.queryByText("Privacy Policy")).not.toBeInTheDocument();
  });

  it("should have data-testid 'auth-form-card'", () => {
    render(
      <AuthFormCard {...defaultProps}>
        <div />
      </AuthFormCard>,
    );

    expect(screen.getByTestId("auth-form-card")).toBeInTheDocument();
  });

  it("should render mobile logo", () => {
    render(
      <AuthFormCard {...defaultProps}>
        <div />
      </AuthFormCard>,
    );

    expect(screen.getByText("SignalBrief")).toBeInTheDocument();
    expect(screen.getByText("SignalBrief").closest("a")).toHaveAttribute(
      "href",
      "/",
    );
  });
});
