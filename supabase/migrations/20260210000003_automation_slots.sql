-- Automation Slots Table
-- Tracks which trackers are assigned to daily/weekly automation slots

create table automation_slots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tracker_id uuid not null references trackers(id) on delete cascade,
  slot_type varchar(10) not null check (slot_type in ('daily', 'weekly')),
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),

  -- Each tracker can only have one slot type (daily OR weekly, not both)
  unique(user_id, tracker_id)
);

create index idx_automation_slots_user_tracker on automation_slots(user_id, tracker_id);
create index idx_automation_slots_active on automation_slots(is_active, slot_type) where is_active = true;
create index idx_automation_slots_user_slot_type on automation_slots(user_id, slot_type) where is_active = true;

-- Auto-update updated_at timestamp
create trigger update_automation_slots_updated_at
  before update on automation_slots
  for each row
  execute function update_updated_at_column();

comment on table automation_slots is 'Tracks which trackers are assigned to daily/weekly automation';
comment on column automation_slots.slot_type is 'Daily or weekly automation cadence';
comment on column automation_slots.is_active is 'Whether automation is currently active for this tracker';
