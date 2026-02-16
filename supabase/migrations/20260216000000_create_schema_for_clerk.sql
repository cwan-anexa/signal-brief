-- =====================================================================
-- Fresh Database Schema for Clerk Authentication
-- =====================================================================
-- This migration creates a complete schema using Clerk user IDs (TEXT)
-- instead of Supabase Auth UUIDs.
--
-- Key differences from Supabase Auth:
-- - user_id columns are TEXT (e.g., "user_2abc123xyz") not UUID
-- - RLS policies use (auth.jwt()->>'sub') to extract Clerk user ID
-- - No foreign keys to auth.users (Clerk users aren't in Supabase)
-- - JWT issued by Clerk contains 'sub' claim with user ID
-- =====================================================================

-- =====================================================================
-- TABLES
-- =====================================================================

-- ---------------------------------------------------------------------
-- profiles: Main user data (created by Clerk webhook on user.created)
-- ---------------------------------------------------------------------
create table profiles (
  id uuid primary key default gen_random_uuid(),
  user_id text not null unique, -- Clerk user ID (e.g., "user_2abc123xyz")

  -- Subscription tier management
  subscription_tier text not null default 'free',
  constraint check_subscription_tier check (subscription_tier in ('free', 'starter', 'pro', 'business')),

  -- Stripe integration
  stripe_customer_id varchar(255),
  stripe_subscription_id varchar(255),

  -- Flex Credits system
  flex_credits_remaining integer default 40,
  flex_credits_monthly_allowance integer default 0,
  credits_reset_date timestamptz,

  -- Automation Slots (tier-based limits)
  daily_slots integer default 0,
  weekly_slots integer default 0,

  -- Email delivery preferences
  email_delivery_enabled boolean not null default false,
  email_send_time varchar(5) default '07:00',
  last_daily_email_sent_date date default null,

  -- Onboarding & user context
  has_completed_onboarding boolean not null default false,
  first_brief_used boolean not null default false,
  industry text,
  role text,
  company_size text,
  primary_market text,

  -- Settings
  history_retention_days integer default 14,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for profiles
create unique index idx_profiles_user_id on profiles(user_id);
create index idx_profiles_stripe_customer on profiles(stripe_customer_id) where stripe_customer_id is not null;

-- ---------------------------------------------------------------------
-- trackers: User-created and anonymous tracker configurations
-- ---------------------------------------------------------------------
create table trackers (
  id uuid primary key default gen_random_uuid(),
  owner_user_id text, -- Clerk user ID (NULL for anonymous trackers)
  anon_session_id text, -- For anonymous users (before signup)

  -- Tracker configuration
  title text not null,
  description text not null,
  template_type text not null default 'custom',
  settings jsonb default '{}',
  is_active boolean default true,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Constraint: must have either owner_user_id or anon_session_id
  constraint check_tracker_ownership check (
    (owner_user_id is not null and anon_session_id is null) or
    (owner_user_id is null and anon_session_id is not null)
  )
);

-- Indexes for trackers
create index idx_trackers_owner_user on trackers(owner_user_id) where owner_user_id is not null;
create index idx_trackers_anon_session on trackers(anon_session_id) where anon_session_id is not null;
create index idx_trackers_active on trackers(is_active) where is_active = true;

-- ---------------------------------------------------------------------
-- digests: Generated AI briefings for trackers
-- ---------------------------------------------------------------------
create table digests (
  id uuid primary key default gen_random_uuid(),
  tracker_id uuid not null references trackers(id) on delete cascade,

  -- Digest content and metadata
  run_date date not null default current_date,
  digest_data jsonb not null default '{}',
  source_count integer default 0,
  story_count integer default 0,

  -- Email tracking
  email_sent_at timestamptz,

  -- AI generation metadata
  model_used text,
  generation_time_ms integer,

  created_at timestamptz not null default now(),

  -- One digest per tracker per day
  constraint unique_tracker_run_date unique (tracker_id, run_date)
);

-- Indexes for digests
create index idx_digests_tracker_date on digests(tracker_id, run_date desc);
create index idx_digests_run_date on digests(run_date desc);
create index idx_digests_email_sent on digests(email_sent_at) where email_sent_at is not null;

-- ---------------------------------------------------------------------
-- shares: Public sharing tokens for digests
-- ---------------------------------------------------------------------
create table shares (
  id uuid primary key default gen_random_uuid(),
  digest_id uuid not null references digests(id) on delete cascade,
  share_token text not null unique,

  created_at timestamptz not null default now(),
  expires_at timestamptz
);

-- Indexes for shares
create unique index idx_shares_token on shares(share_token);
create index idx_shares_digest on shares(digest_id);

-- ---------------------------------------------------------------------
-- curated_trackers: Pre-built tracker templates (admin-managed)
-- ---------------------------------------------------------------------
create table curated_trackers (
  id uuid primary key default gen_random_uuid(),

  -- Template metadata
  title text not null,
  description text not null,
  category text not null,
  settings jsonb default '{}',

  -- Display settings
  is_featured boolean default false,
  display_order integer default 0,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for curated_trackers
create index idx_curated_trackers_category on curated_trackers(category);
create index idx_curated_trackers_featured on curated_trackers(is_featured) where is_featured = true;
create index idx_curated_trackers_display on curated_trackers(display_order);

-- ---------------------------------------------------------------------
-- user_tracker_subscriptions: Users following curated trackers
-- ---------------------------------------------------------------------
create table user_tracker_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null, -- Clerk user ID
  curated_tracker_id uuid not null references curated_trackers(id) on delete cascade,

  created_at timestamptz not null default now(),

  constraint unique_user_curated_tracker unique (user_id, curated_tracker_id)
);

-- Indexes for user_tracker_subscriptions
create index idx_subscriptions_user on user_tracker_subscriptions(user_id);
create index idx_subscriptions_curated on user_tracker_subscriptions(curated_tracker_id);

-- ---------------------------------------------------------------------
-- credit_transactions: Flex credit usage history
-- ---------------------------------------------------------------------
create table credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null, -- Clerk user ID

  -- Transaction details
  amount integer not null, -- Positive for credit, negative for debit
  balance_after integer not null,
  transaction_type text not null, -- 'monthly_grant', 'brief_generation', 'tier_upgrade', etc.
  description text,

  created_at timestamptz not null default now()
);

-- Indexes for credit_transactions
create index idx_credit_transactions_user on credit_transactions(user_id, created_at desc);

-- ---------------------------------------------------------------------
-- automation_slots: Scheduled digest generation slots
-- ---------------------------------------------------------------------
create table automation_slots (
  id uuid primary key default gen_random_uuid(),
  user_id text not null, -- Clerk user ID
  tracker_id uuid not null references trackers(id) on delete cascade,

  slot_type text not null, -- 'daily' or 'weekly'
  is_active boolean default true,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint check_slot_type check (slot_type in ('daily', 'weekly')),
  constraint unique_user_tracker_slot unique (user_id, tracker_id)
);

-- Indexes for automation_slots
create index idx_automation_slots_user on automation_slots(user_id);
create index idx_automation_slots_active on automation_slots(is_active, slot_type) where is_active = true;

-- =====================================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================================

-- Enable RLS on all tables
alter table profiles enable row level security;
alter table trackers enable row level security;
alter table digests enable row level security;
alter table shares enable row level security;
alter table curated_trackers enable row level security;
alter table user_tracker_subscriptions enable row level security;
alter table credit_transactions enable row level security;
alter table automation_slots enable row level security;

-- ---------------------------------------------------------------------
-- RLS Policies: profiles
-- ---------------------------------------------------------------------
create policy "Users can read their own profile"
  on profiles for select
  to authenticated
  using ((auth.jwt()->>'sub') = user_id);

create policy "Users can create their own profile"
  on profiles for insert
  to authenticated
  with check ((auth.jwt()->>'sub') = user_id);

create policy "Users can update their own profile"
  on profiles for update
  to authenticated
  using ((auth.jwt()->>'sub') = user_id)
  with check ((auth.jwt()->>'sub') = user_id);

-- ---------------------------------------------------------------------
-- RLS Policies: trackers
-- ---------------------------------------------------------------------
create policy "Users can view their own trackers"
  on trackers for select
  to authenticated
  using ((auth.jwt()->>'sub') = owner_user_id);

create policy "Users can create trackers"
  on trackers for insert
  to authenticated
  with check ((auth.jwt()->>'sub') = owner_user_id);

create policy "Users can update their own trackers"
  on trackers for update
  to authenticated
  using ((auth.jwt()->>'sub') = owner_user_id)
  with check ((auth.jwt()->>'sub') = owner_user_id);

create policy "Users can delete their own trackers"
  on trackers for delete
  to authenticated
  using ((auth.jwt()->>'sub') = owner_user_id);

-- Anonymous users can view/create/update/delete their own trackers (via anon_session_id)
-- Note: This requires custom logic in the application layer to validate anon_session_id
-- RLS alone cannot verify session ownership without authentication

-- ---------------------------------------------------------------------
-- RLS Policies: digests
-- ---------------------------------------------------------------------
create policy "Users can view digests for their trackers"
  on digests for select
  to authenticated
  using (
    exists (
      select 1 from trackers
      where trackers.id = digests.tracker_id
        and trackers.owner_user_id = (auth.jwt()->>'sub')
    )
  );

-- ---------------------------------------------------------------------
-- RLS Policies: shares
-- ---------------------------------------------------------------------
create policy "Anyone can view shares by token (public sharing)"
  on shares for select
  to authenticated, anon
  using (true);

create policy "Authenticated users can create shares for their digests"
  on shares for insert
  to authenticated
  with check (
    exists (
      select 1 from digests
      join trackers on trackers.id = digests.tracker_id
      where digests.id = shares.digest_id
        and trackers.owner_user_id = (auth.jwt()->>'sub')
    )
  );

-- ---------------------------------------------------------------------
-- RLS Policies: curated_trackers
-- ---------------------------------------------------------------------
create policy "Anyone can view curated trackers (public catalog)"
  on curated_trackers for select
  to authenticated, anon
  using (true);

-- ---------------------------------------------------------------------
-- RLS Policies: user_tracker_subscriptions
-- ---------------------------------------------------------------------
create policy "Users can view their own subscriptions"
  on user_tracker_subscriptions for select
  to authenticated
  using ((auth.jwt()->>'sub') = user_id);

create policy "Users can create subscriptions"
  on user_tracker_subscriptions for insert
  to authenticated
  with check ((auth.jwt()->>'sub') = user_id);

create policy "Users can remove their own subscriptions"
  on user_tracker_subscriptions for delete
  to authenticated
  using ((auth.jwt()->>'sub') = user_id);

-- ---------------------------------------------------------------------
-- RLS Policies: credit_transactions
-- ---------------------------------------------------------------------
create policy "Users can view their own credit transactions"
  on credit_transactions for select
  to authenticated
  using ((auth.jwt()->>'sub') = user_id);

-- Note: INSERT/UPDATE/DELETE for credit_transactions should be handled
-- by service role key only (backend logic), not by users directly

-- ---------------------------------------------------------------------
-- RLS Policies: automation_slots
-- ---------------------------------------------------------------------
create policy "Users can view their own automation slots"
  on automation_slots for select
  to authenticated
  using ((auth.jwt()->>'sub') = user_id);

create policy "Users can create automation slots"
  on automation_slots for insert
  to authenticated
  with check ((auth.jwt()->>'sub') = user_id);

create policy "Users can update their own automation slots"
  on automation_slots for update
  to authenticated
  using ((auth.jwt()->>'sub') = user_id)
  with check ((auth.jwt()->>'sub') = user_id);

create policy "Users can delete their own automation slots"
  on automation_slots for delete
  to authenticated
  using ((auth.jwt()->>'sub') = user_id);

-- =====================================================================
-- TRIGGERS
-- =====================================================================

-- Auto-update updated_at timestamp on row modification
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Apply updated_at trigger to tables that have the column
create trigger update_profiles_updated_at
  before update on profiles
  for each row
  execute function update_updated_at_column();

create trigger update_trackers_updated_at
  before update on trackers
  for each row
  execute function update_updated_at_column();

create trigger update_curated_trackers_updated_at
  before update on curated_trackers
  for each row
  execute function update_updated_at_column();

create trigger update_automation_slots_updated_at
  before update on automation_slots
  for each row
  execute function update_updated_at_column();

-- =====================================================================
-- COMMENTS
-- =====================================================================

comment on table profiles is 'User profiles created by Clerk webhook. Uses Clerk user_id (TEXT) as primary identifier.';
comment on table trackers is 'User-created and anonymous tracker configurations. owner_user_id stores Clerk user ID.';
comment on table digests is 'AI-generated briefings for trackers. One digest per tracker per day.';
comment on table shares is 'Public sharing tokens for digests with optional expiration.';
comment on table curated_trackers is 'Pre-built tracker templates managed by admins. No user ownership.';
comment on table user_tracker_subscriptions is 'Users following curated trackers. user_id is Clerk user ID.';
comment on table credit_transactions is 'Flex credit usage history. user_id is Clerk user ID.';
comment on table automation_slots is 'Scheduled digest generation slots (daily/weekly). user_id is Clerk user ID.';

comment on column profiles.user_id is 'Clerk user ID (e.g., "user_2abc123xyz"). Extracted from JWT via (auth.jwt()->>''sub'')';
comment on column trackers.owner_user_id is 'Clerk user ID. NULL for anonymous trackers.';
comment on column trackers.anon_session_id is 'Session ID for anonymous users before signup.';
