/**
 * Intelligence Assist API Route Tests
 *
 * Tests for POST /api/development/[id]/analyze endpoint.
 */

// Mock environment before any imports
process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";
process.env.OPENAI_API_KEY = "sk-test-key";

import { POST } from "../route";
import { createServerClient } from "@/lib/supabase/server";
import * as digestRepo from "@/lib/db/repositories/digest-repository";
import * as creditRepo from "@/lib/db/repositories/credit-repository";
import { openai } from "@/lib/ai/client";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/digest-repository");
jest.mock("@/lib/db/repositories/credit-repository");
jest.mock("@/lib/ai/client");

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;
const mockFindDigestById = digestRepo.findById as jest.MockedFunction<
  typeof digestRepo.findById
>;
const mockReserveCredits = creditRepo.reserveCredits as jest.MockedFunction<
  typeof creditRepo.reserveCredits
>;
const mockConfirmReservation = creditRepo.confirmReservation as jest.MockedFunction<
  typeof creditRepo.confirmReservation
>;
const mockReleaseReservation = creditRepo.releaseReservation as jest.MockedFunction<
  typeof creditRepo.releaseReservation
>;

describe("POST /api/development/[id]/analyze", () => {
  const mockDevelopmentId = "dev_123";
  const mockDigestId = "digest_456";
  const mockUserId = "user_789";
  const mockTrackerId = "tracker_abc";

  const mockDigest = {
    id: mockDigestId,
    tracker_id: mockTrackerId,
    content: {
      developments: [
        {
          id: mockDevelopmentId,
          title: "FDA Approves First AI Diagnostic Tool",
          fullSummary: [
            "FDA granted 510(k) clearance to CardioAI.",
            "Deployment planned for 200 US hospitals by Q3 2025.",
          ],
          whyItMatters: [
            "Sets regulatory precedent for AI diagnostics.",
            "MedTech gains first-mover advantage in $2.3B market.",
          ],
          significance: "First AI diagnostic cleared for clinical use.",
          actionHint: "Evaluate integration timelines.",
          importance: "high" as const,
          sources: [
            {
              url: "https://techcrunch.com/article",
              title: "FDA Clears AI Tool",
              publisher: "TechCrunch",
            },
          ],
        },
      ],
    },
    sources: null,
    status: "completed",
    run_date: "2026-02-13",
    created_at: "2026-02-13T00:00:00Z",
    updated_at: "2026-02-13T00:00:00Z",
    email_sent_at: null,
  };

  const mockTracker = {
    id: mockTrackerId,
    description: "Track AI developments in healthcare",
  };

  const mockProfile = {
    user_id: mockUserId,
    industry: "Healthcare",
    role: "Product",
    company_size: "51-500",
  };

  const validRequestBody = {
    developmentId: mockDevelopmentId,
    digestId: mockDigestId,
    promptKey: "impact",
    query: "What's the competitive impact?",
    tier: "instant",
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return 401 for unauthenticated request", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: null },
          error: { message: "Not authenticated" },
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const request = new Request("http://localhost/api/development/dev_123/analyze", {
      method: "POST",
      body: JSON.stringify(validRequestBody),
    });

    const response = await POST(request, {
      params: Promise.resolve({ id: mockDevelopmentId }),
    });
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.error).toContain("Unauthorized");
  });

  it("should return 400 for invalid request body", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const invalidBody = {
      ...validRequestBody,
      tier: "premium", // Invalid tier
    };

    const request = new Request("http://localhost/api/development/dev_123/analyze", {
      method: "POST",
      body: JSON.stringify(invalidBody),
    });

    const response = await POST(request, {
      params: Promise.resolve({ id: mockDevelopmentId }),
    });
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Invalid request body");
  });

  it("should return 400 for development ID mismatch", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const request = new Request("http://localhost/api/development/dev_999/analyze", {
      method: "POST",
      body: JSON.stringify(validRequestBody),
    });

    const response = await POST(request, {
      params: Promise.resolve({ id: "dev_999" }), // Mismatch
    });
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error).toContain("Development ID mismatch");
  });

  it("should return 404 for non-existent digest", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);
    mockFindDigestById.mockResolvedValue(null);

    const request = new Request("http://localhost/api/development/dev_123/analyze", {
      method: "POST",
      body: JSON.stringify(validRequestBody),
    });

    const response = await POST(request, {
      params: Promise.resolve({ id: mockDevelopmentId }),
    });
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Digest not found");
  });

  it("should return 404 for non-existent development in digest", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);
    mockFindDigestById.mockResolvedValue({
      ...mockDigest,
      content: { developments: [] }, // Empty developments
    });

    const request = new Request("http://localhost/api/development/dev_123/analyze", {
      method: "POST",
      body: JSON.stringify(validRequestBody),
    });

    const response = await POST(request, {
      params: Promise.resolve({ id: mockDevelopmentId }),
    });
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.error).toContain("Development");
    expect(data.error).toContain("not found in digest");
  });

  it("should return 403 for insufficient credits", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
      from: jest.fn((table: string) => ({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: table === "trackers" ? mockTracker : mockProfile,
          error: null,
        }),
      })),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);
    mockFindDigestById.mockResolvedValue(mockDigest);
    mockReserveCredits.mockResolvedValue({
      success: false,
      reservation_id: null,
      credits_reserved: 0,
      credits_available: 0,
      error: "Insufficient credits",
    });

    const request = new Request("http://localhost/api/development/dev_123/analyze", {
      method: "POST",
      body: JSON.stringify(validRequestBody),
    });

    const response = await POST(request, {
      params: Promise.resolve({ id: mockDevelopmentId }),
    });
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data.success).toBe(false);
    expect(data.error).toContain("Insufficient credits");
    expect(data.code).toBe("INSUFFICIENT_CREDITS");
  });

  it("should successfully analyze with instant tier (gpt-4o-mini)", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
      from: jest.fn((table: string) => ({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: table === "trackers" ? mockTracker : mockProfile,
          error: null,
        }),
      })),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);
    mockFindDigestById.mockResolvedValue(mockDigest);
    mockReserveCredits.mockResolvedValue({
      success: true,
      reservation_id: "reservation_123",
      credits_reserved: 1,
      credits_available: 299,
    });
    mockConfirmReservation.mockResolvedValue({
      success: true,
      transaction_id: "tx_123",
      new_balance: 299,
      credits_deducted: 1,
    });

    // Mock OpenAI response
    const mockOpenAI = {
      chat: {
        completions: {
          create: jest.fn().mockResolvedValue({
            choices: [
              {
                message: {
                  content: `### ANALYSIS
This approval establishes a regulatory precedent for AI diagnostics.

### IMPLICATIONS
- Faster FDA reviews for competing tools
- 6-12 month compressed timeline for market entry

### BOTTOM LINE
Regulatory uncertainty reduced, competitive window compressed significantly.`,
                },
              },
            ],
          }),
        },
      },
    };
    (openai as any).chat = mockOpenAI.chat;

    const request = new Request("http://localhost/api/development/dev_123/analyze", {
      method: "POST",
      body: JSON.stringify(validRequestBody),
    });

    const response = await POST(request, {
      params: Promise.resolve({ id: mockDevelopmentId }),
    });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.analysis).toContain("regulatory precedent");
    expect(data.data.bottomLine).toContain("competitive window");
    expect(data.data.creditsUsed).toBe(1);
    expect(data.data.creditsRemaining).toBe(299);

    // Verify correct tier was used
    expect(mockReserveCredits).toHaveBeenCalledWith(
      mockSupabase,
      mockUserId,
      "ask", // instant tier = "ask" action
      mockDevelopmentId,
      expect.objectContaining({ tier: "instant" })
    );

    // Verify gpt-4o-mini was used for instant tier
    expect(mockOpenAI.chat.completions.create).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "gpt-4o-mini",
        max_tokens: 1000,
      })
    );

    // Verify reservation confirmed
    expect(mockConfirmReservation).toHaveBeenCalledWith(
      mockSupabase,
      "reservation_123",
      expect.objectContaining({ development_id: mockDevelopmentId })
    );
  });

  it("should successfully analyze with deep tier (gpt-4o with web_search)", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
      from: jest.fn((table: string) => ({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: table === "trackers" ? mockTracker : mockProfile,
          error: null,
        }),
      })),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);
    mockFindDigestById.mockResolvedValue(mockDigest);
    mockReserveCredits.mockResolvedValue({
      success: true,
      reservation_id: "reservation_456",
      credits_reserved: 10,
      credits_available: 290,
    });
    mockConfirmReservation.mockResolvedValue({
      success: true,
      transaction_id: "tx_456",
      new_balance: 290,
      credits_deducted: 10,
    });

    // Mock OpenAI response for deep tier
    const mockOpenAI = {
      chat: {
        completions: {
          create: jest.fn().mockResolvedValue({
            choices: [
              {
                message: {
                  content: `### ANALYSIS
Based on recent market data, this approval accelerates competitive dynamics.

### IMPLICATIONS
- Competitors will expedite their FDA submissions
- Market consolidation expected in 18-24 months

### BOTTOM LINE
First-mover advantage critical for market positioning.

### WEB SOURCES
[Bloomberg] AI Diagnostics Market Analysis (https://bloomberg.com/analysis)
[Reuters] MedTech FDA Approval Impact (https://reuters.com/impact)`,
                },
              },
            ],
          }),
        },
      },
    };
    (openai as any).chat = mockOpenAI.chat;

    const deepRequest = {
      ...validRequestBody,
      tier: "deep",
    };

    const request = new Request("http://localhost/api/development/dev_123/analyze", {
      method: "POST",
      body: JSON.stringify(deepRequest),
    });

    const response = await POST(request, {
      params: Promise.resolve({ id: mockDevelopmentId }),
    });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.analysis).toContain("competitive dynamics");
    expect(data.data.bottomLine).toContain("First-mover advantage");
    expect(data.data.webSources).toBeDefined();
    expect(data.data.webSources).toHaveLength(2);
    expect(data.data.creditsUsed).toBe(10);
    expect(data.data.creditsRemaining).toBe(290);

    // Verify correct tier was used
    expect(mockReserveCredits).toHaveBeenCalledWith(
      mockSupabase,
      mockUserId,
      "ask_live_web", // deep tier = "ask_live_web" action
      mockDevelopmentId,
      expect.objectContaining({ tier: "deep" })
    );

    // Verify gpt-4o with web_search was used for deep tier
    expect(mockOpenAI.chat.completions.create).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "gpt-4o",
        max_tokens: 2000,
        tools: [{ type: "web_search" }],
      })
    );
  });

  it("should release reservation on OpenAI error", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
      from: jest.fn((table: string) => ({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: table === "trackers" ? mockTracker : mockProfile,
          error: null,
        }),
      })),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);
    mockFindDigestById.mockResolvedValue(mockDigest);
    mockReserveCredits.mockResolvedValue({
      success: true,
      reservation_id: "reservation_789",
      credits_reserved: 1,
      credits_available: 299,
    });

    // Mock OpenAI error
    const mockOpenAI = {
      chat: {
        completions: {
          create: jest.fn().mockRejectedValue(new Error("OpenAI API error")),
        },
      },
    };
    (openai as any).chat = mockOpenAI.chat;

    const request = new Request("http://localhost/api/development/dev_123/analyze", {
      method: "POST",
      body: JSON.stringify(validRequestBody),
    });

    const response = await POST(request, {
      params: Promise.resolve({ id: mockDevelopmentId }),
    });
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(data.error).toContain("Failed to generate analysis");

    // Verify reservation was released
    expect(mockReleaseReservation).toHaveBeenCalledWith(
      mockSupabase,
      "reservation_789",
      expect.stringContaining("OpenAI API error")
    );
  });

  it("should include user profile in prompt when available", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: mockUserId } },
          error: null,
        }),
      },
      from: jest.fn((table: string) => ({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: table === "trackers" ? mockTracker : mockProfile,
          error: null,
        }),
      })),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);
    mockFindDigestById.mockResolvedValue(mockDigest);
    mockReserveCredits.mockResolvedValue({
      success: true,
      reservation_id: "reservation_123",
      credits_reserved: 1,
      credits_available: 299,
    });
    mockConfirmReservation.mockResolvedValue({
      success: true,
      transaction_id: "tx_123",
      new_balance: 299,
      credits_deducted: 1,
    });

    const mockOpenAI = {
      chat: {
        completions: {
          create: jest.fn().mockResolvedValue({
            choices: [
              {
                message: {
                  content: `### ANALYSIS\nTest analysis\n\n### BOTTOM LINE\nTest bottom line`,
                },
              },
            ],
          }),
        },
      },
    };
    (openai as any).chat = mockOpenAI.chat;

    const request = new Request("http://localhost/api/development/dev_123/analyze", {
      method: "POST",
      body: JSON.stringify(validRequestBody),
    });

    await POST(request, {
      params: Promise.resolve({ id: mockDevelopmentId }),
    });

    // Verify OpenAI was called with prompt containing user profile
    const promptArg = mockOpenAI.chat.completions.create.mock.calls[0][0];
    expect(promptArg.messages[0].content).toContain("### User Profile");
    expect(promptArg.messages[0].content).toContain("Healthcare");
    expect(promptArg.messages[0].content).toContain("Product");
  });
});
