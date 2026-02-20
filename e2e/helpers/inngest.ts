/**
 * Inngest Dev Server Helpers for E2E Tests
 *
 * Utilities for triggering and verifying Inngest background jobs during E2E tests.
 * Requires inngest-cli dev server running: `npx inngest-cli@latest dev`
 */

const INNGEST_DEV_URL = process.env.INNGEST_DEV_URL ?? "http://localhost:8288";
const INNGEST_EVENT_KEY = process.env.INNGEST_EVENT_KEY ?? "test";

/**
 * Trigger an Inngest event via the dev server
 *
 * @param eventName - The Inngest event name (e.g., "app/digest.generate")
 * @param data - Event payload data
 */
export async function triggerInngestEvent(
  eventName: string,
  data: Record<string, unknown>
): Promise<void> {
  const response = await fetch(`${INNGEST_DEV_URL}/e/${INNGEST_EVENT_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: eventName, data }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(
      `Failed to trigger Inngest event "${eventName}": ${response.status} ${error}`
    );
  }
}

/**
 * Wait for an Inngest job to complete by polling the dev server
 *
 * @param runId - The run ID to wait for (from trigger response)
 * @param timeoutMs - Maximum wait time (default: 30s)
 */
export async function waitForInngestJob(
  runId: string,
  timeoutMs: number = 30000
): Promise<void> {
  const startTime = Date.now();

  while (Date.now() - startTime < timeoutMs) {
    try {
      const response = await fetch(`${INNGEST_DEV_URL}/v1/runs/${runId}`);
      if (response.ok) {
        const run = await response.json();
        if (run.status === "Completed") return;
        if (run.status === "Failed") {
          throw new Error(`Inngest job ${runId} failed: ${JSON.stringify(run)}`);
        }
      }
    } catch (_err) {
      // Dev server may not be ready yet, keep polling
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  throw new Error(`Inngest job ${runId} timed out after ${timeoutMs}ms`);
}

/**
 * Check if the Inngest dev server is running
 */
export async function isInngestDevServerRunning(): Promise<boolean> {
  try {
    const response = await fetch(`${INNGEST_DEV_URL}/v0/health`);
    return response.ok;
  } catch {
    return false;
  }
}
