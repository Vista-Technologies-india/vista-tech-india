-- The team-management Edge Function validates the caller, then uses service_role
-- for the directory and Admin-only membership changes. BYPASSRLS still requires
-- SQL privileges. Grant only the columns and operations this function uses.

grant select (id, email, full_name, is_active, created_at, updated_at),
      insert (id, email, full_name, is_active, updated_at),
      update (id, email, full_name, is_active, updated_at)
  on public.profiles to service_role;

-- Profile upserts merge every supplied column, including the conflict key id.
-- Role row identifiers and timestamps are not needed by the function.
grant select (user_id, role),
      insert (user_id, role, assigned_by),
      delete
  on public.user_roles to service_role;

