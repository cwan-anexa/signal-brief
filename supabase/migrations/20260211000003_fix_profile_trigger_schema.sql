-- Fix Profile Creation Trigger - Add Schema Prefix
-- The trigger needs to explicitly reference public.profiles

create or replace function create_profile_for_new_user()
returns trigger as $$
begin
  insert into public.profiles (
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
$$ language plpgsql security definer set search_path = public, auth;

comment on function create_profile_for_new_user is 'Auto-creates profile with free tier defaults for new users';
