export function makeDevelopment(overrides: Record<string, unknown> = {}) {
  return {
    id: "dev-001",
    title: "AI Breakthrough in Language Models",
    bullets: ["Key development in AI", "New capabilities announced"],
    fullSummary: [
      "A major breakthrough has been achieved in language model technology.",
      "The new approach significantly improves reasoning capabilities.",
      "Researchers expect widespread adoption within the next year.",
    ],
    whyItMatters: [
      "This could reshape how businesses use AI tools.",
      "Early adopters may gain significant competitive advantages.",
      "The technology addresses previously unsolved problems.",
    ],
    sources: [
      {
        url: "https://example.com/article-1",
        title: "AI Breakthrough Article",
        publisher: "Tech Daily",
      },
    ],
    sourceCount: 1,
    ...overrides,
  };
}

export function makeDigest(overrides: Record<string, unknown> = {}) {
  return {
    id: "digest-001",
    tracker_id: "tracker-1",
    run_date: "2026-01-15",
    status: "completed",
    content: {
      developments: [makeDevelopment()],
      summary: "Today's key developments in technology",
      generatedAt: "2026-01-15T10:00:00Z",
    },
    sources: null,
    email_sent_at: null,
    token_usage: 100,
    created_at: "2026-01-15T10:00:00Z",
    updated_at: "2026-01-15T10:00:00Z",
    ...overrides,
  };
}
