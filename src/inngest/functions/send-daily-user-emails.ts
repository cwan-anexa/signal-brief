// DEFERRED: unregistered in Phase 0 of v3 pivot; rename + rewrite in Phase 4 (master plan E1).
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
import { type GetFunctionInput } from "inngest";
import { serverEnv } from "@/lib/env";
import * as profileRepo from "@/lib/db/repositories/profile-repository";
import * as subscriptionRepo from "@/lib/db/repositories/user-brief-config-subscription-repository";
import * as briefConfigRepo from "@/lib/db/repositories/brief-config-repository";
import * as briefRepo from "@/lib/db/repositories/brief-repository";
import * as shareRepo from "@/lib/db/repositories/share-repository";
import { getSupabaseServerClient } from "@/lib/db/client";
import { resend, getFromEmail } from "@/lib/email/client";
import { generateUnsubscribeToken } from "@/lib/email/unsubscribe-token";
import {
  DailyBriefEmail,
  type BriefConfigDelivery,
} from "@/lib/email/templates/daily-brief-email";
import { createLogger } from "@/lib/logging/logger";
import { captureException } from "@/lib/monitoring/sentry";
import { render } from "@react-email/components";
import { z } from "zod";
import { SignalSchema } from "@/contracts/digest";
import type { Signal } from "@/contracts/digest";

const DigestContentSchema = z.object({
  signals: z.array(SignalSchema).default([]),
  generatedAt: z.string().optional(),
});

export async function sendDailyUserEmailsHandler({
  step,
}: GetFunctionInput<typeof inngest>) {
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
    "daily_email_job_started",
  );

  // Step 1: Find all pro users eligible for daily email today
  const eligibleUsers = await step.run("find-eligible-users", async () => {
    log.info({}, "finding_pro_users_eligible_for_email");

    const users = await profileRepo.findProUsersEligibleForEmail(todayDate);

    log.info(
      {
        usersCount: users.length,
      },
      "eligible_users_found",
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
      "sending_emails_to_eligible_users",
    );

    const clerk = createClerkClient({ secretKey: serverEnv.CLERK_SECRET_KEY! });

    const BATCH_SIZE = 10;
    const allResults: Awaited<ReturnType<typeof sendEmailToUser>>[] = [];

    const users = eligibleUsers as { user_id: string }[];
    for (let i = 0; i < users.length; i += BATCH_SIZE) {
      const batch = users.slice(i, i + BATCH_SIZE);
      const batchResults = await Promise.all(
        batch.map((user) =>
          sendEmailToUser(user.user_id, todayDate, log, requestId, clerk),
        ),
      );
      allResults.push(...batchResults);
    }

    return allResults;
  });

  type EmailResult = Awaited<ReturnType<typeof sendEmailToUser>>;

  // Step 4: Collect results and update sent date for successful sends
  const results = emailResults as EmailResult[];
  const successCount = results.filter((r) => r.success).length;
  const failureCount = results.filter((r) => !r.success).length;

  // Step 5: Mark emails as sent
  await step.run("mark-emails-sent", async () => {
    log.info(
      {
        successCount,
        failureCount,
      },
      "marking_emails_as_sent",
    );

    const successResults = results.filter((r) => r.success);

    const updatePromises = successResults.map((r) =>
      profileRepo
        .updateLastEmailSentDate(r.userId, todayDate)
        .catch((err: unknown) => {
          log.error(
            err,
            { userId: r.userId },
            "failed_to_update_last_email_sent_date",
          );
          captureException(err, {
            context: "send-daily-user-emails",
            step: "update_profile",
            userId: r.userId,
          });
          return null;
        }),
    );

    await Promise.all(updatePromises);

    // Update email_sent_at on sent digests
    const digestUpdatePromises = results
      .filter((r) => r.success && r.digestIds && r.digestIds.length > 0)
      .flatMap((r) =>
        (r.digestIds ?? []).map((digestId: string) =>
          briefRepo.updateEmailSentAt(digestId).catch((err: unknown) => {
            log.error(
              err,
              { digestId, userId: r.userId },
              "failed_to_update_digest_email_sent_at",
            );
            captureException(err, {
              context: "send-daily-user-emails",
              step: "update_digest",
              digestId,
              userId: r.userId,
            });
            return null;
          }),
        ),
      );

    await Promise.all(digestUpdatePromises);

    log.info(
      {
        updatedCount: successResults.length,
      },
      "updated_last_email_sent_dates",
    );
  });

  log.info(
    {
      emailsSent: successCount,
      skipped: failureCount,
      totalProcessed: eligibleUsers.length,
    },
    "daily_email_job_completed",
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
  log: ReturnType<typeof createLogger>,
  requestId: string,
  clerk: ReturnType<typeof createClerkClient>,
): Promise<{
  success: boolean;
  userId: string;
  emailId?: string;
  message: string;
  digestIds?: string[];
}> {
  try {
    // Idempotency guard: skip if this user already received today's email.
    // Inngest retries the entire "send-emails-for-users" step on failure, which
    // could re-run sendEmailToUser for users that were already sent email in a
    // partial batch. Checking here makes each individual send safe to retry.
    const profile = await profileRepo.findByUserId(userId);
    if (profile?.last_daily_email_sent_date === todayDate) {
      log.info({ userId }, "email_already_sent_today_skipping");
      return { success: true, userId, message: "Already sent today (skipped)" };
    }

    // Step 1: Get user email from Clerk Backend API
    let userEmail: string;
    try {
      const clerkUser = await clerk.users.getUser(userId);
      const primaryAddress = clerkUser.emailAddresses?.find(
        (a) => a.id === clerkUser.primaryEmailAddressId,
      );
      const email =
        primaryAddress?.emailAddress ||
        clerkUser.emailAddresses?.[0]?.emailAddress;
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
    const customTrackers = await briefConfigRepo.findActive(supabase, userId);
    const followedTrackerIds =
      await subscriptionRepo.findSubscribedBriefConfigIds(userId);

    if (customTrackers.length === 0 && followedTrackerIds.length === 0) {
      log.info(
        {
          userId,
          customCount: 0,
          followedCount: 0,
        },
        "user_has_no_active_trackers",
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

    // Batch queries: 2 queries instead of 2N
    const completedDigests = await briefRepo.findCompletedByBriefIdsAndDate(
      allTrackerIds,
      todayDate,
    );
    const trackerIdsWithDigests = completedDigests.map((d) => d.brief_id);
    const trackers = await briefConfigRepo.findByIds(
      supabase,
      trackerIdsWithDigests,
    );
    const trackerMap = new Map(trackers.map((t) => [t.id, t]));

    const digests = completedDigests.map((digest) => {
      const tracker = trackerMap.get(digest.brief_id);
      return tracker ? { tracker, digest } : null;
    });

    const validDigests = digests.filter(
      (
        d,
      ): d is {
        tracker: (typeof trackers)[number];
        digest: (typeof completedDigests)[number];
      } => d !== null,
    );

    if (validDigests.length === 0) {
      log.info(
        {
          userId,
          trackerCount: allTrackerIds.length,
        },
        "no_completed_digests_available",
      );

      return {
        success: false,
        userId,
        message: "No completed digests available for user's trackers",
      };
    }

    // Step 4: Prepare per-watch development data (sort + cap)
    const importanceOrder: Record<string, number> = {
      high: 0,
      medium: 1,
      low: 2,
    };

    const perWatchData = validDigests.map(({ tracker, digest }) => {
      const parsed = DigestContentSchema.safeParse(digest.content);
      const rawDevelopments = parsed.success ? parsed.data.signals : [];

      // Sort high → medium, exclude low
      const sorted = rawDevelopments
        .filter((d) => (d.importance ?? "medium") !== "low")
        .sort((a, b) => {
          const aOrder = importanceOrder[a.importance ?? "medium"] ?? 1;
          const bOrder = importanceOrder[b.importance ?? "medium"] ?? 1;
          return aOrder - bOrder;
        });

      const highImpact = sorted
        .filter((d) => (d.importance ?? "medium") === "high")
        .slice(0, 2);
      const updates = sorted
        .filter((d) => (d.importance ?? "medium") === "medium")
        .slice(0, 2);
      const included = [...highImpact, ...updates];
      const overflowCount = sorted.length - included.length;

      return { tracker, digest, included, overflowCount, sorted };
    });

    // Step 5: Generate share tokens via createBatch
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const expiresAt = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000,
    ).toISOString();

    const shareItems: Array<{
      briefDeliveryId: string;
      signalId: string | null;
      createdBy: string;
      expiresAt: string;
    }> = [];

    for (const { digest, included } of perWatchData) {
      // One token per digest (for watch title link)
      shareItems.push({
        briefDeliveryId: digest.id,
        signalId: null,
        createdBy: userId,
        expiresAt,
      });
      // One token per included development
      for (const dev of included) {
        shareItems.push({
          briefDeliveryId: digest.id,
          signalId: dev.id,
          createdBy: userId,
          expiresAt,
        });
      }
    }

    let shares: Awaited<ReturnType<typeof shareRepo.createBatch>> | null = null;
    try {
      shares = await shareRepo.createBatch(shareItems);
    } catch (shareError) {
      log.error(
        shareError,
        { userId },
        "share_batch_create_failed_falling_back",
      );
      // shares remains null; links will fall back to appUrl/briefs
    }

    // Step 6: Compute TOP LINE (highest-importance development across all watches)
    let topLineSignificance: string | undefined;
    let topHeadlineDev: Signal | undefined;

    for (const { sorted } of perWatchData) {
      if (sorted.length > 0) {
        const candidate = sorted[0];
        if (!topHeadlineDev) {
          topHeadlineDev = candidate;
        } else {
          const candidateOrder =
            importanceOrder[candidate.importance ?? "medium"] ?? 1;
          const currentOrder =
            importanceOrder[topHeadlineDev.importance ?? "medium"] ?? 1;
          if (candidateOrder < currentOrder) {
            topHeadlineDev = candidate;
          }
        }
      }
    }

    if (validDigests.length >= 2 && topHeadlineDev?.significance) {
      topLineSignificance = topHeadlineDev.significance;
    }

    // Step 7: Build subject & preview
    const totalSignalCount = perWatchData.reduce(
      (sum, { sorted }) => sum + sorted.length,
      0,
    );

    const topHeadlineTitle = topHeadlineDev?.title ?? "";
    const subjectBase = `${totalSignalCount} signals — `;
    const remainingChars = Math.max(0, 60 - subjectBase.length);
    const topHeadline =
      remainingChars > 0 ? topHeadlineTitle.slice(0, remainingChars) : "";
    const subject = `${subjectBase}${topHeadline}`;

    const dateFormatted = new Date().toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    // Step 8: Build BriefConfigDelivery[] with share URLs
    const digestsWithTrackers: BriefConfigDelivery[] = perWatchData.map(
      ({ tracker, digest, included, overflowCount }) => {
        const digestShare = shares?.find(
          (s) => s.brief_delivery_id === digest.id && !s.signal_id,
        );
        const trackerShareUrl = digestShare
          ? `${appUrl}/share/${digestShare.share_token}`
          : `${appUrl}/briefs`;

        return {
          trackerTitle: tracker.title,
          trackerShareUrl,
          developments: included.map((dev) => {
            const devShare = shares?.find(
              (s) =>
                s.brief_delivery_id === digest.id && s.signal_id === dev.id,
            );
            return {
              title: dev.title,
              shareUrl: devShare
                ? `${appUrl}/share/${devShare.share_token}`
                : `${appUrl}/briefs`,
              significance:
                dev.significance || (dev.fullSummary?.[0] ?? undefined),
              actionHint: dev.actionHint,
              importance: (dev.importance ?? "medium") as
                | "high"
                | "medium"
                | "low",
              sourceCount: dev.sourceCount,
            };
          }),
          overflowCount,
        };
      },
    );

    // Step 9: Render and send bundled email
    const from = getFromEmail();

    const html = await render(
      DailyBriefEmail({
        digestsWithTrackers,
        topLineSignificance,
        totalSignalCount,
        watchCount: validDigests.length,
        appUrl,
        unsubscribeUrl: `${appUrl}/api/unsubscribe?userId=${userId}&token=${generateUnsubscribeToken(userId)}`,
        dateFormatted,
      }),
    );

    const result = await resend.emails.send({
      from,
      to: userEmail,
      subject,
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
        totalSignalCount,
      },
      "email_sent_via_resend",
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
    captureException(error, { context: "send-daily-user-emails", userId });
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
  sendDailyUserEmailsHandler,
);
