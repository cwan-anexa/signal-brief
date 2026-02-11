-- Create Missing Profiles
-- Creates profiles for any existing auth.users that don't have a profile yet
-- This handles users created before the profile creation trigger was added

insert into profiles (
  user_id,
  subscription_tier,
  flex_credits_remaining,
  flex_credits_monthly_allowance,
  daily_slots,
  weekly_slots,
  history_retention_days,
  email_delivery_enabled
)
select
  u.id,
  'free',
  40,  -- 40 lifetime credits for free tier
  0,   -- No monthly credits for free tier
  0,   -- No daily slots for free tier
  0,   -- No weekly slots for free tier
  14,  -- 14 days history for free tier
  false  -- Email delivery requires paid tier
from auth.users u
left join profiles p on p.user_id = u.id
where p.user_id is null;  -- Only insert for users without profiles

comment on table profiles is 'User profiles with subscription tier and feature limits';
