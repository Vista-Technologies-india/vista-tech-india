alter table public.team_access_requests
  add column provider text not null default 'google' check (provider in ('google', 'email'));

create function vista_crm_private.editor_identity(_id uuid)
returns table (email text, full_name text, avatar_url text, provider text)
language sql stable
set search_path = ''
as $$
  select u.email::text,
    coalesce(g.full_name, left(coalesce(nullif(btrim(p.full_name), ''),
      nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(u.email, '@', 1)), 120)),
    g.avatar_url,
    case when g.email is not null then 'google' else 'email' end
  from auth.users as u
  left join public.profiles as p on p.id = u.id
  left join lateral vista_crm_private.google_editor_identity(u.id) as g on true
  where u.id = _id and u.email_confirmed_at is not null
    and char_length(u.email) between 3 and 254
    and (g.email is not null or exists (
      select 1 from auth.identities as i where i.user_id = u.id and i.provider = 'email'
    ));
$$;
revoke all on function vista_crm_private.editor_identity(uuid) from public, anon, authenticated;

create or replace function public.request_editor_access()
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
    raise exception using errcode = '42501', message = 'Sign in with a verified email address.';
  end if;

  select * into identity_record from vista_crm_private.editor_identity(applicant);
  if not found then
    raise exception using errcode = '42501', message = 'Sign in with a verified email address.';
  end if;

  select id into request_id from public.team_access_requests where user_id = applicant;
  if found then
    return request_id;
  end if;
  if exists (select 1 from public.user_roles where user_id = applicant) then
    raise exception using errcode = '42501', message = 'This account already has a team role.';
  end if;

  insert into public.team_access_requests as r (user_id, email, full_name, avatar_url, provider)
    values (applicant, identity_record.email, identity_record.full_name, identity_record.avatar_url, identity_record.provider)
    on conflict (user_id) do nothing
    returning r.id into request_id;

  if request_id is null then
    select id into request_id from public.team_access_requests where user_id = applicant;
  end if;
  return request_id;
end;
$$;

create or replace function public.review_editor_access(_request_id uuid, _decision text, _review_note text default '')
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
    select * into identity_record from vista_crm_private.editor_identity(application.user_id);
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

alter table public.crm_projects
  drop constraint crm_projects_publication_pair,
  add column public_title text,
  add column public_summary text,
  add constraint crm_projects_publication_source check (
    (published_at is null and portfolio_submission_id is null and public_title is null and public_summary is null)
    or (published_at is not null and portfolio_submission_id is not null and public_title is null and public_summary is null)
    or (published_at is not null and portfolio_submission_id is null
        and public_title is not null and public_summary is not null
        and char_length(btrim(public_title)) between 2 and 140
        and char_length(btrim(public_summary)) between 10 and 5000)
  );

create or replace function public.crm_publish_project(_id uuid, _version timestamptz, _submission_id uuid)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
begin
  if not vista_crm_private.has_role('admin') then
    raise exception using errcode = '42501', message = 'Administrator access required';
  end if;
  if _submission_id is not null and not exists (
    select 1 from public.crm_submissions
      where id = _submission_id and project_id = _id and status = 'approved'
  ) then
    raise exception using errcode = '22023', message = 'Choose an approved submission for this project';
  end if;
  update public.crm_projects
    set portfolio_submission_id = _submission_id,
        public_title = null, public_summary = null,
        published_at = case when _submission_id is not null then now() end
    where id = _id and updated_at = _version;
  if not found then
    raise exception using errcode = 'P0002', message = 'Project unavailable or already changed';
  end if;
  return _id;
end;
$$;
create function public.crm_publish_project_copy(_id uuid, _version timestamptz, _title text, _summary text)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
begin
  if not vista_crm_private.has_role('admin') then
    raise exception using errcode = '42501', message = 'Administrator access required';
  end if;
  if _title is null or _summary is null
    or char_length(btrim(_title)) not between 2 and 140
    or char_length(btrim(_summary)) not between 10 and 5000 then
    raise exception using errcode = '22023', message = 'Enter a valid public title and summary';
  end if;
  update public.crm_projects
    set portfolio_submission_id = null, public_title = btrim(_title),
        public_summary = btrim(_summary), published_at = now()
    where id = _id and updated_at = _version;
  if not found then
    raise exception using errcode = 'P0002', message = 'Project unavailable or already changed';
  end if;
  return _id;
end;
$$;
revoke all on function public.crm_publish_project_copy(uuid, timestamptz, text, text) from public, anon, authenticated;
grant execute on function public.crm_publish_project_copy(uuid, timestamptz, text, text) to authenticated;

create or replace function public.crm_public_website()
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'services', coalesce((
      select jsonb_agg(jsonb_build_object(
        'service_id', service_id, 'enabled', enabled, 'position', position,
        'title', case when enabled then title end,
        'short_title', case when enabled then short_title end,
        'description', case when enabled then description end
      ) order by position, service_id)
      from public.crm_service_overrides
    ), '[]'::jsonb),
    'content', coalesce((
      select jsonb_object_agg(content_key, published_text)
      from public.crm_website_content where published_at is not null
    ), '{}'::jsonb),
    'projects', coalesce((
      select jsonb_agg(jsonb_build_object('title', title, 'summary', summary)
                       order by published_at desc, id desc)
      from (
        select p.id, coalesce(p.public_title, s.title) as title,
          coalesce(p.public_summary, s.description) as summary, p.published_at
        from public.crm_projects as p
        left join public.crm_submissions as s on s.id = p.portfolio_submission_id
          and s.project_id = p.id and s.status = 'approved'
        where p.published_at is not null and (p.public_title is not null or s.id is not null)
        order by p.published_at desc, p.id desc
        limit 12
      ) as featured_work
    ), '[]'::jsonb)
  );
$$;
