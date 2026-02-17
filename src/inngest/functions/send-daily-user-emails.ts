/**
 * Inngest Function: Send Daily User Emails
 *
 * Triggered by: cron schedule (7 AM daily, Vancouver time)
 *
 * Key Concepts:
 * - Bundled emails: Each paid user gets ONE email with all active tracker digests
 * - Tier gating: Only pro users receive emails (free tier excluded)
 * - Email idempotency: last_daily_email_sent_date prevents duplicate sends
 * - Smart batching: Handles multiple trackers per user efficiently
 *
 * Flow:
 * 1. find-eligible-users: Query pro users eligible for email today
 * 2. Handle empty list: Return early if no eligible users
 * 3. For each user (parallel):
 *    a. find-user-trackers: Get custom + followed curated trackers
 *    b. skip-if-no-trackers: Skip if user has no active trackers
 *    c. fetch-digests: Get today's digests for user's trackers
 *    d. skip-if-no-digests: Skip if no digests available
 *    e. send-email: Render template and send via Resend
 *    f. mark-sent: Update last_daily_email_sent_date
 *
 * @see https://www.inngest.com/docs/guides/scheduled-functions
 */

import { createClerkClient } from "@clerk/nextjs/server";
import { inngest } from "@/inngest/client";
import { serverEnv } from "@/lib/env";
import * as profileRepo from "@/lib/db/repositories/profile-repository";
import * as subscriptionRepo from "@/lib/db/repositories/user-tracker-subscription-repository";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import * as digestRepo from "@/lib/db/repositories/digest-repository";
import { getSupabaseServerClient } from "@/lib/db/client";
import { resend, getFromEmail } from "@/lib/email/client";
import { generateUnsubscribeToken } from "@/lib/email/unsubscribe-token";
import { DailyDigestEmail } from "@/lib/email/templates/daily-digest";
import { createLogger } from "@/lib/logging/logger";
import { NonRetriableError } from "inngest";
import { render } from "@react-email/components";

export async function sendDailyUserEmailsHandler({ step }: { step: any }) {
  const requestId = `daily-emails-${new Date().toISOString()}`;
  const todayDate = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

  const log = createLogger({
    requestId,
    method: "INNGEST",
    path: "send-daily-user-emails",
  });

  log.info(
    {
      function: "send-daily-user-emails",
      scheduledTime: new Date().toISOString(),
      todayDate,
    },
    "daily_email_job_started"
  );

  // Step 1: Find all pro users eligible for daily email today
  const eligibleUsers = await step.run("find-eligible-users", async () => {
    log.info({}, "finding_pro_users_eligible_for_email");

    const users = await profileRepo.findProUsersEligibleForEmail(todayDate);

    log.info(
      {
        usersCount: users.length,
      },
      "eligible_users_found"
    );

    return users;
  });

  // Step 2: Handle empty list
  if (eligibleUsers.length === 0) {
    log.info({}, "no_eligible_users_found_exiting");

    return {
      success: true,
      emailsSent: 0,
      message: "No eligible users found",
    };
  }

  // Step 3: Send emails for each user
  // Use step.sendEvent to fan out processing for each user if we need parallelization
  // For now, process users in parallel using Promise.all within a single step
  const emailResults = await step.run("send-emails-for-users", async () => {
    log.info(
      {
        usersCount: eligibleUsers.length,
      },
      "sending_emails_to_eligible_users"
    );

    const clerk = createClerkClient({ secretKey: serverEnv.CLERK_SECRET_KEY! });

    const results = await Promise.all(
      eligibleUsers.map((user: any) =>
        sendEmailToUser(user.user_id, todayDate, log, requestId, clerk)
      )
    );

    return results;
  });

  // Step 4: Collect results and update sent date for successful sends
  const successCount = emailResults.filter((r: any) => r.success).length;
  const failureCount = emailResults.filter((r: any) => !r.success).length;

  // Step 5: Mark emails as sent
  await step.run("mark-emails-sent", async () => {
    log.info(
      {
        successCount,
        failureCount,
      },
      "marking_emails_as_sent"
    );

    const updatePromises = emailResults
      .filter((r: any) => r.success)
      .map((r: any) =>
        profileRepo.updateLastEmailSentDate(r.userId, todayDate).catch((err: any) => {
          log.error(err, { userId: r.userId }, "failed_to_update_last_email_sent_date");
          return null;
        })
      );

    await Promise.all(updatePromises);

    // Update email_sent_at on sent digests
    const digestUpdatePromises = emailResults
      .filter((r: any) => r.success && r.digestIds?.length > 0)
      .flatMap((r: any) =>
        r.digestIds.map((digestId: string) =>
          digestRepo.updateEmailSentAt(digestId).catch((err: any) => {
            log.error(err, { digestId, userId: r.userId }, "failed_to_update_digest_email_sent_at");
            return null;
          })
        )
      );

    await Promise.all(digestUpdatePromises);

    log.info(
      {
        updatedCount: updatePromises.length,
      },
      "updated_last_email_sent_dates"
    );
  });

  log.info(
    {
      emailsSent: successCount,
      skipped: failureCount,
      totalProcessed: eligibleUsers.length,
    },
    "daily_email_job_completed"
  );

  return {
    success: true,
    emailsSent: successCount,
    skipped: failureCount,
    message: `Sent ${successCount} email(s), skipped ${failureCount}`,
  };
}

/**
 * Send bundled email to a single user
 *
 * @param userId - Supabase auth user ID
 * @param todayDate - Today's date (YYYY-MM-DD)
 * @param log - Logger instance
 * @param requestId - Request tracking ID
 * @returns Result object with success status
 */
async function sendEmailToUser(
  userId: string,
  todayDate: string,
  log: any,
  requestId: string,
  clerk: ReturnType<typeof createClerkClient>
): Promise<{ success: boolean; userId: string; emailId?: string; message: string; digestIds?: string[] }> {
  try {
    // Step 1: Get user email from Clerk Backend API
    let userEmail: string;
    try {
      const clerkUser = await clerk.users.getUser(userId);
      const primaryAddress = clerkUser.emailAddresses?.find(
        (a: any) => a.id === clerkUser.primaryEmailAddressId
      );
      const email = primaryAddress?.emailAddress || clerkUser.emailAddresses?.[0]?.emailAddress;
      if (!email) {
        log.error(null, { userId }, "user_email_fetch_failed");
        return {
          success: false,
          userId,
          message: "User email not found in Clerk",
        };
      }
      userEmail = email;
    } catch (clerkError) {
      log.error(clerkError, { userId }, "user_email_fetch_failed");
      return {
        success: false,
        userId,
        message: `Failed to fetch user from Clerk: ${clerkError instanceof Error ? clerkError.message : "Unknown error"}`,
      };
    }

    // Step 2: Find user's active trackers
    // Custom trackers (owner_user_id = userId) + followed curated trackers
    const supabase = getSupabaseServerClient();
    const customTrackers = await trackerRepo.findActive(supabase, userId);
    const followedTrackerIds = await subscriptionRepo.findSubscribedTrackerIds(userId);

    if (customTrackers.length === 0 && followedTrackerIds.length === 0) {
      log.info(
        {
          userId,
          customCount: 0,
          followedCount: 0,
        },
        "user_has_no_active_trackers"
      );

      return {
        success: false,
        userId,
        message: "User has no active trackers",
      };
    }

    // Step 3: Fetch digests for today for both custom and followed trackers
    const allTrackerIds = [
      ...customTrackers.map((t) => t.id),
      ...followedTrackerIds,
    ];

    const digests = await Promise.all(
      allTrackerIds.map(async (trackerId) => {
        const digest = await digestRepo.findByTrackerAndDate(trackerId, todayDate);
        if (digest?.status === "completed") {
          const tracker = await trackerRepo.findById(supabase, trackerId);
          if (tracker) {
            return { tracker, digest };
          }
        }
        return null;
      })
    );

    const validDigests = digests.filter(
      (d): d is { tracker: any; digest: any } => d !== null
    );

    if (validDigests.length === 0) {
      log.info(
        {
          userId,
          trackerCount: allTrackerIds.length,
        },
        "no_completed_digests_available"
      );

      return {
        success: false,
        userId,
        message: "No completed digests available for user's trackers",
      };
    }

    // Step 4: Render and send bundled email
    const from = getFromEmail();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const html = await render(
      DailyDigestEmail({
        digestsWithTrackers: validDigests.map(({ tracker, digest }) => {
          const contentData = digest.content as any;
          const settings = tracker.settings as any;

          return {
            trackerTitle: tracker.title,
            developments: contentData.developments ?? [],
            generatedAt: contentData.generatedAt ?? new Date().toISOString(),
          };
        }),
        appUrl,
        unsubscribeUrl: `${appUrl}/api/unsubscribe?userId=${userId}&token=${generateUnsubscribeToken(userId)}`,
      })
    );

    const result = await resend.emails.send({
      from,
      to: userEmail,
      subject: `Your Daily Briefing - ${new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })}`,
      html,
    });

    if (!result.data?.id) {
      log.error(result.error, { userId, userEmail }, "resend_api_failed");
      return {
        success: false,
        userId,
        message: `Resend API failed: ${result.error?.message || "Unknown error"}`,
      };
    }

    log.info(
      {
        userId,
        userEmail,
        emailId: result.data.id,
        digestCount: validDigests.length,
      },
      "email_sent_via_resend"
    );

    return {
      success: true,
      userId,
      emailId: result.data.id,
      message: "Email sent successfully",
      digestIds: validDigests.map(({ digest }) => digest.id),
    };
  } catch (error) {
    log.error(error, { userId }, "error_sending_email_to_user");
    return {
      success: false,
      userId,
      message: `Unexpected error: ${error instanceof Error ? error.message : "Unknown error"}`,
    };
  }
}

export default inngest.createFunction(
  {
    id: "send-daily-user-emails",
  },
  { cron: "TZ=America/Vancouver 0 7 * * *" },
  sendDailyUserEmailsHandler
);
