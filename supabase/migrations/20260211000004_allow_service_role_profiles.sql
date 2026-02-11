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
