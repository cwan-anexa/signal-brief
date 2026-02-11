-- Curated Trackers Schema
-- Adds support for system-owned curated trackers that users can browse and clone

-- 1. Add curated tracker fields to existing trackers table
alter table trackers
  add column if not exists is_curated boolean default false,
  add column if not exists generation_cadence varchar(10) check (generation_cadence in ('daily', 'weekly')),
  add column if not exists is_featured boolean default false,
  add column if not exists template_category varchar(50),
  add column if not exists template_outcome text;

-- 2. Make owner_user_id nullable to support system-owned curated trackers
-- (Already nullable from initial schema, just documenting the intent)
comment on column trackers.owner_user_id is 'User who owns the tracker (null for system-owned curated trackers)';

-- 3. Create index for curated trackers
create index if not exists idx_trackers_curated on trackers(is_curated, is_featured) where is_curated = true;
create index if not exists idx_trackers_template_category on trackers(template_category) where is_curated = true;

-- 4. User follows/subscriptions of curated trackers
create table user_tracker_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tracker_id uuid not null references trackers(id) on delete cascade,
  created_at timestamptz default now(),

  -- User can only follow a curated tracker once
  unique(user_id, tracker_id)
);

create index idx_user_tracker_subscriptions_user on user_tracker_subscriptions(user_id);
create index idx_user_tracker_subscriptions_tracker on user_tracker_subscriptions(tracker_id);

-- 5. Track clones from curated trackers
create table user_tracker_clones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cloned_from_curated_tracker_id uuid not null references trackers(id),
  user_tracker_id uuid not null references trackers(id) on delete cascade,
  created_at timestamptz default now()
);

create index idx_user_tracker_clones_user on user_tracker_clones(user_id);
create index idx_user_tracker_clones_curated on user_tracker_clones(cloned_from_curated_tracker_id);

comment on table user_tracker_subscriptions is 'Users following curated trackers for easy access';
comment on table user_tracker_clones is 'Audit trail of trackers cloned from curated templates';
comment on column trackers.is_curated is 'System-owned curated tracker available to all users';
comment on column trackers.generation_cadence is 'How often system generates digests for curated tracker';
comment on column trackers.is_featured is 'Featured trackers shown prominently in Explore page';
comment on column trackers.template_category is 'Category for template library organization';
comment on column trackers.template_outcome is 'User-facing description of what this tracker helps achieve';
