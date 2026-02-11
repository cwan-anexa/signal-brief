-- Profile Creation Trigger
-- Auto-creates profile with free tier defaults when new user signs up via Supabase Auth

create or replace function create_profile_for_new_user()
returns trigger as $$
begin
  insert into profiles (
    user_id,
    subscription_tier,
    flex_credits_remaining,
    flex_credits_monthly_allowance,
    daily_slots,
    weekly_slots,
    history_retention_days,
    email_delivery_enabled
  ) values (
    new.id,
    'free',
    40,  -- 40 lifetime credits for free tier
    0,   -- No monthly credits for free tier
    0,   -- No daily slots for free tier
    0,   -- No weekly slots for free tier
    14,  -- 14 days history for free tier
    false  -- Email delivery requires paid tier
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger fires after new user is created in auth.users
create trigger on_user_created
  after insert on auth.users
  for each row
  execute function create_profile_for_new_user();

comment on function create_profile_for_new_user is 'Auto-creates profile with free tier defaults for new users';
