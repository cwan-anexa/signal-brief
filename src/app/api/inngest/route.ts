import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import helloWorld from "@/inngest/functions/test-hello";
import generateDigest from "@/inngest/functions/generate-digest";
import dailyCron from "@/inngest/functions/daily-cron";
import weeklyCron from "@/inngest/functions/weekly-cron";
import curatedCron from "@/inngest/functions/curated-cron";
import sendDailyUserEmails from "@/inngest/functions/send-daily-user-emails";
import creditReset from "@/inngest/functions/credit-reset";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    helloWorld,
    generateDigest,
    dailyCron,
    weeklyCron,
    curatedCron,
    sendDailyUserEmails,
    creditReset,
  ],
});
