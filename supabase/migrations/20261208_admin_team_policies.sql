-- ============================================================================
-- VISTA TECHNOLOGIES — OPTIONAL SAFE VERIFICATION & TEAM INTEGRITY MIGRATION
-- Non-destructive: does NOT drop or replace existing tables or triggers.
-- Run in Supabase Dashboard -> SQL Editor only after reviewing.
-- ============================================================================

-- 1. Prevent duplicate (user_id, role) assignments at the database level
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'user_roles_user_id_role_unique'
  ) THEN
    ALTER TABLE public.user_roles
      ADD CONSTRAINT user_roles_user_id_role_unique UNIQUE (user_id, role);
  END IF;
END $$;

-- 2. Ensure active Admins can read all team profiles & roles via RLS
--    (Additive policies; existing user self-select policies remain intact)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND policyname = 'Admins can view all profiles'
  ) THEN
    CREATE POLICY "Admins can view all profiles"
      ON public.profiles
      FOR SELECT
      TO authenticated
      USING (public.has_role('admin'));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_roles'
      AND policyname = 'Admins can view all user roles'
  ) THEN
    CREATE POLICY "Admins can view all user roles"
      ON public.user_roles
      FOR SELECT
      TO authenticated
      USING (public.has_role('admin'));
  END IF;
END $$;
