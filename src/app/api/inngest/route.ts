import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import helloWorld from "@/inngest/functions/test-hello";
import generateDigest from "@/inngest/functions/generate-digest";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [helloWorld, generateDigest],
});
