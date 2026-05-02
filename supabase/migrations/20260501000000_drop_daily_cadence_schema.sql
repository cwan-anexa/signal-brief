-- 1. profiles: drop daily_slots column
ALTER TABLE profiles DROP COLUMN IF EXISTS daily_slots;

-- 2. automation_slots: replace CHECK to remove 'daily'
ALTER TABLE automation_slots
  DROP CONSTRAINT IF EXISTS automation_slots_slot_type_check;
ALTER TABLE automation_slots
  ADD CONSTRAINT automation_slots_slot_type_check
  CHECK (slot_type IN ('weekly'));
COMMENT ON COLUMN automation_slots.slot_type IS 'Weekly automation cadence (v3: weekly-only)';

-- 3. briefs (renamed from trackers): replace CHECK on generation_cadence to remove 'daily'
--    Constraint retains legacy name (trackers_generation_cadence_check) from original CREATE TABLE
ALTER TABLE briefs
  DROP CONSTRAINT IF EXISTS trackers_generation_cadence_check;
ALTER TABLE briefs
  ADD CONSTRAINT briefs_generation_cadence_check
  CHECK (generation_cadence IN ('weekly'));

-- 4. Recreate the legacy index without slot_type predicate (only weekly remains, predicate adds no selectivity)
DROP INDEX IF EXISTS idx_automation_slots_active;
CREATE INDEX IF NOT EXISTS idx_automation_slots_active
  ON automation_slots(is_active) WHERE is_active = true;
