
create table public.crm_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 2 and 140),
  enquiry_id uuid unique references public.contact_enquiries(id) on delete set null,
  client_name text not null default '' check (char_length(client_name) <= 120),
  client_email text not null default '' check (
    client_email = '' or (char_length(client_email) <= 160 and client_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
  ),
  service text not null default '' check (char_length(service) <= 120),
  description text not null default '' check (char_length(description) <= 5000),
  status text not null default 'planning' check (status in ('planning', 'active', 'review', 'completed', 'on_hold')),
  progress integer not null default 0 check (progress between 0 and 100),
  start_date date,
  due_date date,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_date is null or due_date is null or due_date >= start_date)
);

create index crm_projects_recent_idx on public.crm_projects (created_at desc, id desc);
create index crm_projects_status_idx on public.crm_projects (status, created_at desc, id desc);
create trigger crm_projects_updated_at before update on public.crm_projects
  for each row execute function vista_crm_private.touch_updated_at();

alter table public.crm_projects enable row level security;
revoke all on public.crm_projects from public, anon, authenticated;
grant select on public.crm_projects to authenticated;
grant insert (title, client_name, client_email, service, description, status, progress, start_date, due_date),
      update (title, client_name, client_email, service, description, status, progress, start_date, due_date)
  on public.crm_projects to authenticated;
create policy crm_projects_admin_read on public.crm_projects for select to authenticated
  using ((select vista_crm_private.has_role('admin')));
create policy crm_projects_admin_create on public.crm_projects for insert to authenticated
  with check ((select vista_crm_private.has_role('admin')) and created_by = (select auth.uid()));
create policy crm_projects_admin_update on public.crm_projects for update to authenticated
  using ((select vista_crm_private.has_role('admin')))
  with check ((select vista_crm_private.has_role('admin')));

-- Lock the lead for an atomic, retry-safe conversion. The unique foreign key
-- guarantees one project per lead even when two administrators convert it.
create function public.crm_convert_enquiry(_enquiry_id uuid)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  enquiry public.contact_enquiries%rowtype;
  project_id uuid;
begin
  if not vista_crm_private.has_role('admin') then
    raise exception using errcode = '42501', message = 'Administrator access required';
  end if;

  select * into enquiry from public.contact_enquiries where id = _enquiry_id for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Enquiry unavailable';
  end if;

  select id into project_id from public.crm_projects where enquiry_id = enquiry.id;
  if found then
    return project_id;
  end if;
  if enquiry.status = 'closed' then
    raise exception using errcode = '22023', message = 'Reopen this enquiry before conversion';
  end if;

  insert into public.crm_projects (title, enquiry_id, client_name, client_email, service, description)
    values (enquiry.name || ' — ' || left(enquiry.service, 37), enquiry.id, enquiry.name,
            enquiry.email, enquiry.service, enquiry.message)
    returning id into project_id;
  update public.contact_enquiries set status = 'converted' where id = enquiry.id;
  return project_id;
end;
$$;
revoke all on function public.crm_convert_enquiry(uuid) from public, anon, authenticated;
grant execute on function public.crm_convert_enquiry(uuid) to authenticated;
