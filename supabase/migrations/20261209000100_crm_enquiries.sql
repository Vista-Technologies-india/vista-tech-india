
-- Reuse the existing team tables. Browser users may read their own account,
-- while privileged team writes remain with the existing Edge Function.
create schema if not exists vista_crm_private;
revoke all on schema vista_crm_private from public;
grant usage on schema vista_crm_private to authenticated;

create function vista_crm_private.has_role(required_role text)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles as p
    join public.user_roles as r on r.user_id = p.id
    where p.id = (select auth.uid())
      and p.is_active is true
      and lower(btrim(r.role::text)) = required_role
  );
$$;

revoke all on function vista_crm_private.has_role(text) from public, anon, authenticated;
grant execute on function vista_crm_private.has_role(text) to authenticated;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
revoke all on public.profiles, public.user_roles from public, anon;
revoke insert, update, delete, truncate, references, trigger
  on public.profiles, public.user_roles from authenticated;

-- Remove any existing column-level write grants too. An inactive user must
-- never be able to change their own active flag or role via the Data API.
do $$
declare
  target record;
begin
  for target in
    select table_name, string_agg(quote_ident(column_name), ', ') as columns
    from information_schema.columns
    where table_schema = 'public' and table_name in ('profiles', 'user_roles')
    group by table_name
  loop
    execute format(
      'revoke insert (%2$s), update (%2$s), references (%2$s) on public.%1$I from public, anon, authenticated',
      target.table_name, target.columns
    );
    execute format('revoke select (%2$s) on public.%1$I from public, anon', target.table_name, target.columns);
  end loop;
end;
$$;

grant select on public.profiles, public.user_roles to authenticated;
create policy crm_profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select vista_crm_private.has_role('admin')));
create policy crm_profiles_read_boundary on public.profiles as restrictive for select to authenticated
  using (id = (select auth.uid()) or (select vista_crm_private.has_role('admin')));
create policy crm_roles_read on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select vista_crm_private.has_role('admin')));
create policy crm_roles_read_boundary on public.user_roles as restrictive for select to authenticated
  using (user_id = (select auth.uid()) or (select vista_crm_private.has_role('admin')));

create function vista_crm_private.touch_updated_at()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

create table public.contact_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 100),
  email text not null check (char_length(email) <= 160 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  phone text not null default '' check (char_length(phone) <= 30 and phone ~ '^[+0-9 ().-]*$'),
  service text not null check (char_length(btrim(service)) between 1 and 120),
  message text not null check (char_length(btrim(message)) between 10 and 3000),
  status text not null default 'new' check (status in ('new', 'contacted', 'qualified', 'converted', 'closed')),
  source text not null default 'website' check (source = 'website'),
  assigned_to uuid references public.profiles(id) on delete set null,
  internal_notes text not null default '' check (char_length(internal_notes) <= 5000),
  notification_id text,
  notification_sent_at timestamptz,
  status_changed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((notification_id is null) = (notification_sent_at is null))
);

create index contact_enquiries_recent_idx on public.contact_enquiries (created_at desc, id desc);
create index contact_enquiries_status_idx on public.contact_enquiries (status, created_at desc, id desc);
create index contact_enquiries_assignee_idx on public.contact_enquiries (assigned_to);

-- Store the retry fingerprint outside the client-visible relation.
create table vista_crm_private.enquiry_intake (
  enquiry_id uuid primary key references public.contact_enquiries(id) on delete cascade,
  fingerprint text not null check (fingerprint ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null
);
alter table vista_crm_private.enquiry_intake enable row level security;
revoke all on vista_crm_private.enquiry_intake from public, anon, authenticated, service_role;
create index enquiry_intake_retry_idx
  on vista_crm_private.enquiry_intake (fingerprint, created_at desc);

create function vista_crm_private.touch_enquiry_status()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  if old.status is distinct from new.status then
    new.status_changed_at := clock_timestamp();
  end if;
  return new;
end;
$$;

create trigger contact_enquiries_status_timestamp before update on public.contact_enquiries
  for each row execute function vista_crm_private.touch_enquiry_status();
create trigger contact_enquiries_updated_at before update on public.contact_enquiries
  for each row execute function vista_crm_private.touch_updated_at();

alter table public.contact_enquiries enable row level security;
revoke all on public.contact_enquiries from public, anon, authenticated, service_role;
grant select on public.contact_enquiries to authenticated;
grant update (status, assigned_to, internal_notes) on public.contact_enquiries to authenticated;
grant select (id, notification_id), update (notification_id, notification_sent_at) on public.contact_enquiries to service_role;
create policy crm_enquiries_admin_read on public.contact_enquiries for select to authenticated
  using ((select vista_crm_private.has_role('admin')));
create policy crm_enquiries_admin_update on public.contact_enquiries for update to authenticated
  using ((select vista_crm_private.has_role('admin')))
  with check ((select vista_crm_private.has_role('admin')));

-- The Edge Function supplies a digest of the validated payload. A transaction
-- lock serializes concurrent retries, including retries across Edge instances.
create function public.crm_receive_enquiry(
  _fingerprint text, _name text, _email text, _phone text, _service text, _message text
)
returns table (id uuid, created_at timestamptz, notification_id text)
language plpgsql security definer
set search_path = ''
as $$
declare
  enquiry public.contact_enquiries%rowtype;
begin
  if _fingerprint is null or _fingerprint !~ '^[a-f0-9]{64}$' then
    raise exception using errcode = '22023', message = 'Invalid enquiry fingerprint';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(_fingerprint, 946215));
  select e.* into enquiry
    from vista_crm_private.enquiry_intake as i
    join public.contact_enquiries as e on e.id = i.enquiry_id
    where i.fingerprint = _fingerprint
      and i.created_at > clock_timestamp() - interval '24 hours'
    order by i.created_at desc
    limit 1;

  if not found then
    insert into public.contact_enquiries (name, email, phone, service, message)
      values (_name, _email, _phone, _service, _message)
      returning * into enquiry;
    insert into vista_crm_private.enquiry_intake (enquiry_id, fingerprint, created_at)
      values (enquiry.id, _fingerprint, enquiry.created_at);
  end if;

  return query select enquiry.id, enquiry.created_at, enquiry.notification_id;
end;
$$;

revoke all on function public.crm_receive_enquiry(text, text, text, text, text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.crm_receive_enquiry(text, text, text, text, text, text)
  to service_role;
