# Test Scripts

Utilities for testing and development.

## Digest Generation Testing

### `check-trackers.mjs`

Check available trackers in the database (remote or local Supabase).

```bash
node scripts/check-trackers.mjs
```

**Output:**
- Lists all trackers with their IDs, titles, and active status
- Shows SQL to create a test tracker if none exist
- Provides command to test with existing tracker

**Example:**
```
✅ Found 1 tracker(s):

  📌 AI intelligence on business in BC
     ID: 070036ea-ae8c-4039-96ff-47efe67cfd29
     Active: true

📤 Test with existing tracker:
   node scripts/test-digest-generation.mjs 070036ea-ae8c-4039-96ff-47efe67cfd29 2026-01-31
```

---

### `test-digest-generation.mjs`

Send a `digest/generate.requested` event to Inngest to trigger the digest generation job.

```bash
node scripts/test-digest-generation.mjs [trackerId] [runDate]
```

**Arguments:**
- `trackerId` (optional): UUID of tracker (default: "test-tracker-missing")
- `runDate` (optional): Date in YYYY-MM-DD format (default: today)

**Examples:**

```bash
# Test with invalid tracker (will fail with validation error)
node scripts/test-digest-generation.mjs

# Test with real tracker
node scripts/test-digest-generation.mjs 070036ea-ae8c-4039-96ff-47efe67cfd29 2026-01-31

# Test with real tracker on different date
node scripts/test-digest-generation.mjs 070036ea-ae8c-4039-96ff-47efe67cfd29 2026-02-01
```

**What it does:**
1. Sends event to Inngest dev server
2. Triggers the `generate-digest` function
3. Shows execution flow in terminal running `pnpm dev`

**Expected behaviors:**

**First run (new digest):**
```
1. check-existing    ✓ No digest found
2. load-tracker      ✓ Load configuration
3. generate-content  ✓ Call OpenAI API (~15-30s)
4. save-digest       ✓ Save to database
Result: { success: true, digestId: "..." }
```

**Second run (digest exists):**
```
1. check-existing    ✓ Digest found (status: completed)
Result: { success: true, skipped: true, digestId: "..." }
Execution time: ~200ms (idempotency in action!)
```

**Invalid tracker:**
```
1. check-existing    ✓ Database validation error
Result: DatabaseError (retries 3 times, then fails)
```

---

## Monitoring

While running tests, monitor execution in the terminal running `pnpm dev`:

```bash
# In one terminal
pnpm dev

# In another terminal
node scripts/test-digest-generation.mjs <tracker-id> <date>
```

Look for structured JSON logs:
```json
{
  "ts": "2026-01-31T23:45:38.018Z",
  "level": "info",
  "requestId": "01KGB758V2JGM5F5763SMH235H",
  "method": "INNGEST",
  "path": "digest/generate.requested",
  "function": "generate-digest",
  "trackerId": "070036ea-ae8c-4039-96ff-47efe67cfd29",
  "runDate": "2026-01-31",
  "msg": "digest_generation_job_started"
}
```

You can also use the Inngest Dev Server UI at: http://localhost:3000/api/inngest

---

## Troubleshooting

### "Tracker not found" error
- Check if tracker exists: `node scripts/check-trackers.mjs`
- Create a test tracker using the SQL provided in the output

### "Cannot connect to database"
- Verify Supabase is running: `supabase status`
- Check `.env.local` has correct `NEXT_PUBLIC_SUPABASE_URL`

### "Event sent but no logs appear"
- Ensure dev server is running: `pnpm dev`
- Check Inngest Dev Server: http://localhost:3000/api/inngest
- Verify function is registered (should see "generate-digest" function)

### Using local vs remote Supabase

**Local Supabase** (for testing):
```bash
# Start local Supabase
supabase start

# Update .env.local
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<local anon key>
SUPABASE_SERVICE_ROLE_KEY=<local service role key>
```

**Remote Supabase** (for production-like testing):
```bash
# .env.local should point to your hosted instance
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
# ... other keys
```

---

## Related Files

- **Function implementation**: `src/inngest/functions/generate-digest.ts`
- **Unit tests**: `src/inngest/functions/__tests__/generate-digest.test.ts`
- **Integration test template**: `src/inngest/functions/__tests__/generate-digest.integration.test.ts`
- **API route**: `src/app/api/inngest/route.ts`
