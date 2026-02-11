-- Fix Profile Creation Trigger
-- Ensures trigger is properly created on auth.users table
-- Drops and recreates to fix any issues

-- Drop existing trigger if it exists
drop trigger if exists on_user_created on auth.users;

-- Recreate the trigger on auth.users
create trigger on_user_created
  after insert on auth.users
  for each row
  execute function create_profile_for_new_user();
