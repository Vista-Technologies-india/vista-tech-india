-- Ensure public signups that auto-provision a profile shell via auth.users
-- triggers remain inactive and non-privileged until an Administrator approves
-- their access request or invites them explicitly.
alter table public.profiles
  alter column is_active set default false;

create function vista_crm_private.deactivate_nested_profile_provisioning()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if pg_trigger_depth() > 1 then
    new.is_active := false;
  end if;
  return new;
end;
$$;

revoke all on function vista_crm_private.deactivate_nested_profile_provisioning()
  from public, anon, authenticated;

create trigger crm_require_explicit_profile_activation
  before insert or update of is_active on public.profiles
  for each row execute function vista_crm_private.deactivate_nested_profile_provisioning();
