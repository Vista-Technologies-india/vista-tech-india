-- Allow active editors to delete only their own unreviewed drafts safely.
-- Submissions that are pending, approved, rejected, linked to a project,
-- or have existing review history remain protected.
create function public.crm_delete_submission(_id uuid, _version timestamptz)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  author_id uuid := auth.uid();
  deleted_id uuid;
begin
  if not vista_crm_private.has_role('editor') then
    raise exception using errcode = '42501', message = 'Editor access required';
  end if;

  delete from public.crm_submissions as s
  where s.id = _id
    and s.submitted_by = author_id
    and s.status = 'draft'
    and s.project_id is null
    and s.updated_at = _version
    and not exists (
      select 1 from public.crm_submission_reviews as r
      where r.submission_id = s.id
    )
    and not exists (
      select 1 from public.crm_projects as p
      where p.portfolio_submission_id = s.id
    )
  returning s.id into deleted_id;

  if not found then
    raise exception using errcode = 'P0002', message = 'Draft cannot be deleted or has already changed';
  end if;

  return deleted_id;
end;
$$;

revoke all on function public.crm_delete_submission(uuid, timestamptz)
  from public, anon, authenticated;
grant execute on function public.crm_delete_submission(uuid, timestamptz)
  to authenticated;
