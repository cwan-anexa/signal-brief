import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import helloWorld from "@/inngest/functions/test-hello";
import generateBrief from "@/inngest/functions/generate-brief";
import dailyCron from "@/inngest/functions/daily-cron";
import weeklyCron from "@/inngest/functions/weekly-cron";
import curatedCron from "@/inngest/functions/curated-cron";
import sendDailyUserEmails from "@/inngest/functions/send-daily-user-emails";
import creditReset from "@/inngest/functions/credit-reset";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    helloWorld,
    generateBrief,
    dailyCron,
    weeklyCron,
    curatedCron,
    sendDailyUserEmails,
    creditReset,
  ],
});
