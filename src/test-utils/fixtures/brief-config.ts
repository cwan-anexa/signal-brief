export function makeBriefConfig(overrides: Record<string, unknown> = {}) {
  return {
    id: "tracker-1",
    owner_user_id: "user-123",
    title: "Tech News",
    description: "Latest technology updates",
    settings: {
      watchFor: "Track tech developments",
      whyItMatters: "Tech is transforming our industry",
      industry: "Technology",
      actionsFor: "CTO",
      geographicFocus: "US",
    },
    template_type: "daily_digest",
    is_active: true,
    is_curated: false,
    generation_cadence: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}
