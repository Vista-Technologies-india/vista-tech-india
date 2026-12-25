-- Public portfolio metadata and private cover assets. This migration is additive.
alter table public.crm_projects
  add column public_category text not null default 'Web Development'
    check (char_length(btrim(public_category)) between 2 and 80),
  add column live_website_url text
    check (live_website_url is null or (
      char_length(live_website_url) <= 2048
      and live_website_url ~ '^https://[^[:space:]]+$'
    )),
  add column display_order integer not null default 0 check (display_order between 0 and 100000),
  add column cover_image_path text
    check (cover_image_path is null or (
      char_length(cover_image_path) between 10 and 300
      and cover_image_path ~ '^project-covers/[0-9a-f-]+\.(webp|png|jpe?g)$'
    ));

create index crm_projects_portfolio_order_idx
  on public.crm_projects (display_order asc, published_at desc, id desc)
  where published_at is not null;

grant update (public_category, live_website_url, display_order, cover_image_path)
  on public.crm_projects to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-covers', 'project-covers', false, 5242880,
        array['image/webp', 'image/png', 'image/jpeg']::text[])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create or replace function vista_crm_private.published_project_cover(_path text)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.crm_projects p
    where p.published_at is not null and p.cover_image_path = _path
  );
$$;
revoke all on function vista_crm_private.published_project_cover(text) from public, anon, authenticated;
grant execute on function vista_crm_private.published_project_cover(text) to anon, authenticated;

-- Admins are the only team members who can manage portfolio assets. The
-- published-project read policy lets anonymous signed-URL requests resolve
-- only covers that are already public in the CRM workflow.
create policy project_covers_admin_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'project-covers'
    and (select vista_crm_private.has_role('admin'))
    and name ~ '^project-covers/[0-9a-f-]+\.(webp|png|jpe?g)$'
  );

create policy project_covers_admin_read on storage.objects
  for select to authenticated
  using (bucket_id = 'project-covers' and (select vista_crm_private.has_role('admin')));

create policy project_covers_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'project-covers' and (select vista_crm_private.has_role('admin')))
  with check (bucket_id = 'project-covers' and (select vista_crm_private.has_role('admin')));

create policy project_covers_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'project-covers' and (select vista_crm_private.has_role('admin')));

create policy project_covers_published_read on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'project-covers'
    and vista_crm_private.published_project_cover(name)
  );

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
      select jsonb_agg(jsonb_build_object(
        'title', title, 'summary', summary, 'category', public_category,
        'live_website_url', live_website_url, 'cover_image_path', cover_image_path,
        'display_order', display_order
      ) order by display_order asc, published_at desc)
      from (
        select coalesce(p.public_title, s.title) as title,
          coalesce(p.public_summary, s.description) as summary,
          p.public_category, p.live_website_url, p.cover_image_path,
          p.display_order, p.published_at
        from public.crm_projects p
        left join public.crm_submissions s on s.id = p.portfolio_submission_id
          and s.project_id = p.id and s.status = 'approved'
        where p.published_at is not null and (p.public_title is not null or s.id is not null)
        order by p.display_order asc, p.published_at desc
        limit 12
      ) featured_work
    ), '[]'::jsonb)
  );
$$;
