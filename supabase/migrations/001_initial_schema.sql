-- Enable pgcrypto extension for UUID generation
create extension if not exists "pgcrypto";

-- ============================================================================
-- TRACKERS TABLE
-- ============================================================================
-- Stores user-defined news tracking configurations
create table trackers (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid,  -- nullable for now, tighten in M4 when auth is ready
  title text not null,
  description text,
  template_type text not null default 'daily_digest',
  settings jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index for querying user's trackers
create index idx_trackers_owner on trackers(owner_user_id) where owner_user_id is not null;

-- Index for active trackers
create index idx_trackers_active on trackers(is_active) where is_active = true;


-- ============================================================================
-- DIGESTS TABLE
-- ============================================================================
-- Stores generated digest content with idempotency constraint
create table digests (
  id uuid primary key default gen_random_uuid(),
  tracker_id uuid not null references trackers(id) on delete cascade,
  run_date date not null,
  status text not null default 'pending',  -- pending, processing, completed, failed
  content jsonb,  -- structured digest output
  sources jsonb,  -- array of source metadata
  token_usage int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Idempotency: one digest per tracker per day
  constraint uq_digests_tracker_date unique (tracker_id, run_date)
);

-- Index for efficient lookups by tracker and date
create index idx_digests_tracker_date on digests(tracker_id, run_date desc);

-- Index for status-based queries
create index idx_digests_status on digests(status) where status != 'completed';


-- ============================================================================
-- SHARES TABLE
-- ============================================================================
-- Enables public sharing of digests or individual stories
create table shares (
  id uuid primary key default gen_random_uuid(),
  digest_id uuid not null references digests(id) on delete cascade,
  share_token text not null unique,  -- short, URL-safe token
  story_id text,  -- nullable: if set, share is for specific story within digest
  created_by uuid,  -- nullable: track who created the share (future auth)
  expires_at timestamptz,  -- nullable: permanent shares are allowed
  revoked_at timestamptz,  -- nullable: manual revocation
  created_at timestamptz not null default now(),

  -- Ensure share tokens are unique
  constraint uq_shares_token unique (share_token)
);

-- Index for fast token lookups (most common query)
create index idx_shares_token on shares(share_token) where revoked_at is null;

-- Index for cleanup queries (expired/revoked shares)
create index idx_shares_expiry on shares(expires_at) where expires_at is not null and revoked_at is null;


-- ============================================================================
-- UPDATE TRIGGERS
-- ============================================================================
-- Auto-update updated_at timestamps

create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger update_trackers_updated_at
  before update on trackers
  for each row
  execute function update_updated_at_column();

create trigger update_digests_updated_at
  before update on digests
  for each row
  execute function update_updated_at_column();


-- ============================================================================
-- COMMENTS
-- ============================================================================
comment on table trackers is 'User-defined news tracking configurations';
comment on table digests is 'Generated digest content with idempotency constraint per tracker per day';
comment on table shares is 'Public sharing tokens for digests or individual stories';

comment on constraint uq_digests_tracker_date on digests is 'Idempotency: ensures one digest per tracker per day';
comment on constraint uq_shares_token on shares is 'Ensures share tokens are globally unique';
