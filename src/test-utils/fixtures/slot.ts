export function makeSlot(overrides: Record<string, unknown> = {}) {
  return {
    id: "slot-1",
    user_id: "user-123",
    tracker_id: "tracker-1",
    slot_type: "daily" as const,
    is_active: true,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}
