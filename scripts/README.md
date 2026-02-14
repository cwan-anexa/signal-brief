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

## Database Seeding

### `seed-curated-trackers.ts`

Seeds 50 high-quality curated trackers into the database for free-tier users to browse and follow.

```bash
pnpm seed:curated
```

**Prerequisites:**
- `.env.local` file configured with:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `SUPABASE_SECRET_KEY` (service role key with admin access)

**Features:**
- **50 Diverse Trackers**: Covers 10+ categories including Technology, Healthcare, Finance, Climate, Security, Workplace
- **4 Featured Trackers**: Premium trackers shown prominently to all users
- **Idempotent**: Safe to run multiple times - skips existing trackers
- **System-Owned**: Created with `owner_user_id: null` and `is_curated: true`

**Tracker Categories:**

| Category | Count | Examples |
|----------|-------|----------|
| Technology | 12 | AI & ML, Quantum Computing, 5G, Robotics, AR/VR, Web3 |
| Market Intelligence | 10 | SaaS Trends, IPOs, M&A, E-commerce, Real Estate |
| Healthcare | 4 | FDA Approvals, Gene Therapy, Telemedicine, Mental Health |
| Financial Services | 4 | Crypto Regulation, FinTech, ESG Investing, Central Banks |
| Regulation Watch | 5 | Data Privacy, EU Tech Regulation, AI Ethics, Antitrust |
| Workplace | 4 | Remote Work, Tech Layoffs, DEI, Labor Unions |
| Climate | 4 | Clean Energy, Electric Vehicles, Nuclear Energy |
| Security | 2 | Cybersecurity Threats, Security Vulnerabilities |
| Regional Markets | 3 | China Tech Policy, India Digital Economy, LATAM FinTech |
| Other | 2 | Space Industry, Developer Tools |

**Example Output:**
```
🌱 Seeding 50 curated trackers...
✅ Created "AI & Machine Learning" (a1b2c3d4-...)
✅ Created "Climate Tech & Clean Energy" (e5f6g7h8-...)
⏭️  Skipping "SaaS Market Trends" (already exists)
...
🎉 Seeding complete!
```

---

### `generate-curated-digests.ts`

Generates digests for all active curated trackers by directly calling generation functions (bypasses HTTP API).

```bash
pnpm generate:curated-digests
```

**Prerequisites:**
- `.env.local` file configured with:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `SUPABASE_SECRET_KEY` (service role key with admin access)
  - `OPENAI_API_KEY` (for AI digest generation)

**What it does:**
1. Fetches all active curated trackers from database
2. Directly calls `generateDigest()` function for each tracker (no HTTP API!)
3. Generates digests using OpenAI API with service role credentials

**Features:**
- **Server-Side Only**: Uses service role credentials, bypasses authentication
- **Sequential Processing**: Runs trackers one at a time to respect rate limits
- **Idempotent**: Checks for existing digests and skips if already completed
- **Today's Date**: Uses current date as `runDate` for digest generation

**Timeline:**
- Each digest: ~15-30 seconds (OpenAI API call)
- Total time: ~25-42 minutes for all 50 trackers (sequential with 1s delay)

**Example Output:**
```
🔍 Fetching curated trackers...

📊 Found 50 curated trackers

📅 Generating digests for: 2026-02-13

🚀 Starting digest generation...

[1/50]
   🔄 AI & Machine Learning - generating...
   ✅ AI & Machine Learning - completed

[2/50]
   ⏭️  Climate Tech & Clean Energy - digest already exists

[3/50]
   🔄 SaaS Market Trends - generating...
   ✅ SaaS Market Trends - completed

...

========================================================
📊 Summary
========================================================
✅ Completed: 45
⏭️  Skipped:   5
❌ Failed:    0
⏱️  Duration:  38m 24s
========================================================
```

**Verify Completion:**
```sql
-- Check completed digests
SELECT COUNT(*) FROM digests
WHERE run_date = '2026-02-13' AND status = 'completed';

-- Check for failures
SELECT tracker_id, error_message FROM digests
WHERE run_date = '2026-02-13' AND status = 'failed';
```

---

## Related Files

- **Function implementation**: `src/inngest/functions/generate-digest.ts`
- **Unit tests**: `src/inngest/functions/__tests__/generate-digest.test.ts`
- **Integration test template**: `src/inngest/functions/__tests__/generate-digest.integration.test.ts`
- **API route**: `src/app/api/inngest/route.ts`
