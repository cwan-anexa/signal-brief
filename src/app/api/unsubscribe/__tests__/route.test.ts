import { NextRequest } from "next/server";
import { GET } from "../route";

jest.mock("@/lib/db/repositories/profile-repository", () => ({
  updateEmailDeliveryEnabled: jest.fn(),
}));

import { updateEmailDeliveryEnabled } from "@/lib/db/repositories/profile-repository";
const mockUpdateEmailDeliveryEnabled =
  updateEmailDeliveryEnabled as jest.MockedFunction<
    typeof updateEmailDeliveryEnabled
  >;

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
  });

  it("unsubscribes a valid user and returns 200 HTML success page", async () => {
    mockUpdateEmailDeliveryEnabled.mockResolvedValueOnce(undefined as never);

    const response = await GET(makeRequest("?userId=user_abc123"));
    const html = await getText(response);

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/html");
    expect(html).toContain("unsubscribed from email notifications");
    expect(mockUpdateEmailDeliveryEnabled).toHaveBeenCalledWith(
      "user_abc123",
      false
    );
  });

  it("returns 400 HTML error page when userId is missing", async () => {
    const response = await GET(makeRequest(""));
    const html = await getText(response);

    expect(response.status).toBe(400);
    expect(response.headers.get("Content-Type")).toContain("text/html");
    expect(html).toContain("Invalid unsubscribe link");
    expect(mockUpdateEmailDeliveryEnabled).not.toHaveBeenCalled();
  });

  it("returns 400 HTML error page when userId is an empty string", async () => {
    const response = await GET(makeRequest("?userId="));
    const html = await getText(response);

    expect(response.status).toBe(400);
    expect(html).toContain("Invalid unsubscribe link");
    expect(mockUpdateEmailDeliveryEnabled).not.toHaveBeenCalled();
  });

  it("returns 400 when userId does not start with user_", async () => {
    const response = await GET(
      makeRequest(
        "?userId=550e8400-e29b-41d4-a716-446655440000"
      )
    );
    const html = await getText(response);

    expect(response.status).toBe(400);
    expect(html).toContain("Invalid unsubscribe link");
    expect(mockUpdateEmailDeliveryEnabled).not.toHaveBeenCalled();
  });

  it("returns 500 HTML error page when DB throws", async () => {
    mockUpdateEmailDeliveryEnabled.mockRejectedValueOnce(
      new Error("DB connection failed")
    );

    const response = await GET(makeRequest("?userId=user_abc123"));
    const html = await getText(response);

    expect(response.status).toBe(500);
    expect(response.headers.get("Content-Type")).toContain("text/html");
    expect(html).toContain("Something went wrong");
    expect(mockUpdateEmailDeliveryEnabled).toHaveBeenCalledWith(
      "user_abc123",
      false
    );
  });
});
