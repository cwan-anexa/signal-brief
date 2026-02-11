/**
 * Automation Slot Repository Tests
 *
 * Tests for automation slot assignment and management.
 */

import {
  assignSlot,
  removeSlot,
  getUserSlots,
  getTrackerSlot,
  countSlotsByType,
  toggleSlot,
  SlotError,
} from "../automation-slot-repository";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";

// Mock Supabase client
const createMockSupabase = () => {
  const mockSupabase = {
    from: jest.fn(),
  } as unknown as SupabaseClient<Database>;

  return mockSupabase;
};

describe("assignSlot", () => {
  it("should assign tracker to daily slot successfully", async () => {
    const mockSupabase = createMockSupabase();
    const mockSlot = {
      id: "slot-123",
      user_id: "user-123",
      tracker_id: "tracker-123",
      slot_type: "daily",
      is_active: true,
      created_at: "2026-02-10T00:00:00Z",
      updated_at: "2026-02-10T00:00:00Z",
    };

    // Mock getTrackerSlot (no existing slot)
    (mockSupabase.from as jest.Mock).mockReturnValueOnce({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          maybeSingle: jest.fn().mockResolvedValue({
            data: null,
            error: null,
          }),
        }),
      }),
    });

    // Mock insert
    (mockSupabase.from as jest.Mock).mockReturnValueOnce({
      insert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: mockSlot,
            error: null,
          }),
        }),
      }),
    });

    const result = await assignSlot(
      mockSupabase,
      "user-123",
      "tracker-123",
      "daily"
    );

    expect(result).toEqual(mockSlot);
    expect(result.slot_type).toBe("daily");
  });

  it("should assign tracker to weekly slot successfully", async () => {
    const mockSupabase = createMockSupabase();
    const mockSlot = {
      id: "slot-456",
      user_id: "user-123",
      tracker_id: "tracker-123",
      slot_type: "weekly",
      is_active: true,
      created_at: "2026-02-10T00:00:00Z",
      updated_at: "2026-02-10T00:00:00Z",
    };

    // Mock getTrackerSlot (no existing slot)
    (mockSupabase.from as jest.Mock).mockReturnValueOnce({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          maybeSingle: jest.fn().mockResolvedValue({
            data: null,
            error: null,
          }),
        }),
      }),
    });

    // Mock insert
    (mockSupabase.from as jest.Mock).mockReturnValueOnce({
      insert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: mockSlot,
            error: null,
          }),
        }),
      }),
    });

    const result = await assignSlot(
      mockSupabase,
      "user-123",
      "tracker-123",
      "weekly"
    );

    expect(result).toEqual(mockSlot);
    expect(result.slot_type).toBe("weekly");
  });

  it("should replace existing slot when assigning new slot type", async () => {
    const mockSupabase = createMockSupabase();
    const existingSlot = {
      id: "slot-old",
      user_id: "user-123",
      tracker_id: "tracker-123",
      slot_type: "weekly",
      is_active: true,
      created_at: "2026-02-09T00:00:00Z",
      updated_at: "2026-02-09T00:00:00Z",
    };

    const newSlot = {
      id: "slot-new",
      user_id: "user-123",
      tracker_id: "tracker-123",
      slot_type: "daily",
      is_active: true,
      created_at: "2026-02-10T00:00:00Z",
      updated_at: "2026-02-10T00:00:00Z",
    };

    // Mock getTrackerSlot (existing weekly slot)
    (mockSupabase.from as jest.Mock).mockReturnValueOnce({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          maybeSingle: jest.fn().mockResolvedValue({
            data: existingSlot,
            error: null,
          }),
        }),
      }),
    });

    // Mock delete (remove old slot)
    (mockSupabase.from as jest.Mock).mockReturnValueOnce({
      delete: jest.fn().mockReturnValue({
        eq: jest.fn().mockResolvedValue({
          error: null,
          count: 1,
        }),
      }),
    });

    // Mock insert (create new slot)
    (mockSupabase.from as jest.Mock).mockReturnValueOnce({
      insert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: newSlot,
            error: null,
          }),
        }),
      }),
    });

    const result = await assignSlot(
      mockSupabase,
      "user-123",
      "tracker-123",
      "daily"
    );

    expect(result.slot_type).toBe("daily");
  });

  it("should throw error for duplicate slot assignment", async () => {
    const mockSupabase = createMockSupabase();
    const existingSlot = {
      id: "slot-123",
      user_id: "user-123",
      tracker_id: "tracker-123",
      slot_type: "daily",
      is_active: true,
      created_at: "2026-02-10T00:00:00Z",
      updated_at: "2026-02-10T00:00:00Z",
    };

    // Mock getTrackerSlot (existing daily slot)
    (mockSupabase.from as jest.Mock).mockReturnValueOnce({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          maybeSingle: jest.fn().mockResolvedValue({
            data: existingSlot,
            error: null,
          }),
        }),
      }),
    });

    await expect(
      assignSlot(mockSupabase, "user-123", "tracker-123", "daily")
    ).rejects.toThrow(SlotError);
  });

  it("should throw error for invalid slot type", async () => {
    const mockSupabase = createMockSupabase();

    await expect(
      assignSlot(mockSupabase, "user-123", "tracker-123", "invalid" as any)
    ).rejects.toThrow("Invalid slot type");
  });
});

describe("removeSlot", () => {
  it("should delete slot successfully", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockReturnValue({
      delete: jest.fn().mockReturnValue({
        eq: jest.fn().mockResolvedValue({
          error: null,
          count: 1,
        }),
      }),
    });

    const result = await removeSlot(mockSupabase, "slot-123");

    expect(result).toBe(true);
  });

  it("should return false if slot not found", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockReturnValue({
      delete: jest.fn().mockReturnValue({
        eq: jest.fn().mockResolvedValue({
          error: null,
          count: 0,
        }),
      }),
    });

    const result = await removeSlot(mockSupabase, "nonexistent-slot");

    expect(result).toBe(false);
  });

  it("should throw error on deletion failure", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockReturnValue({
      delete: jest.fn().mockReturnValue({
        eq: jest.fn().mockResolvedValue({
          error: { message: "Database error", code: "42000" },
          count: null,
        }),
      }),
    });

    await expect(removeSlot(mockSupabase, "slot-123")).rejects.toThrow(
      SlotError
    );
  });
});

describe("getUserSlots", () => {
  it("should return all user slots", async () => {
    const mockSupabase = createMockSupabase();
    const mockSlots = [
      {
        id: "slot-1",
        user_id: "user-123",
        tracker_id: "tracker-1",
        slot_type: "daily",
        is_active: true,
        created_at: "2026-02-10T00:00:00Z",
        updated_at: "2026-02-10T00:00:00Z",
      },
      {
        id: "slot-2",
        user_id: "user-123",
        tracker_id: "tracker-2",
        slot_type: "weekly",
        is_active: true,
        created_at: "2026-02-09T00:00:00Z",
        updated_at: "2026-02-09T00:00:00Z",
      },
    ];

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: mockSlots,
            error: null,
          }),
        }),
      }),
    });

    const result = await getUserSlots(mockSupabase, "user-123");

    expect(result).toEqual(mockSlots);
    expect(result).toHaveLength(2);
  });

  it("should filter by slot type", async () => {
    const mockSupabase = createMockSupabase();
    const mockSlots = [
      {
        id: "slot-1",
        user_id: "user-123",
        tracker_id: "tracker-1",
        slot_type: "daily",
        is_active: true,
        created_at: "2026-02-10T00:00:00Z",
        updated_at: "2026-02-10T00:00:00Z",
      },
    ];

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          order: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({
              data: mockSlots,
              error: null,
            }),
          }),
        }),
      }),
    });

    const result = await getUserSlots(mockSupabase, "user-123", {
      slotType: "daily",
    });

    expect(result).toEqual(mockSlots);
    expect(result[0].slot_type).toBe("daily");
  });

  it("should filter by active status", async () => {
    const mockSupabase = createMockSupabase();
    const mockSlots = [
      {
        id: "slot-1",
        user_id: "user-123",
        tracker_id: "tracker-1",
        slot_type: "daily",
        is_active: true,
        created_at: "2026-02-10T00:00:00Z",
        updated_at: "2026-02-10T00:00:00Z",
      },
    ];

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          order: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({
              data: mockSlots,
              error: null,
            }),
          }),
        }),
      }),
    });

    const result = await getUserSlots(mockSupabase, "user-123", {
      isActive: true,
    });

    expect(result).toEqual(mockSlots);
    expect(result[0].is_active).toBe(true);
  });

  it("should return empty array if no slots found", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: [],
            error: null,
          }),
        }),
      }),
    });

    const result = await getUserSlots(mockSupabase, "user-123");

    expect(result).toEqual([]);
  });
});

describe("getTrackerSlot", () => {
  it("should return slot for tracker", async () => {
    const mockSupabase = createMockSupabase();
    const mockSlot = {
      id: "slot-123",
      user_id: "user-123",
      tracker_id: "tracker-123",
      slot_type: "daily",
      is_active: true,
      created_at: "2026-02-10T00:00:00Z",
      updated_at: "2026-02-10T00:00:00Z",
    };

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          maybeSingle: jest.fn().mockResolvedValue({
            data: mockSlot,
            error: null,
          }),
        }),
      }),
    });

    const result = await getTrackerSlot(mockSupabase, "tracker-123");

    expect(result).toEqual(mockSlot);
  });

  it("should return null if tracker has no slot", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          maybeSingle: jest.fn().mockResolvedValue({
            data: null,
            error: null,
          }),
        }),
      }),
    });

    const result = await getTrackerSlot(mockSupabase, "tracker-123");

    expect(result).toBeNull();
  });
});

describe("countSlotsByType", () => {
  it("should count daily slots", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            count: 3,
            error: null,
          }),
        }),
      }),
    });

    const result = await countSlotsByType(mockSupabase, "user-123", "daily");

    expect(result).toBe(3);
  });

  it("should count weekly slots", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            count: 5,
            error: null,
          }),
        }),
      }),
    });

    const result = await countSlotsByType(mockSupabase, "user-123", "weekly");

    expect(result).toBe(5);
  });

  it("should return 0 if no slots found", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            count: 0,
            error: null,
          }),
        }),
      }),
    });

    const result = await countSlotsByType(mockSupabase, "user-123", "daily");

    expect(result).toBe(0);
  });
});

describe("toggleSlot", () => {
  it("should activate slot", async () => {
    const mockSupabase = createMockSupabase();
    const mockSlot = {
      id: "slot-123",
      user_id: "user-123",
      tracker_id: "tracker-123",
      slot_type: "daily",
      is_active: true,
      created_at: "2026-02-10T00:00:00Z",
      updated_at: "2026-02-10T00:00:00Z",
    };

    (mockSupabase.from as jest.Mock).mockReturnValue({
      update: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockSlot,
              error: null,
            }),
          }),
        }),
      }),
    });

    const result = await toggleSlot(mockSupabase, "slot-123", true);

    expect(result).toEqual(mockSlot);
    expect(result.is_active).toBe(true);
  });

  it("should deactivate slot", async () => {
    const mockSupabase = createMockSupabase();
    const mockSlot = {
      id: "slot-123",
      user_id: "user-123",
      tracker_id: "tracker-123",
      slot_type: "daily",
      is_active: false,
      created_at: "2026-02-10T00:00:00Z",
      updated_at: "2026-02-10T00:00:00Z",
    };

    (mockSupabase.from as jest.Mock).mockReturnValue({
      update: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockSlot,
              error: null,
            }),
          }),
        }),
      }),
    });

    const result = await toggleSlot(mockSupabase, "slot-123", false);

    expect(result.is_active).toBe(false);
  });

  it("should throw error if slot not found", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockReturnValue({
      update: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: "PGRST116", message: "No rows found" },
            }),
          }),
        }),
      }),
    });

    await expect(toggleSlot(mockSupabase, "nonexistent", true)).rejects.toThrow(
      "Automation slot not found"
    );
  });
});
