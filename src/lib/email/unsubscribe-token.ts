import { createHmac, timingSafeEqual } from "crypto";

const HMAC_SECRET = process.env.CLERK_SECRET_KEY || "fallback-dev-secret";

export function generateUnsubscribeToken(userId: string): string {
  const hmac = createHmac("sha256", HMAC_SECRET);
  hmac.update(userId);
  return hmac.digest("hex");
}

export function verifyUnsubscribeToken(userId: string, token: string): boolean {
  const expected = generateUnsubscribeToken(userId);
  // Use timing-safe comparison to prevent timing attacks
  if (expected.length !== token.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}
