-- Create user_tracker_subscriptions table to track which curated trackers users follow
-- This enables users to subscribe/unsubscribe from curated trackers

create table user_tracker_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tracker_id uuid not null references trackers(id) on delete cascade,
  created_at timestamptz not null default now(),

  -- Prevent duplicate subscriptions
  constraint uq_user_tracker_subscriptions unique (user_id, tracker_id)
);

-- Index for efficient queries of user's followed trackers
create index idx_subscriptions_user on user_tracker_subscriptions(user_id);

-- Index for finding users subscribed to a specific tracker
create index idx_subscriptions_tracker on user_tracker_subscriptions(tracker_id);

comment on table user_tracker_subscriptions is 'Tracks which curated trackers each user has followed via "Follow" button';
comment on column user_tracker_subscriptions.user_id is 'Supabase auth user ID';
comment on column user_tracker_subscriptions.tracker_id is 'Curated tracker ID being followed';
