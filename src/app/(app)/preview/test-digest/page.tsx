import { TestDigestForm } from "@/components/preview/TestDigestForm";

/**
 * Test Digest Preview Page
 *
 * Development-only page for testing OpenAI digest generation with custom
 * models and reasoning strengths. Provides a side-by-side interface for
 * comparing model quality and experimenting with prompt engineering.
 *
 * Route: /preview/test-digest (dev only)
 */
export default function TestDigestPage() {
  return <TestDigestForm />;
}
