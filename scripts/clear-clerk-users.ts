/**
 * Clear Clerk Users Script
 *
 * Deletes all users from the Clerk instance configured in .env.local.
 *
 * Safety:
 *   - Dry-run by default. Pass --confirm to actually delete.
 *   - Refuses to run against a live (production) secret key (sk_live_*).
 *
 * Usage:
 *   pnpm tsx scripts/clear-clerk-users.ts           # dry run — lists users
 *   pnpm tsx scripts/clear-clerk-users.ts --confirm # actually deletes
 */

import * as dotenv from "dotenv";
import * as path from "path";
import { createClerkClient } from "@clerk/backend";

dotenv.config({ path: path.join(process.cwd(), ".env.local") });

const secretKey = process.env.CLERK_SECRET_KEY;

if (!secretKey) {
  console.error("❌ CLERK_SECRET_KEY missing from .env.local");
  process.exit(1);
}

if (secretKey.startsWith("sk_live_")) {
  console.error(
    "❌ Refusing to run: CLERK_SECRET_KEY is a LIVE key (sk_live_*). This script is dev-only.",
  );
  process.exit(1);
}

const confirm = process.argv.includes("--confirm");
const clerk = createClerkClient({ secretKey });

async function main() {
  console.log(
    `🔎 Clerk instance: ${secretKey!.startsWith("sk_test_") ? "TEST/DEV" : "UNKNOWN"}`,
  );
  console.log(`🔎 Mode: ${confirm ? "DELETE" : "DRY RUN"}\n`);

  const PAGE_SIZE = 100;
  let offset = 0;
  let total = 0;
  let deleted = 0;
  let failed = 0;

  while (true) {
    const { data: users, totalCount } = await clerk.users.getUserList({
      limit: PAGE_SIZE,
      offset,
    });

    if (offset === 0) {
      total = totalCount;
      console.log(`📊 Total users in instance: ${total}\n`);
      if (total === 0) {
        console.log("✅ Nothing to do.");
        return;
      }
    }

    if (users.length === 0) break;

    for (const user of users) {
      const email = user.emailAddresses[0]?.emailAddress ?? "(no email)";
      const label = `${user.id}  ${email}`;

      if (!confirm) {
        console.log(`  DRY  ${label}`);
        continue;
      }

      try {
        await clerk.users.deleteUser(user.id);
        deleted++;
        console.log(`  DEL  ${label}`);
      } catch (err) {
        failed++;
        console.error(
          `  ERR  ${label} — ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    // When deleting, the offset stays at 0 because the list shrinks.
    // In dry-run we advance to walk the whole list.
    if (!confirm) {
      offset += users.length;
      if (offset >= total) break;
    }
  }

  console.log("");
  if (confirm) {
    console.log(`✅ Deleted: ${deleted}`);
    if (failed > 0) console.log(`⚠️  Failed:  ${failed}`);
  } else {
    console.log(
      `ℹ️  Dry run complete. Re-run with --confirm to delete all ${total} users.`,
    );
  }
}

main().catch((err) => {
  console.error("❌ Script failed:", err);
  process.exit(1);
});
