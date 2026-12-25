-- Complete Admin lifecycle controls. Existing submission relationships remain
-- restrictive: a project with linked submissions cannot be permanently deleted.
alter table public.crm_projects
  drop constraint crm_projects_publication_source,
  add constraint crm_projects_publication_source check (
    (published_at is null and portfolio_submission_id is null and
      (public_title is null and public_summary is null or
       char_length(btrim(public_title)) between 2 and 140 and
       char_length(btrim(public_summary)) between 10 and 5000))
    or (published_at is not null and portfolio_submission_id is not null
      and public_title is null and public_summary is null)
    or (published_at is not null and portfolio_submission_id is null
      and public_title is not null and public_summary is not null
      and char_length(btrim(public_title)) between 2 and 140
      and char_length(btrim(public_summary)) between 10 and 5000)
  );

grant select (id, title, enquiry_id, client_name, client_email, service, description,
  status, progress, start_date, due_date, published_at, portfolio_submission_id,
  public_title, public_summary, public_category, live_website_url, display_order,
  cover_image_path, updated_at) on public.crm_projects to authenticated;
grant insert (title, client_name, client_email, service, description, status, progress,
  start_date, due_date, public_category, live_website_url, display_order,
  public_title, public_summary) on public.crm_projects to authenticated;

create function public.crm_save_public_project_copy(
  _id uuid, _version timestamptz, _title text, _summary text
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
begin
  if not vista_crm_private.has_role('admin') then
    raise exception using errcode = '42501', message = 'Administrator access required';
  end if;
  if ((_title is null) <> (_summary is null)) or
    (_title is not null and _summary is not null and (
    char_length(btrim(_title)) not between 2 and 140 or
    char_length(btrim(_summary)) not between 10 and 5000
  )) then
    raise exception using errcode = '22023', message = 'Enter a valid public title and summary';
  end if;
  update public.crm_projects
    set public_title = nullif(btrim(coalesce(_title, '')), ''),
        public_summary = nullif(btrim(coalesce(_summary, '')), '')
    where id = _id and updated_at = _version and published_at is null;
  if not found then
    raise exception using errcode = 'P0002', message = 'Project unavailable, already published, or changed';
  end if;
  return _id;
end;
$$;
revoke all on function public.crm_save_public_project_copy(uuid, timestamptz, text, text)
  from public, anon, authenticated;
grant execute on function public.crm_save_public_project_copy(uuid, timestamptz, text, text)
  to authenticated;

create function public.crm_delete_project(_id uuid, _version timestamptz)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  cover_path text;
begin
  if not vista_crm_private.has_role('admin') then
    raise exception using errcode = '42501', message = 'Administrator access required';
  end if;
  if exists (select 1 from public.crm_submissions where project_id = _id) then
    raise exception using errcode = 'P0003',
      message = 'This project has linked Editor submissions and cannot be deleted. Unpublish it or archive it by moving it to on hold.';
  end if;
  select cover_image_path into cover_path from public.crm_projects
    where id = _id and updated_at = _version for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Project unavailable or already changed';
  end if;
  delete from public.crm_projects where id = _id;
  return cover_path;
end;
$$;
revoke all on function public.crm_delete_project(uuid, timestamptz)
  from public, anon, authenticated;
grant execute on function public.crm_delete_project(uuid, timestamptz)
  to authenticated;
