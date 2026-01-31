import { inngest } from "@/inngest/client";

export default inngest.createFunction(
  { id: "test-hello" },
  { event: "test/hello.world" },
  async ({ event, step }) => {
    await step.run("log-hello", async () => {
      console.log("Hello from Inngest! Event data:", event.data);
      return { message: "Hello world processed" };
    });
  }
);
