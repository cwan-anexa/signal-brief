export function makeProfile(overrides: Record<string, unknown> = {}) {
  return {
    id: "profile-1",
    user_id: "user-123",
    subscription_tier: "free" as const,
    email_delivery_enabled: false,
    last_daily_email_sent_date: null,
    onboarding_completed: true,
    stripe_customer_id: null,
    stripe_subscription_id: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}
