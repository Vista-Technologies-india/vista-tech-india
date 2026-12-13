
-- Account creation can provision a profile shell. Team onboarding must grant
-- roles explicitly through the admin invite or review flows.
create function vista_crm_private.skip_nested_role_provisioning()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  if pg_trigger_depth() > 1 then
    return null;
  end if;
  return new;
end;
$$;

revoke all on function vista_crm_private.skip_nested_role_provisioning() from public, anon, authenticated;
create trigger crm_require_explicit_role_grant
before insert or update of user_id, role on public.user_roles
for each row execute function vista_crm_private.skip_nested_role_provisioning();

create table public.team_access_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  email text not null check (char_length(email) between 3 and 254),
  full_name text not null check (char_length(full_name) between 1 and 120),
  avatar_url text check (
    char_length(avatar_url) <= 2048 and avatar_url ~ '^https://lh[0-9]+\.googleusercontent\.com/'
  ),
  requested_role text not null default 'editor' check (requested_role = 'editor'),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  review_note text not null default '' check (char_length(review_note) <= 1000),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (reviewed_by is null or reviewed_by <> user_id),
  check (
    (status = 'pending' and reviewed_by is null and reviewed_at is null and review_note = '')
    or (status in ('approved', 'rejected') and reviewed_at is not null)
  )
);

create index team_access_requests_queue_idx
  on public.team_access_requests (status, created_at desc, id desc);
create index team_access_requests_reviewer_idx on public.team_access_requests (reviewed_by);

create trigger team_access_requests_updated_at before update on public.team_access_requests
for each row execute function vista_crm_private.touch_updated_at();

alter table public.team_access_requests enable row level security;
revoke all on public.team_access_requests from public, anon, authenticated;
grant select on public.team_access_requests to authenticated;
create policy team_access_requests_owner_or_admin_read on public.team_access_requests
for select to authenticated
using (user_id = (select auth.uid()) or (select vista_crm_private.has_role('admin')));

-- Provider identity claims come from Auth, while user metadata and RPC
-- arguments cannot supply an account identity or a requested role.
create function vista_crm_private.google_editor_identity(_id uuid)
returns table (email text, full_name text, avatar_url text)
language sql stable
set search_path = ''
as $$
  select
    u.email::text,
    left(coalesce(
      nullif(btrim(i.identity_data ->> 'full_name'), ''),
      nullif(btrim(i.identity_data ->> 'name'), ''),
      split_part(u.email, '@', 1)
    ), 120),
    case when picture.url ~ '^https://lh[0-9]+\.googleusercontent\.com/'
      and char_length(picture.url) <= 2048 then picture.url end
  from auth.users as u
  join auth.identities as i on i.user_id = u.id and i.provider = 'google'
  cross join lateral (select coalesce(i.identity_data ->> 'avatar_url', i.identity_data ->> 'picture') as url) as picture
  where u.id = _id
    and u.email_confirmed_at is not null
    and lower(i.identity_data ->> 'email') = lower(u.email)
    and i.identity_data ->> 'email_verified' = 'true'
  order by i.provider_id
  limit 1;
$$;
revoke all on function vista_crm_private.google_editor_identity(uuid) from public, anon, authenticated;

create function public.request_editor_access()
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  applicant uuid := auth.uid();
  identity_record record;
  request_id uuid;
begin
  if applicant is null then
    raise exception using errcode = '42501', message = 'Sign in with a verified Google account.';
  end if;

  select * into identity_record from vista_crm_private.google_editor_identity(applicant);
  if not found then
    raise exception using errcode = '42501', message = 'Sign in with a verified Google account.';
  end if;

  select id into request_id from public.team_access_requests where user_id = applicant;
  if found then
    return request_id;
  end if;
  if exists (select 1 from public.user_roles where user_id = applicant) then
    raise exception using errcode = '42501', message = 'This account already has a team role.';
  end if;

  insert into public.team_access_requests as r (user_id, email, full_name, avatar_url)
    values (applicant, identity_record.email, identity_record.full_name, identity_record.avatar_url)
    on conflict (user_id) do nothing
    returning r.id into request_id;

  if request_id is null then
    select id into request_id from public.team_access_requests where user_id = applicant;
  end if;
  return request_id;
end;
$$;

create function public.review_editor_access(_request_id uuid, _decision text, _review_note text default '')
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  reviewer uuid := auth.uid();
  application public.team_access_requests%rowtype;
  identity_record record;
  note text := btrim(coalesce(_review_note, ''));
begin
  if not vista_crm_private.has_role('admin') then
    raise exception using errcode = '42501', message = 'Active Administrator access is required.';
  end if;
  if _decision is null or _decision not in ('approve', 'reject', 'reopen')
      or char_length(note) > 1000 or (_decision = 'reopen' and note <> '') then
    raise exception using errcode = '22023', message = 'Invalid review decision or note.';
  end if;

  select * into application from public.team_access_requests
    where id = _request_id for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Access request unavailable.';
  end if;
  if application.user_id = reviewer then
    raise exception using errcode = '42501', message = 'A different Administrator must review this request.';
  end if;

  if _decision = 'reopen' then
    if application.status <> 'rejected' then
      raise exception using errcode = 'P0002', message = 'Only a rejected request can be reopened.';
    end if;
    update public.team_access_requests
      set status = 'pending', reviewed_by = null, reviewed_at = null, review_note = ''
      where id = application.id;
    return application.id;
  end if;
  if application.status <> 'pending' then
    raise exception using errcode = 'P0002', message = 'This request already has a decision.';
  end if;

  if _decision = 'approve' then
    select * into identity_record from vista_crm_private.google_editor_identity(application.user_id);
    if not found or lower(identity_record.email) <> lower(application.email) then
      raise exception using errcode = '22023', message = 'The applicant identity has changed.';
    end if;

    insert into public.profiles as p (id, email, full_name, is_active)
      values (application.user_id, application.email, application.full_name, true)
      on conflict (id) do nothing;

    -- Serialize concurrent profile management and preserve any existing role,
    -- including disabled team memberships that require explicit activation.
    perform 1 from public.profiles where id = application.user_id for update;
    if exists (select 1 from public.user_roles where user_id = application.user_id) then
      raise exception using errcode = '23505', message = 'This applicant already has a team role. Use the team directory.';
    end if;
    update public.profiles
      set is_active = true, email = application.email,
          full_name = coalesce(nullif(btrim(full_name), ''), application.full_name),
          updated_at = now()
      where id = application.user_id;
    insert into public.user_roles (user_id, role, assigned_by)
      values (application.user_id, 'editor', reviewer);
  end if;

  update public.team_access_requests
    set status = case when _decision = 'approve' then 'approved' else 'rejected' end,
        reviewed_by = reviewer, reviewed_at = now(), review_note = note
    where id = application.id;
  return application.id;
end;
$$;

revoke all on function public.request_editor_access(), public.review_editor_access(uuid, text, text)
from public, anon, authenticated;
grant execute on function public.request_editor_access(), public.review_editor_access(uuid, text, text)
to authenticated;
