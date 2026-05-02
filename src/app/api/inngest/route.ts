import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import helloWorld from "@/inngest/functions/test-hello";
import generateBrief from "@/inngest/functions/generate-brief";
import weeklyCron from "@/inngest/functions/weekly-cron";
import curatedCron from "@/inngest/functions/curated-cron";
import creditReset from "@/inngest/functions/credit-reset";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [helloWorld, generateBrief, weeklyCron, curatedCron, creditReset],
});
