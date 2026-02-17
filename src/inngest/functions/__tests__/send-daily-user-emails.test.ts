/**
 * Send Daily User Emails Inngest Function Tests
 *
 * Tests tier gating, idempotency, tracker bundling, and error handling
 */

import { describe, it, expect, beforeEach, jest } from "@jest/globals";

// Mock dependencies before imports
jest.mock("@clerk/nextjs/server", () => ({
  createClerkClient: jest.fn(),
}));
jest.mock("@/lib/db/repositories/profile-repository");
jest.mock("@/lib/db/repositories/user-tracker-subscription-repository");
jest.mock("@/lib/db/repositories/tracker-repository");
jest.mock("@/lib/db/repositories/digest-repository");
jest.mock("@/lib/db/client");
jest.mock("@/lib/email/client");
jest.mock("@/lib/logging/logger");
jest.mock("@react-email/components", () => ({
  render: jest.fn(),
}));
jest.mock("@/lib/email/templates/daily-digest", () => ({
  DailyDigestEmail: jest.fn((props: any) => props),
}));
jest.mock("@/inngest/client", () => ({
  inngest: { createFunction: jest.fn() },
}));

import { sendDailyUserEmailsHandler } from "../send-daily-user-emails";
import { createClerkClient } from "@clerk/nextjs/server";
import * as profileRepo from "@/lib/db/repositories/profile-repository";
import * as subscriptionRepo from "@/lib/db/repositories/user-tracker-subscription-repository";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import * as digestRepo from "@/lib/db/repositories/digest-repository";
import { getSupabaseServerClient } from "@/lib/db/client";
import { resend, getFromEmail } from "@/lib/email/client";
import { render } from "@react-email/components";
import * as logger from "@/lib/logging/logger";

// --- Mock data ---

const mockProfile = {
  user_id: "user_test123",
  subscription_tier: "pro",
  email_delivery_enabled: true,
  last_daily_email_sent_date: null,
};

const mockProfile2 = {
  user_id: "user_test456",
  subscription_tier: "pro",
  email_delivery_enabled: true,
  last_daily_email_sent_date: null,
};

const mockTracker = {
  id: "tracker-1",
  title: "AI News",
  settings: { topics: ["AI"] },
  owner_user_id: "user_test123",
  is_active: true,
};

const mockCuratedTracker = {
  id: "curated-tracker-1",
  title: "Tech Trends",
  settings: { topics: ["Tech"] },
  owner_user_id: null,
  is_active: true,
};

const mockDigest = {
  id: "digest-1",
  tracker_id: "tracker-1",
  status: "completed",
  content: {
    developments: [{ id: "dev-1", title: "Story" }],
    generatedAt: "2026-01-15T08:00:00Z",
  },
};

const mockDigest2 = {
  id: "digest-2",
  tracker_id: "curated-tracker-1",
  status: "completed",
  content: {
    developments: [{ id: "dev-2", title: "Tech Story" }],
    generatedAt: "2026-01-15T08:00:00Z",
  },
};

// --- Test setup ---

describe("sendDailyUserEmailsHandler", () => {
  const mockStep = {
    run: jest.fn((name: string, fn: () => Promise<any>) => fn()),
    sendEvent: jest.fn(),
  };

  const mockLogger = {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
  };

  const mockClerkClient = {
    users: {
      getUser: jest.fn(),
    },
  };

  // Mock supabase client (passed to trackerRepo functions)
  const mockSupabaseClient = {};

  const todayDate = new Date().toISOString().split("T")[0];

  beforeEach(() => {
    jest.clearAllMocks();

    // Logger
    (logger.createLogger as jest.Mock<any>).mockReturnValue(mockLogger);

    // Clerk
    (createClerkClient as jest.Mock<any>).mockReturnValue(mockClerkClient);
    (mockClerkClient.users.getUser as jest.Mock<any>).mockResolvedValue({
      emailAddresses: [{ emailAddress: "user@example.com" }],
    });

    // Supabase client
    (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(mockSupabaseClient);

    // Email client
    (getFromEmail as jest.Mock<any>).mockReturnValue("noreply@test.com");
    (resend.emails as any) = {
      send: jest.fn<any>().mockResolvedValue({ data: { id: "email-id-123" }, error: null }),
    };

    // React Email render
    (render as jest.Mock<any>).mockResolvedValue("<html>mock email</html>");

    // Repos — default happy path
    (profileRepo.findProUsersEligibleForEmail as jest.Mock<any>).mockResolvedValue([
      mockProfile,
    ]);
    (profileRepo.updateLastEmailSentDate as jest.Mock<any>).mockResolvedValue({
      ...mockProfile,
      last_daily_email_sent_date: todayDate,
    });
    (trackerRepo.findActive as jest.Mock<any>).mockResolvedValue([mockTracker]);
    (subscriptionRepo.findSubscribedTrackerIds as jest.Mock<any>).mockResolvedValue([]);
    (digestRepo.findByTrackerAndDate as jest.Mock<any>).mockResolvedValue(mockDigest);
    (trackerRepo.findById as jest.Mock<any>).mockResolvedValue(mockTracker);
    (digestRepo.updateEmailSentAt as jest.Mock<any>).mockResolvedValue({
      ...mockDigest,
      email_sent_at: new Date().toISOString(),
    });
  });

  // ---------------------------------------------------------------------------
  // 1. No eligible users
  // ---------------------------------------------------------------------------
  describe("no eligible users", () => {
    it("should return early with emailsSent: 0 when no eligible users found", async () => {
      (profileRepo.findProUsersEligibleForEmail as jest.Mock<any>).mockResolvedValue([]);

      const result = await sendDailyUserEmailsHandler({ step: mockStep });

      expect(result.success).toBe(true);
      expect(result.emailsSent).toBe(0);
      expect(result.message).toBe("No eligible users found");
      // Should NOT attempt to send any email
      expect(resend.emails.send).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // 2. Tier gating
  // ---------------------------------------------------------------------------
  describe("tier gating", () => {
    it("should call findProUsersEligibleForEmail with today's date", async () => {
      (profileRepo.findProUsersEligibleForEmail as jest.Mock<any>).mockResolvedValue([]);

      await sendDailyUserEmailsHandler({ step: mockStep });

      expect(profileRepo.findProUsersEligibleForEmail).toHaveBeenCalledWith(todayDate);
      expect(profileRepo.findProUsersEligibleForEmail).toHaveBeenCalledTimes(1);
    });
  });

  // ---------------------------------------------------------------------------
  // 3. Happy path — single user with trackers
  // ---------------------------------------------------------------------------
  describe("happy path - single user with trackers", () => {
    it("should fetch email from Clerk, find trackers, send email and return success", async () => {
      const result = await sendDailyUserEmailsHandler({ step: mockStep });

      // Clerk was called with the right user ID
      expect(createClerkClient).toHaveBeenCalled();
      expect(mockClerkClient.users.getUser).toHaveBeenCalledWith("user_test123");

      // Tracker repos queried
      expect(trackerRepo.findActive).toHaveBeenCalledWith(mockSupabaseClient, "user_test123");
      expect(subscriptionRepo.findSubscribedTrackerIds).toHaveBeenCalledWith("user_test123");

      // Digest fetched for tracker
      expect(digestRepo.findByTrackerAndDate).toHaveBeenCalledWith("tracker-1", todayDate);

      // Email rendered and sent
      expect(render).toHaveBeenCalled();
      expect(resend.emails.send).toHaveBeenCalledWith(
        expect.objectContaining({
          from: "noreply@test.com",
          to: "user@example.com",
          html: "<html>mock email</html>",
        })
      );

      // Return value
      expect(result.success).toBe(true);
      expect(result.emailsSent).toBe(1);
    });
  });

  // ---------------------------------------------------------------------------
  // 4. Clerk API failure
  // ---------------------------------------------------------------------------
  describe("Clerk API failure", () => {
    it("should mark user as failed and not send email when getUser throws", async () => {
      (mockClerkClient.users.getUser as jest.Mock<any>).mockRejectedValue(
        new Error("Clerk API unavailable")
      );

      const result = await sendDailyUserEmailsHandler({ step: mockStep });

      expect(resend.emails.send).not.toHaveBeenCalled();
      expect(result.success).toBe(true);
      expect(result.emailsSent).toBe(0);
      // skipped count = 1 failed user
      expect((result as any).skipped).toBe(1);
    });
  });

  // ---------------------------------------------------------------------------
  // 5. Clerk returns no email address
  // ---------------------------------------------------------------------------
  describe("Clerk returns no email", () => {
    it("should mark user as failed when Clerk user has no email address", async () => {
      (mockClerkClient.users.getUser as jest.Mock<any>).mockResolvedValue({
        emailAddresses: [],
      });

      const result = await sendDailyUserEmailsHandler({ step: mockStep });

      expect(resend.emails.send).not.toHaveBeenCalled();
      expect(result.emailsSent).toBe(0);
      expect((result as any).skipped).toBe(1);
    });
  });

  // ---------------------------------------------------------------------------
  // 6. User has no active trackers
  // ---------------------------------------------------------------------------
  describe("user has no active trackers", () => {
    it("should return success:false for user with no custom or followed trackers", async () => {
      (trackerRepo.findActive as jest.Mock<any>).mockResolvedValue([]);
      (subscriptionRepo.findSubscribedTrackerIds as jest.Mock<any>).mockResolvedValue([]);

      const result = await sendDailyUserEmailsHandler({ step: mockStep });

      expect(resend.emails.send).not.toHaveBeenCalled();
      expect(result.emailsSent).toBe(0);
      expect((result as any).skipped).toBe(1);
    });
  });

  // ---------------------------------------------------------------------------
  // 7. No completed digests for today
  // ---------------------------------------------------------------------------
  describe("no completed digests", () => {
    it("should skip email when user has trackers but no completed digests today", async () => {
      // Digest exists but with status "processing" (not "completed")
      (digestRepo.findByTrackerAndDate as jest.Mock<any>).mockResolvedValue({
        ...mockDigest,
        status: "processing",
      });

      const result = await sendDailyUserEmailsHandler({ step: mockStep });

      expect(resend.emails.send).not.toHaveBeenCalled();
      expect(result.emailsSent).toBe(0);
      expect((result as any).skipped).toBe(1);
    });

    it("should skip email when digest is null (no digest generated yet)", async () => {
      (digestRepo.findByTrackerAndDate as jest.Mock<any>).mockResolvedValue(null);

      const result = await sendDailyUserEmailsHandler({ step: mockStep });

      expect(resend.emails.send).not.toHaveBeenCalled();
      expect(result.emailsSent).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------
  // 8. Resend API failure
  // ---------------------------------------------------------------------------
  describe("Resend API failure", () => {
    it("should mark user as failed when resend.emails.send returns an error", async () => {
      (resend.emails.send as jest.Mock<any>).mockResolvedValue({
        data: null,
        error: { message: "Resend rate limit exceeded" },
      });

      const result = await sendDailyUserEmailsHandler({ step: mockStep });

      expect(result.emailsSent).toBe(0);
      expect((result as any).skipped).toBe(1);
      // No profile date update for failed sends
      expect(profileRepo.updateLastEmailSentDate).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // 9. mark-emails-sent step — only updates successful sends
  // ---------------------------------------------------------------------------
  describe("mark-emails-sent step", () => {
    it("should call updateLastEmailSentDate only for successful email sends", async () => {
      await sendDailyUserEmailsHandler({ step: mockStep });

      expect(profileRepo.updateLastEmailSentDate).toHaveBeenCalledWith(
        "user_test123",
        todayDate
      );
      expect(profileRepo.updateLastEmailSentDate).toHaveBeenCalledTimes(1);
    });

    it("should NOT call updateLastEmailSentDate when email send fails", async () => {
      // Fail the Resend call
      (resend.emails.send as jest.Mock<any>).mockResolvedValue({
        data: null,
        error: { message: "API error" },
      });

      await sendDailyUserEmailsHandler({ step: mockStep });

      expect(profileRepo.updateLastEmailSentDate).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // 10. Digest email_sent_at update
  // ---------------------------------------------------------------------------
  describe("digest email_sent_at update", () => {
    it("should call digestRepo.updateEmailSentAt for each successfully emailed digest", async () => {
      await sendDailyUserEmailsHandler({ step: mockStep });

      expect(digestRepo.updateEmailSentAt).toHaveBeenCalledWith("digest-1");
      expect(digestRepo.updateEmailSentAt).toHaveBeenCalledTimes(1);
    });

    it("should NOT call digestRepo.updateEmailSentAt when no email was sent", async () => {
      (resend.emails.send as jest.Mock<any>).mockResolvedValue({
        data: null,
        error: { message: "API error" },
      });

      await sendDailyUserEmailsHandler({ step: mockStep });

      expect(digestRepo.updateEmailSentAt).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // 11. Multiple users — partial success
  // ---------------------------------------------------------------------------
  describe("multiple users - partial success", () => {
    it("should return correct emailsSent and skipped counts when one user fails", async () => {
      // Two eligible users
      (profileRepo.findProUsersEligibleForEmail as jest.Mock<any>).mockResolvedValue([
        mockProfile,
        mockProfile2,
      ]);

      // First user: Clerk call succeeds
      // Second user: Clerk call fails
      (mockClerkClient.users.getUser as jest.Mock<any>)
        .mockResolvedValueOnce({
          emailAddresses: [{ emailAddress: "user1@example.com" }],
        })
        .mockRejectedValueOnce(new Error("User not found in Clerk"));

      const result = await sendDailyUserEmailsHandler({ step: mockStep });

      expect(result.success).toBe(true);
      expect(result.emailsSent).toBe(1);
      expect((result as any).skipped).toBe(1);

      // Only the successful user's date should be updated
      expect(profileRepo.updateLastEmailSentDate).toHaveBeenCalledTimes(1);
      expect(profileRepo.updateLastEmailSentDate).toHaveBeenCalledWith(
        "user_test123",
        todayDate
      );
    });
  });

  // ---------------------------------------------------------------------------
  // 12. Tracker bundling — custom + followed curated trackers
  // ---------------------------------------------------------------------------
  describe("tracker bundling", () => {
    it("should combine custom and followed curated trackers into a single email", async () => {
      // User has one custom tracker AND follows one curated tracker
      (trackerRepo.findActive as jest.Mock<any>).mockResolvedValue([mockTracker]);
      (subscriptionRepo.findSubscribedTrackerIds as jest.Mock<any>).mockResolvedValue([
        "curated-tracker-1",
      ]);

      // Return appropriate digest for each tracker
      (digestRepo.findByTrackerAndDate as jest.Mock<any>).mockImplementation(
        (trackerId: string) => {
          if (trackerId === "tracker-1") return Promise.resolve(mockDigest);
          if (trackerId === "curated-tracker-1") return Promise.resolve(mockDigest2);
          return Promise.resolve(null);
        }
      );

      // Return appropriate tracker object when looked up by ID
      (trackerRepo.findById as jest.Mock<any>).mockImplementation(
        (_supabase: any, trackerId: string) => {
          if (trackerId === "tracker-1") return Promise.resolve(mockTracker);
          if (trackerId === "curated-tracker-1") return Promise.resolve(mockCuratedTracker);
          return Promise.resolve(null);
        }
      );

      const result = await sendDailyUserEmailsHandler({ step: mockStep });

      // Both tracker IDs should have been queried for digests
      expect(digestRepo.findByTrackerAndDate).toHaveBeenCalledWith("tracker-1", todayDate);
      expect(digestRepo.findByTrackerAndDate).toHaveBeenCalledWith(
        "curated-tracker-1",
        todayDate
      );

      // render should be called with content from BOTH trackers
      expect(render).toHaveBeenCalledTimes(1);
      // DailyDigestEmail is mocked to return its props directly, so render receives
      // the props object (not a React element). Verify the bundled content is present.
      const renderCallArg = (render as jest.Mock<any>).mock.calls[0][0];
      // The component mock returns its props, so digestsWithTrackers is on the object
      expect(renderCallArg.digestsWithTrackers).toHaveLength(2);

      expect(result.emailsSent).toBe(1);

      // Both digests should be marked as sent
      expect(digestRepo.updateEmailSentAt).toHaveBeenCalledWith("digest-1");
      expect(digestRepo.updateEmailSentAt).toHaveBeenCalledWith("digest-2");
    });
  });
});
