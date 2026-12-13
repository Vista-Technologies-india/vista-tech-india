create index enquiry_intake_admission_idx on vista_crm_private.enquiry_intake (created_at);
create index contact_enquiries_sender_admission_idx on public.contact_enquiries (email, created_at);

create or replace function public.crm_receive_enquiry(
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
    if _service is null or (
      _service not in ('General enquiry', 'Website Development', 'Search Engine Optimization',
        'Digital Marketing', 'Digital Account & Page Management', 'Creative Digital Solutions',
        'Platform Care & Support')
      and not exists (
        select 1 from public.crm_service_overrides as service
        where service.enabled and btrim(service.title) = _service
      )
    ) then
      raise exception using errcode = '22023', message = 'Invalid enquiry service';
    end if;

    -- Serialize admission across isolates. Identical retries skip admission.
    perform pg_advisory_xact_lock(946215, 1);
    if (select count(*) from vista_crm_private.enquiry_intake as receipt
          where receipt.created_at > clock_timestamp() - interval '10 minutes') >= 120
       or (select count(*) from public.contact_enquiries as lead
          where lead.email = _email and lead.created_at > clock_timestamp() - interval '10 minutes') >= 8 then
      raise exception using errcode = 'PT429', message = 'Too many enquiries. Try again shortly.';
    end if;
    insert into public.contact_enquiries (name, email, phone, service, message)
      values (_name, _email, _phone, _service, _message)
      returning * into enquiry;
    insert into vista_crm_private.enquiry_intake (enquiry_id, fingerprint, created_at)
      values (enquiry.id, _fingerprint, enquiry.created_at);
  end if;

  return query select enquiry.id, enquiry.created_at, enquiry.notification_id;
end;
$$;

