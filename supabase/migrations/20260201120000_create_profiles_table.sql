-- Create profiles table for user subscription and email preferences
-- This enables support for different user tiers (free vs pro) and email delivery settings

create table profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,

  -- Subscription tier
  subscription_tier text not null default 'free',
  constraint check_subscription_tier check (subscription_tier in ('free', 'pro')),

  -- Email preferences
  email_delivery_enabled boolean not null default true,

  -- Idempotency: tracks the last date we sent a bundled email to this user
  last_daily_email_sent_date date default null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index for efficient tier-based queries
create index idx_profiles_subscription_tier on profiles(subscription_tier) where subscription_tier = 'pro';

-- Index for email job queries (find users eligible for daily email)
create index idx_profiles_email_eligible on profiles(subscription_tier, email_delivery_enabled, last_daily_email_sent_date)
  where subscription_tier = 'pro' and email_delivery_enabled = true;

-- Auto-update updated_at timestamp
create trigger update_profiles_updated_at
  before update on profiles
  for each row
  execute function update_updated_at_column();

comment on table profiles is 'User subscription tier and email delivery preferences';
comment on column profiles.subscription_tier is 'User subscription level (free, pro)';
comment on column profiles.email_delivery_enabled is 'Whether user wants to receive bundled daily emails';
comment on column profiles.last_daily_email_sent_date is 'Last date we sent a bundled email to this user (for idempotency)';
