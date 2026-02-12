-- Disable the unreliable database trigger
-- Profile creation moved to application layer (/api/auth/signup) for guaranteed atomicity
-- Migration created: 2026-02-12
-- Reason: Database triggers execute asynchronously after auth.users INSERT, causing race conditions
-- where the app redirects before profile creation completes

-- Drop the trigger
DROP TRIGGER IF EXISTS on_user_created ON auth.users;

-- Rename function to mark as deprecated (keep for historical reference)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc WHERE proname = 'create_profile_for_new_user'
  ) THEN
    ALTER FUNCTION create_profile_for_new_user()
      RENAME TO create_profile_for_new_user_DEPRECATED;
  END IF;
END $$;

-- Add comment explaining the deprecation
COMMENT ON FUNCTION create_profile_for_new_user_DEPRECATED() IS
  'DEPRECATED: Profile trigger was unreliable due to async execution.
   Profile creation now handled atomically in /api/auth/signup endpoint.
   See migration 20260212000001 for details.

   Historical context:
   - This function was used by a trigger on auth.users INSERT
   - Trigger fired asynchronously after Supabase auth API returned success
   - Caused race conditions where app redirected before profile existed
   - RLS policies blocked reads until profile creation completed
   - Resulted in flaky tests and potential production issues

   New pattern:
   - POST /api/auth/signup uses service role to create user + profile atomically
   - Profile existence guaranteed before auth completes
   - No waits, retries, or race conditions needed';
