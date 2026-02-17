# Inngest Dev Server Testing Playbook

## Context

This playbook walks you through manually testing all Inngest-powered features using the Inngest Dev Server UI at `http://localhost:8288`. The app has 7 registered functions: 3 cron fan-out orchestrators, 1 digest generation worker, 1 email sender, 1 credit reset, and 1 smoke test.

---

## Prerequisites

### Terminal Setup (3 terminals)

```bash
# Terminal 1 — Next.js dev server
pnpm dev

# Terminal 2 — Inngest Dev Server
npx inngest-cli@latest dev

# Terminal 3 — (optional) Stripe webhook listener for payment-related testing
pnpm stripe:listen
```

### Environment Variables

Ensure `.env.local` has:
- `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_SECRET_KEY` — DB access for all functions
- `OPENAI_API_KEY` — digest generation (generate-digest)
- `RESEND_API_KEY` / `RESEND_FROM` / `NEXT_PUBLIC_APP_URL` — email delivery (send-daily-user-emails)

### Verify Function Registration

1. Open **http://localhost:8288**
2. Go to **Functions** tab
3. Confirm all 7 functions are listed:
   - `test-hello`
   - `generate-digest`
   - `daily-cron`
   - `weekly-cron`
   - `curated-trackers-weekly-generation`
   - `send-daily-user-emails`
   - `monthly-credit-reset`

If functions are missing, check that `pnpm dev` is running and the API route at `/api/inngest` is accessible.

---

## Test 1: Smoke Test (`test-hello`)

**Purpose:** Verify Inngest <-> Next.js connectivity is working.

1. In Inngest UI → **Send Event**
2. Event name: `test/hello.world`
3. Payload:
   ```json
   {
     "data": { "message": "manual test" }
   }
   ```
4. Click **Send**
5. **Verify:** Go to Functions → `test-hello` → see a completed run with console output

---

## Test 2: Digest Generation (`generate-digest`)

**Purpose:** Test the core AI digest generation worker.

### 2a. Happy Path — Generate a new digest

1. Pick a valid tracker ID from your database:
   ```sql
   SELECT id, name, is_active FROM trackers WHERE is_active = true LIMIT 5;
   ```
2. Send event:
   ```json
   {
     "name": "digest/generate.requested",
     "data": {
       "trackerId": "<your-tracker-id>",
       "runDate": "2026-02-17"
     }
   }
   ```
3. **Verify:**
   - Function completes with 3 retries configured
   - Check `digests` table for a new row with matching `tracker_id` and `run_date`
   - Run takes ~10-30s depending on OpenAI response time

### 2b. Cache Hit — Idempotency check

1. Send the **exact same event** again (same trackerId + runDate)
2. **Verify:** Function completes quickly (~1s), returns cached digest, no new DB row created

### 2c. Error Cases

| Scenario | Payload | Expected |
|---|---|---|
| Tracker not found | `trackerId: "non-existent-id"` | `NonRetriableError` — no retry |
| Inactive tracker | Use an inactive tracker ID | `NonRetriableError` — no retry |

---

## Test 3: Daily Cron Fan-Out (`daily-cron`)

**Purpose:** Test the 6 AM daily orchestrator that fans out digest generation events.

### Setup
Ensure you have at least 1 active daily automation slot:
```sql
SELECT s.id, s.tracker_id, s.cadence, t.name, t.is_active
FROM automation_slots s
JOIN trackers t ON s.tracker_id = t.id
WHERE s.cadence = 'daily' AND t.is_active = true;
```

### Trigger
In Inngest UI → Functions → `daily-cron` → click **Invoke** (triggers the cron manually)

### Verify
1. The function run shows 2 steps completed:
   - `get-daily-slots` — fetched active daily slots
   - `trigger-generations` — sent fan-out events
2. Check **Events** tab for `digest/generate.requested` events (one per active daily slot)
3. Each fan-out event triggers a separate `generate-digest` function run
4. **If no active daily slots:** Function completes with empty array, no events sent

---

## Test 4: Weekly Cron Fan-Out (`weekly-cron`)

**Purpose:** Same pattern as daily-cron but for weekly automation slots.

### Setup
```sql
SELECT s.id, s.tracker_id, s.cadence, t.name, t.is_active
FROM automation_slots s
JOIN trackers t ON s.tracker_id = t.id
WHERE s.cadence = 'weekly' AND t.is_active = true;
```

### Trigger
Functions → `weekly-cron` → **Invoke**

### Verify
- Steps: `get-weekly-slots` → `trigger-generations`
- Fan-out events sent for each active weekly slot
- Downstream `generate-digest` runs triggered

---

## Test 5: Curated Trackers Generation (`curated-trackers-weekly-generation`)

**Purpose:** Test the system-managed curated tracker digest generation.

### Setup
```sql
SELECT id, name, is_active, generation_cadence
FROM trackers
WHERE is_curated = true AND generation_cadence = 'weekly' AND is_active = true;
```

### Trigger
Functions → `curated-trackers-weekly-generation` → **Invoke**

### Verify
- Steps: `get-curated-trackers` → `trigger-generations`
- Fan-out events sent for each active curated tracker
- Note: This queries `trackers` directly (not `automation_slots`) since curated trackers are system-managed

---

## Test 6: Daily Email Delivery (`send-daily-user-emails`)

**Purpose:** Test the 7 AM bundled email sender for Pro users.

### Setup
You need at least 1 Pro user with `email_delivery_enabled = true` and digests generated today:

```sql
-- Check eligible users
SELECT p.id, p.subscription_tier, p.email_delivery_enabled, p.last_daily_email_sent_date
FROM profiles p
WHERE p.subscription_tier = 'pro'
  AND p.email_delivery_enabled = true;

-- Reset last_daily_email_sent_date to allow re-testing
UPDATE profiles
SET last_daily_email_sent_date = NULL
WHERE id = '<your-user-id>';
```

Also ensure digests exist for today:
```sql
SELECT d.id, d.tracker_id, d.run_date, t.name
FROM digests d
JOIN trackers t ON d.tracker_id = t.id
WHERE d.run_date = CURRENT_DATE;
```

If no digests exist, run Test 3 (daily-cron) first to generate them.

### Trigger
Functions → `send-daily-user-emails` → **Invoke**

### Verify
1. Steps complete: `find-eligible-users` → `send-emails-for-users` → `mark-emails-sent`
2. Check email inbox (or Resend dashboard) for the bundled digest email
3. Verify `last_daily_email_sent_date` updated in `profiles` table
4. **Idempotency:** Invoke again — should find 0 eligible users (already emailed today)

### Troubleshooting
- **No eligible users:** Check `subscription_tier = 'pro'` and `email_delivery_enabled = true`
- **No digests in email:** Digests must exist for today's date (`run_date = CURRENT_DATE`)
- **Resend errors:** Check `RESEND_API_KEY` and `RESEND_FROM` env vars

---

## Test 7: Monthly Credit Reset (`monthly-credit-reset`)

**Purpose:** Test the 1st-of-month flex credit reset for paid users.

### Setup
```sql
-- Check paid users and their current credits
SELECT id, subscription_tier, flex_credits_remaining, flex_credits_monthly_allowance
FROM profiles
WHERE subscription_tier IN ('starter', 'pro', 'business');
```

### Trigger
Functions → `monthly-credit-reset` → **Invoke**

### Verify
1. Steps: `get-paid-users` → `reset-credits` (loops per user)
2. Check `flex_credits_remaining` reset to `flex_credits_monthly_allowance` for each paid user
3. Free tier users should be untouched

---

## Full End-to-End Scenario

To test the complete daily flow as it runs in production:

1. **Ensure setup:** Active daily trackers, Pro user with email enabled
2. **Trigger `daily-cron`** → generates `digest/generate.requested` events
3. **Wait for `generate-digest` runs** to complete (watch in Functions tab)
4. **Reset `last_daily_email_sent_date`** if needed (see Test 6 setup)
5. **Trigger `send-daily-user-emails`** → bundles and sends email
6. **Check inbox** for the bundled daily digest email

This mirrors the production flow: 6 AM cron → digest generation → 7 AM email delivery.

---

## Tips & Troubleshooting

| Issue | Fix |
|---|---|
| Functions not showing in UI | Restart `pnpm dev`, ensure `/api/inngest` returns 200 |
| "No functions found" error | Check that `serve()` in `route.ts` includes all functions |
| Digest generation slow | Normal — OpenAI calls take 10-30s |
| Cron not auto-triggering | Inngest dev server simulates crons but may not auto-fire; use **Invoke** button |
| Email not received | Check Resend dashboard, verify env vars, check spam folder |
| `NonRetriableError` on generate | Tracker is inactive, missing, or has no description — check DB |
| Function stuck "Running" | Check Next.js terminal for errors; function may have thrown unhandled exception |

### Useful Inngest Dev Server Features

- **Function detail view:** Click any function → see all runs, step-by-step execution, timing
- **Event history:** Events tab shows all events sent (including fan-out events from crons)
- **Replay:** Re-run any failed function run with the same payload
- **Step inspection:** Click into a run to see each step's input/output and timing
- **Cron tab:** See registered cron schedules and manually trigger them
