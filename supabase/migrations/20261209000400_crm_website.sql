
-- Only copy, order and availability are managed here. The six service IDs,
-- icons and deliverables are owned by the existing public presentation.
create table public.crm_service_overrides (
  service_id text primary key check (
    service_id in ('website-development', 'seo', 'digital-marketing',
                   'account-management', 'creative-solutions', 'support-growth')
  ),
  title text not null check (char_length(btrim(title)) between 2 and 120),
  short_title text not null check (char_length(btrim(short_title)) between 1 and 16),
  description text not null check (char_length(btrim(description)) between 10 and 360),
  position smallint not null check (position between 1 and 6),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.crm_website_content (
  content_key text primary key check (content_key in ('contact_intro', 'footer_description')),
  draft_text text check (char_length(btrim(draft_text)) between 10 and 320),
  published_text text check (char_length(btrim(published_text)) between 10 and 320),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((published_text is null) = (published_at is null))
);
insert into public.crm_website_content (content_key) values ('contact_intro'), ('footer_description');

create trigger crm_service_overrides_updated_at before update on public.crm_service_overrides
  for each row execute function vista_crm_private.touch_updated_at();
create trigger crm_website_content_updated_at before update on public.crm_website_content
  for each row execute function vista_crm_private.touch_updated_at();

alter table public.crm_service_overrides enable row level security;
alter table public.crm_website_content enable row level security;
revoke all on public.crm_service_overrides, public.crm_website_content from public, anon, authenticated;
grant select on public.crm_service_overrides, public.crm_website_content to authenticated;
grant insert (service_id, title, short_title, description, position, enabled),
      update (title, short_title, description, position, enabled),
      delete on public.crm_service_overrides to authenticated;
grant update (draft_text) on public.crm_website_content to authenticated;

create policy crm_service_overrides_admin on public.crm_service_overrides for all to authenticated
  using ((select vista_crm_private.has_role('admin')))
  with check ((select vista_crm_private.has_role('admin')));
create policy crm_website_content_admin_read on public.crm_website_content for select to authenticated
  using ((select vista_crm_private.has_role('admin')));
create policy crm_website_content_admin_update on public.crm_website_content for update to authenticated
  using ((select vista_crm_private.has_role('admin')))
  with check ((select vista_crm_private.has_role('admin')));

create function public.crm_publish_content(_key text, _version timestamptz, _publish boolean)
returns text
language plpgsql security definer
set search_path = ''
as $$
begin
  if not vista_crm_private.has_role('admin') then
    raise exception using errcode = '42501', message = 'Administrator access required';
  end if;
  update public.crm_website_content
    set published_text = case when _publish then draft_text end,
        published_at = case when _publish then now() end
    where content_key = _key and updated_at = _version and (not _publish or draft_text is not null);
  if not found then
    raise exception using errcode = 'P0002', message = 'Save a draft first, or reload the latest content';
  end if;
  return _key;
end;
$$;
revoke all on function public.crm_publish_content(text, timestamptz, boolean) from public, anon, authenticated;
grant execute on function public.crm_publish_content(text, timestamptz, boolean) to authenticated;

-- The only anonymous CRM endpoint. Return an explicit public projection.
-- Keep draft/review data, private project fields, and team/lead data out of it.
create function public.crm_public_website()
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
      select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'summary', summary)
                       order by published_at desc, id desc)
      from (
        select p.id, s.title, s.description as summary, p.published_at
        from public.crm_projects as p
        join public.crm_submissions as s on s.id = p.portfolio_submission_id and s.project_id = p.id
        where p.published_at is not null and s.status = 'approved'
        order by p.published_at desc, p.id desc
        limit 12
      ) as featured_work
    ), '[]'::jsonb)
  );
$$;
revoke all on function public.crm_public_website() from public, anon, authenticated;
grant execute on function public.crm_public_website() to anon, authenticated;
create index crm_projects_published_idx on public.crm_projects (published_at desc, id desc)
  where published_at is not null;
