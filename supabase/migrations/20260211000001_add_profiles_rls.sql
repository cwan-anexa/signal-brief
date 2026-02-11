-- Add RLS Policies for Profiles Table
-- Allows users to read their own profile
-- Allows the profile creation trigger to insert profiles (SECURITY DEFINER)

-- Enable RLS on profiles table
alter table profiles enable row level security;

-- Policy: Users can read their own profile
create policy "Users can read own profile"
  on profiles
  for select
  using (auth.uid() = user_id);

-- Policy: Users can update their own profile
create policy "Users can update own profile"
  on profiles
  for update
  using (auth.uid() = user_id);

-- Note: INSERT policy not needed for regular users
-- The create_profile_for_new_user() trigger runs with SECURITY DEFINER
-- which bypasses RLS, so it can insert profiles during signup

comment on policy "Users can read own profile" on profiles is 'Allow users to read their own profile data';
comment on policy "Users can update own profile" on profiles is 'Allow users to update their own profile settings';
