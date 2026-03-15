/**
 * Inngest Function: Monthly Credit Reset
 *
 * Triggered by: cron schedule (1st of every month at 00:00 UTC)
 *
 * Flow:
 * 1. get-paid-users: Query profiles for paid tiers (starter, pro, business)
 * 2. Handle empty list: Return early if no paid users
 * 3. reset-credits: Reset credits for each user to monthly allowance
 *
 * Only paid tiers get monthly resets. Free tier uses lifetime credits only.
 *
 * @see https://www.inngest.com/docs/guides/scheduled-functions
 */

import { inngest } from "@/inngest/client";
import { type GetFunctionInput } from "inngest";
import { createServerClient } from "@/lib/supabase/server";
import { resetMonthlyCredits } from "@/lib/db/repositories/credit-repository";
import { createLogger } from "@/lib/logging/logger";
import { captureException } from "@/lib/monitoring/sentry";

export async function creditResetHandler({
  step,
}: GetFunctionInput<typeof inngest>) {
  const requestId = `credit-reset-${new Date().toISOString()}`;

  const log = createLogger({
    requestId,
    method: "INNGEST",
    path: "credit-reset",
  });

  log.info(
    {
      function: "credit-reset",
      scheduledTime: new Date().toISOString(),
    },
    "monthly_credit_reset_started",
  );

  // Step 1: Fetch all paid tier users
  const paidUsers = await step.run("get-paid-users", async () => {
    log.info({}, "fetching_paid_users");

    const supabase = await createServerClient();

    const { data, error } = await supabase
      .from("profiles")
      .select("id, subscription_tier, flex_credits_monthly_allowance")
      .in("subscription_tier", ["starter", "pro", "business"]);

    if (error) {
      log.error(error, {}, "failed_to_fetch_paid_users");
      throw new Error(`Failed to fetch paid users: ${error.message}`);
    }

    log.info(
      {
        usersCount: data?.length || 0,
      },
      "paid_users_fetched",
    );

    return data || [];
  });

  // Step 2: Handle empty list
  if (paidUsers.length === 0) {
    log.info({}, "no_paid_users_found_exiting");

    return {
      success: true,
      reset_count: 0,
      message: "No paid users found",
    };
  }

  // Step 3: Reset credits for each user
  const results = await step.run("reset-credits", async () => {
    const supabase = await createServerClient();
    let successCount = 0;
    let failureCount = 0;

    for (const user of paidUsers) {
      try {
        const success = await resetMonthlyCredits(supabase, user.id);

        if (success) {
          successCount++;
          log.info(
            {
              userId: user.id,
              tier: user.subscription_tier,
              allowance: user.flex_credits_monthly_allowance,
            },
            "user_credits_reset",
          );
        } else {
          failureCount++;
          log.error(
            new Error("Failed to reset user credits"),
            { userId: user.id },
            "failed_to_reset_user_credits",
          );
        }
      } catch (error) {
        failureCount++;
        log.error(error, { userId: user.id }, "error_resetting_user_credits");
        captureException(error, { context: "credit-reset", userId: user.id });
      }
    }

    return { successCount, failureCount };
  });

  log.info(
    {
      totalUsers: paidUsers.length,
      successCount: results.successCount,
      failureCount: results.failureCount,
    },
    "monthly_credit_reset_completed",
  );

  return {
    success: true,
    reset_count: results.successCount,
    failed_count: results.failureCount,
    total_users: paidUsers.length,
  };
}

/**
 * Export the Inngest function
 *
 * Runs on the 1st of every month at 00:00 UTC
 */
export default inngest.createFunction(
  { id: "monthly-credit-reset" },
  { cron: "0 0 1 * *" }, // 1st of month, 00:00 UTC
  creditResetHandler,
);
