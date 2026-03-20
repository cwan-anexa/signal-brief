import { NextRequest } from "next/server";
import { GET } from "../route";

jest.mock("@/lib/db/repositories/profile-repository", () => ({
  updateEmailDeliveryEnabled: jest.fn(),
}));

jest.mock("@/lib/email/unsubscribe-token", () => ({
  verifyUnsubscribeToken: jest.fn(),
}));

jest.mock("@/lib/db/repositories/brief-config-repository", () => ({
  findActive: jest.fn(),
}));

jest.mock(
  "@/lib/db/repositories/user-brief-config-subscription-repository",
  () => ({
    findSubscribedBriefConfigIds: jest.fn(),
  }),
);

jest.mock("@/lib/db/client", () => ({
  getSupabaseServerClient: jest.fn(() => ({})),
}));

import { updateEmailDeliveryEnabled } from "@/lib/db/repositories/profile-repository";
import { verifyUnsubscribeToken } from "@/lib/email/unsubscribe-token";
import * as briefConfigRepo from "@/lib/db/repositories/brief-config-repository";
import * as subscriptionRepo from "@/lib/db/repositories/user-brief-config-subscription-repository";

const mockUpdateEmailDeliveryEnabled =
  updateEmailDeliveryEnabled as jest.MockedFunction<
    typeof updateEmailDeliveryEnabled
  >;
const mockVerifyUnsubscribeToken =
  verifyUnsubscribeToken as jest.MockedFunction<typeof verifyUnsubscribeToken>;

function makeRequest(queryString: string): NextRequest {
  return new NextRequest(`http://localhost:3000/api/unsubscribe${queryString}`);
}

async function getText(response: Response): Promise<string> {
  return response.text();
}

describe("GET /api/unsubscribe", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NEXT_PUBLIC_URL = "http://localhost:3000";
    // Default: no watches
    (briefConfigRepo.findActive as jest.Mock).mockResolvedValue([]);
    (
      subscriptionRepo.findSubscribedBriefConfigIds as jest.Mock
    ).mockResolvedValue([]);
  });

  it("unsubscribes a valid user with a valid token and returns 200 HTML success page", async () => {
    mockVerifyUnsubscribeToken.mockReturnValueOnce(true);
    mockUpdateEmailDeliveryEnabled.mockResolvedValueOnce(undefined as never);
    (briefConfigRepo.findActive as jest.Mock).mockResolvedValue([
      { id: "t1" },
      { id: "t2" },
    ]);
    (
      subscriptionRepo.findSubscribedBriefConfigIds as jest.Mock
    ).mockResolvedValue(["t3"]);

    const response = await GET(
      makeRequest("?userId=user_abc123&token=valid_token"),
    );
    const html = await getText(response);

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/html");
    expect(html).toContain("unsubscribed from daily brief emails");
    expect(html).toContain("3 active watches");
    expect(mockVerifyUnsubscribeToken).toHaveBeenCalledWith(
      "user_abc123",
      "valid_token",
    );
    expect(mockUpdateEmailDeliveryEnabled).toHaveBeenCalledWith(
      "user_abc123",
      false,
    );
  });

  it("should show correct singular for single watch", async () => {
    mockVerifyUnsubscribeToken.mockReturnValueOnce(true);
    mockUpdateEmailDeliveryEnabled.mockResolvedValueOnce(undefined as never);
    (briefConfigRepo.findActive as jest.Mock).mockResolvedValue([{ id: "t1" }]);
    (
      subscriptionRepo.findSubscribedBriefConfigIds as jest.Mock
    ).mockResolvedValue([]);

    const response = await GET(
      makeRequest("?userId=user_abc123&token=valid_token"),
    );
    const html = await getText(response);

    expect(response.status).toBe(200);
    expect(html).toContain("1 active watch");
    expect(html).not.toContain("1 active watches");
  });

  it("should omit watch count message when user has no watches", async () => {
    mockVerifyUnsubscribeToken.mockReturnValueOnce(true);
    mockUpdateEmailDeliveryEnabled.mockResolvedValueOnce(undefined as never);
    (briefConfigRepo.findActive as jest.Mock).mockResolvedValue([]);
    (
      subscriptionRepo.findSubscribedBriefConfigIds as jest.Mock
    ).mockResolvedValue([]);

    const response = await GET(
      makeRequest("?userId=user_abc123&token=valid_token"),
    );
    const html = await getText(response);

    expect(response.status).toBe(200);
    expect(html).not.toContain("active watch");
  });

  it("returns 400 HTML error page when userId is missing", async () => {
    const response = await GET(makeRequest(""));
    const html = await getText(response);

    expect(response.status).toBe(400);
    expect(response.headers.get("Content-Type")).toContain("text/html");
    expect(html).toContain("Invalid unsubscribe link");
    expect(mockVerifyUnsubscribeToken).not.toHaveBeenCalled();
    expect(mockUpdateEmailDeliveryEnabled).not.toHaveBeenCalled();
  });

  it("returns 400 HTML error page when userId is an empty string", async () => {
    const response = await GET(makeRequest("?userId="));
    const html = await getText(response);

    expect(response.status).toBe(400);
    expect(html).toContain("Invalid unsubscribe link");
    expect(mockVerifyUnsubscribeToken).not.toHaveBeenCalled();
    expect(mockUpdateEmailDeliveryEnabled).not.toHaveBeenCalled();
  });

  it("returns 400 when userId does not start with user_", async () => {
    const response = await GET(
      makeRequest(
        "?userId=550e8400-e29b-41d4-a716-446655440000&token=some_token",
      ),
    );
    const html = await getText(response);

    expect(response.status).toBe(400);
    expect(html).toContain("Invalid unsubscribe link");
    expect(mockVerifyUnsubscribeToken).not.toHaveBeenCalled();
    expect(mockUpdateEmailDeliveryEnabled).not.toHaveBeenCalled();
  });

  it("returns 400 when token is missing", async () => {
    const response = await GET(makeRequest("?userId=user_abc123"));
    const html = await getText(response);

    expect(response.status).toBe(400);
    expect(html).toContain("Invalid unsubscribe link");
    expect(mockVerifyUnsubscribeToken).not.toHaveBeenCalled();
    expect(mockUpdateEmailDeliveryEnabled).not.toHaveBeenCalled();
  });

  it("returns 400 when token is invalid", async () => {
    mockVerifyUnsubscribeToken.mockReturnValueOnce(false);

    const response = await GET(
      makeRequest("?userId=user_abc123&token=wrong_token"),
    );
    const html = await getText(response);

    expect(response.status).toBe(400);
    expect(html).toContain("Invalid unsubscribe link");
    expect(mockVerifyUnsubscribeToken).toHaveBeenCalledWith(
      "user_abc123",
      "wrong_token",
    );
    expect(mockUpdateEmailDeliveryEnabled).not.toHaveBeenCalled();
  });

  it("returns 200 success page even when DB throws (no enumeration oracle)", async () => {
    mockVerifyUnsubscribeToken.mockReturnValueOnce(true);
    mockUpdateEmailDeliveryEnabled.mockRejectedValueOnce(
      new Error("DB connection failed"),
    );

    const response = await GET(
      makeRequest("?userId=user_abc123&token=valid_token"),
    );
    const html = await getText(response);

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/html");
    expect(html).toContain("unsubscribed from daily brief emails");
    expect(mockUpdateEmailDeliveryEnabled).toHaveBeenCalledWith(
      "user_abc123",
      false,
    );
  });
});
