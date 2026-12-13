
create table public.crm_submissions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 2 and 140),
  description text not null check (char_length(btrim(description)) between 10 and 3000),
  submitted_by uuid references public.profiles(id) on delete set null,
  project_id uuid references public.crm_projects(id),
  status text not null default 'draft' check (status in ('draft', 'pending', 'approved', 'rejected')),
  reviewer_id uuid references public.profiles(id) on delete set null,
  review_note text not null default '' check (char_length(review_note) <= 2000),
  submitted_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (reviewer_id is distinct from submitted_by or reviewer_id is null),
  check ((status = 'draft') = (submitted_at is null)),
  check ((status in ('approved', 'rejected')) = (reviewed_at is not null)),
  check ((status = 'approved') = (project_id is not null)),
  check (status <> 'rejected' or char_length(btrim(review_note)) > 0)
);

create index crm_submissions_status_idx on public.crm_submissions (status, updated_at desc, id desc);
create index crm_submissions_editor_idx on public.crm_submissions (submitted_by, updated_at desc, id desc);
create index crm_submissions_project_idx on public.crm_submissions (project_id) where project_id is not null;
create index crm_submissions_recent_idx on public.crm_submissions (updated_at desc, id desc);
create trigger crm_submissions_updated_at before update on public.crm_submissions
  for each row execute function vista_crm_private.touch_updated_at();

alter table public.crm_submissions enable row level security;
revoke all on public.crm_submissions from public, anon, authenticated;
grant select on public.crm_submissions to authenticated;
create policy crm_submissions_admin_read on public.crm_submissions for select to authenticated
  using ((select vista_crm_private.has_role('admin')));
create policy crm_submissions_editor_read on public.crm_submissions for select to authenticated
  using ((select vista_crm_private.has_role('editor')) and submitted_by = (select auth.uid()));

-- Review decisions are append-only and remain visible after an editor revises.
create table public.crm_submission_reviews (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.crm_submissions(id) on delete cascade,
  reviewer_id uuid references public.profiles(id) on delete set null,
  decision text not null check (decision in ('approved', 'rejected')),
  note text not null default '' check (char_length(note) <= 2000),
  reviewed_at timestamptz not null default now()
);
create index crm_submission_reviews_history_idx
  on public.crm_submission_reviews (submission_id, reviewed_at desc, id desc);
alter table public.crm_submission_reviews enable row level security;
revoke all on public.crm_submission_reviews from public, anon, authenticated;
grant select (id, submission_id, decision, note, reviewed_at) on public.crm_submission_reviews to authenticated;
create policy crm_submission_reviews_read on public.crm_submission_reviews for select to authenticated
  using (exists (select 1 from public.crm_submissions where id = submission_id));

-- All writes go through the workflow functions. Browser clients cannot update
-- authorship, reviewer identity, project association, or workflow status.
create function public.crm_save_submission(
  _id uuid, _version timestamptz, _title text, _description text, _submit boolean
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  author_id uuid := auth.uid();
  new_status text := case when _submit then 'pending' else 'draft' end;
  sent_at timestamptz := case when _submit then now() end;
  saved_id uuid;
begin
  if not vista_crm_private.has_role('editor') then
    raise exception using errcode = '42501', message = 'Editor access required';
  end if;

  if _id is null then
    insert into public.crm_submissions (title, description, submitted_by, status, submitted_at)
      values (btrim(_title), btrim(_description), author_id, new_status, sent_at)
      returning id into saved_id;
  else
    update public.crm_submissions
      set title = btrim(_title), description = btrim(_description), status = new_status,
          submitted_at = sent_at, reviewed_at = null, reviewer_id = null, review_note = ''
      where id = _id and submitted_by = author_id and status in ('draft', 'rejected')
        and updated_at = _version
      returning id into saved_id;
    if not found then
      raise exception using errcode = 'P0002', message = 'Draft unavailable or already changed';
    end if;
  end if;

  return saved_id;
end;
$$;
revoke all on function public.crm_save_submission(uuid, timestamptz, text, text, boolean)
  from public, anon, authenticated;
grant execute on function public.crm_save_submission(uuid, timestamptz, text, text, boolean)
  to authenticated;

create function public.crm_review_submission(
  _id uuid, _version timestamptz, _decision text, _note text, _project_id uuid
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  reviewer uuid := auth.uid();
  entry public.crm_submissions%rowtype;
  linked_project uuid := _project_id;
  note text := btrim(coalesce(_note, ''));
begin
  if not vista_crm_private.has_role('admin') then
    raise exception using errcode = '42501', message = 'Administrator access required';
  end if;
  if _decision is null or _decision not in ('approved', 'rejected')
    or char_length(note) > 2000
    or (_decision = 'rejected' and (note = '' or _project_id is not null)) then
    raise exception using errcode = '22023', message = 'Invalid review decision or note';
  end if;

  select * into entry from public.crm_submissions
    where id = _id and status = 'pending' and updated_at = _version for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Review unavailable or already completed';
  end if;
  if entry.submitted_by = reviewer then
    raise exception using errcode = '42501', message = 'A different administrator must review this submission';
  end if;

  if _decision = 'approved' and linked_project is null then
    insert into public.crm_projects (title) values (entry.title) returning id into linked_project;
  end if;

  update public.crm_submissions
    set status = _decision, reviewer_id = reviewer, reviewed_at = now(), review_note = note,
        project_id = linked_project
    where id = entry.id;
  insert into public.crm_submission_reviews (submission_id, reviewer_id, decision, note)
    values (entry.id, reviewer, _decision, note);
  return entry.id;
end;
$$;
revoke all on function public.crm_review_submission(uuid, timestamptz, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.crm_review_submission(uuid, timestamptz, text, text, uuid)
  to authenticated;

alter table public.crm_projects
  add column portfolio_submission_id uuid references public.crm_submissions(id),
  add column published_at timestamptz,
  add constraint crm_projects_publication_pair check (
    (portfolio_submission_id is null) = (published_at is null)
  );

-- The table's column-level update grant excludes these publication fields.
-- Only an approved submission attached to this exact project can go live.
create function public.crm_publish_project(_id uuid, _version timestamptz, _submission_id uuid)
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
        published_at = case when _submission_id is not null then now() end
    where id = _id and updated_at = _version;
  if not found then
    raise exception using errcode = 'P0002', message = 'Project unavailable or already changed';
  end if;
  return _id;
end;
$$;
revoke all on function public.crm_publish_project(uuid, timestamptz, uuid)
  from public, anon, authenticated;
grant execute on function public.crm_publish_project(uuid, timestamptz, uuid)
  to authenticated;
