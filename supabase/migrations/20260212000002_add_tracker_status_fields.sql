-- Add tracker status fields for dashboard display
-- These fields are updated by trigger when digest completes

-- Add status columns to trackers table
alter table trackers
  add column last_digest_id uuid references digests(id) on delete set null,
  add column last_digest_generated_at timestamptz,
  add column unread_development_count int default 0,
  add column last_digest_source_count int default 0;

-- Add indexes for performance
create index idx_trackers_last_digest on trackers(last_digest_id) where last_digest_id is not null;
create index idx_trackers_owner_active on trackers(owner_user_id, is_active) where owner_user_id is not null and is_active = true;
create index idx_trackers_curated_active on trackers(is_active) where owner_user_id is null and is_active = true;

-- Create trigger function to update tracker status when digest completes
create or replace function update_tracker_status_on_digest_completion()
returns trigger as $$
declare
  development_count int;
  source_count int;
begin
  -- Only update when status changes to 'completed'
  if new.status = 'completed' and (old.status is null or old.status != 'completed') then
    -- Count developments from digest content
    development_count := coalesce(
      jsonb_array_length(new.content->'developments'),
      0
    );

    -- Count sources
    source_count := coalesce(
      jsonb_array_length(new.sources),
      0
    );

    -- Update tracker with latest digest info
    update trackers
    set
      last_digest_id = new.id,
      last_digest_generated_at = new.updated_at,
      unread_development_count = development_count,
      last_digest_source_count = source_count
    where id = new.tracker_id;
  end if;

  return new;
end;
$$ language plpgsql;

-- Create trigger on digests table
create trigger on_digest_completed_update_tracker_status
  after insert or update on digests
  for each row
  execute function update_tracker_status_on_digest_completion();

-- Backfill existing trackers with latest digest data
-- This will populate status fields for trackers that already have completed digests
with latest_digests as (
  select distinct on (tracker_id)
    tracker_id,
    id as digest_id,
    updated_at,
    jsonb_array_length(content->'developments') as dev_count,
    jsonb_array_length(sources) as src_count
  from digests
  where status = 'completed'
  order by tracker_id, run_date desc, updated_at desc
)
update trackers t
set
  last_digest_id = ld.digest_id,
  last_digest_generated_at = ld.updated_at,
  unread_development_count = coalesce(ld.dev_count, 0),
  last_digest_source_count = coalesce(ld.src_count, 0)
from latest_digests ld
where t.id = ld.tracker_id;

-- Add comments
comment on column trackers.last_digest_id is 'Most recent completed digest for this tracker';
comment on column trackers.last_digest_generated_at is 'Timestamp when last digest was completed';
comment on column trackers.unread_development_count is 'Number of developments in latest digest (for unread badge)';
comment on column trackers.last_digest_source_count is 'Number of sources in latest digest';
