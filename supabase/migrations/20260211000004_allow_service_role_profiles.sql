-- Allow Service Role to Update Profiles
-- Required for Stripe webhook to provision tiers

-- Policy: Service role can update any profile (for webhooks)
create policy "Service role can update profiles"
  on profiles
  for update
  to service_role
  using (true)
  with check (true);

comment on policy "Service role can update profiles" on profiles is 'Allow service role (webhooks, cron jobs) to update profiles';

-- Policy: Service role can insert profiles (for E2E tests and webhooks)
create policy "Service role can insert profiles"
  on profiles
  for insert
  to service_role
  with check (true);

comment on policy "Service role can insert profiles" on profiles is
  'Allow service role (E2E tests, webhooks) to insert profiles';
