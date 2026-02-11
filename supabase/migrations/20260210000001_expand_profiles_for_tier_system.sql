-- Expand Profiles Table for Full Tier System
-- Adds support for 4-tier system (free, starter, pro, business)
-- with Flex Credits, automation slots, and enhanced settings

-- 1. Update tier constraint to support all 4 tiers
alter table profiles
  drop constraint check_subscription_tier;

alter table profiles
  add constraint check_subscription_tier
  check (subscription_tier in ('free', 'starter', 'pro', 'business'));

-- 2. Add Stripe integration fields
alter table profiles
  add column if not exists stripe_customer_id varchar(255),
  add column if not exists stripe_subscription_id varchar(255);

-- 3. Add Flex Credits fields
alter table profiles
  add column if not exists flex_credits_remaining integer default 40,
  add column if not exists flex_credits_monthly_allowance integer default 0,
  add column if not exists credits_reset_date timestamptz;

-- 4. Add Automation Slots fields
alter table profiles
  add column if not exists daily_slots integer default 0,
  add column if not exists weekly_slots integer default 0;

-- 5. Add Email delivery time preference
alter table profiles
  add column if not exists email_send_time varchar(5) default '07:00';

-- 6. Add History retention setting
alter table profiles
  add column if not exists history_retention_days integer default 14;

-- 7. Create indexes for new fields
create index if not exists idx_profiles_stripe_customer on profiles(stripe_customer_id) where stripe_customer_id is not null;
create index if not exists idx_profiles_credits_reset on profiles(credits_reset_date) where credits_reset_date is not null;

-- 8. Update existing free tier profiles with correct defaults
update profiles
set
  flex_credits_remaining = 40,
  flex_credits_monthly_allowance = 0,
  daily_slots = 0,
  weekly_slots = 0,
  history_retention_days = 14
where subscription_tier = 'free'
  and flex_credits_remaining is null;

-- 9. Update existing pro tier profiles to match starter tier initially
-- (admins can upgrade them to actual pro later)
update profiles
set
  flex_credits_remaining = coalesce(flex_credits_remaining, 300),
  flex_credits_monthly_allowance = 300,
  daily_slots = 1,
  weekly_slots = 4,
  history_retention_days = 90,
  credits_reset_date = (current_date + interval '1 month')::timestamptz
where subscription_tier = 'pro'
  and flex_credits_remaining is null;

comment on column profiles.stripe_customer_id is 'Stripe customer ID for billing';
comment on column profiles.stripe_subscription_id is 'Stripe subscription ID';
comment on column profiles.flex_credits_remaining is 'Current credit balance';
comment on column profiles.flex_credits_monthly_allowance is 'Credits allocated per month (0 for free tier)';
comment on column profiles.credits_reset_date is 'Next monthly credit reset date (null for free tier)';
comment on column profiles.daily_slots is 'Number of daily automation slots';
comment on column profiles.weekly_slots is 'Number of weekly automation slots';
comment on column profiles.email_send_time is 'Preferred time for daily email (HH:MM format)';
comment on column profiles.history_retention_days is 'Number of days to retain digest history';
