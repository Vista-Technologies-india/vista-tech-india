
import React, { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { convertEnquiry, ENQUIRY_STATUSES, getEnquiryOptions, saveEnquiry } from '../../lib/crmService'
import CrmRecords from './CrmRecords'
import { crmDate } from '../../lib/crmFormat'
import { Field, FormError, LoadStatus, StatusBadge, StatusOptions } from './CrmUI'
import { useCrmMutation, useCrmQuery } from './useCrm'

const columns = [
  { label: 'Name', value: (row) => row.name },
  { label: 'Email', value: (row) => row.email },
  { label: 'Service', value: (row) => row.service },
  { label: 'Status', value: (row) => <StatusBadge status={row.status} /> },
  { label: 'Received', value: (row) => crmDate(row.created_at) },
]

function EnquiryDetails({ enquiry, onSave }) {
  const loadOptions = useCallback((signal) => getEnquiryOptions(enquiry.id, signal), [enquiry.id])
  const options = useCrmQuery(loadOptions)
  const mutation = useCrmMutation(onSave)

  function save(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    mutation.run(() => saveEnquiry(enquiry, {
      status: form.get('status'),
      assigned_to: form.get('assigned_to') || null,
      internal_notes: form.get('internal_notes').trim(),
    }), 'Enquiry updated.')
  }

  const project = options.data?.project

  return (
    <div className="crm-stack">
      <div className="crm-detail-heading"><h3>{enquiry.name}</h3><StatusBadge status={enquiry.status} /></div>
      <dl className="crm-facts">
        <div><dt>Email</dt><dd><a href={'mailto:' + enquiry.email}>{enquiry.email}</a></dd></div>
        <div><dt>Phone</dt><dd>{enquiry.phone || '—'}</dd></div>
        <div><dt>Requested service</dt><dd>{enquiry.service}</dd></div>
        <div><dt>Received</dt><dd>{crmDate(enquiry.created_at)}</dd></div>
        <div><dt>Last status change</dt><dd>{crmDate(enquiry.status_changed_at)}</dd></div>
        <div><dt>Email notification</dt><dd>{enquiry.notification_sent_at ? crmDate(enquiry.notification_sent_at) : 'Awaiting confirmation'}</dd></div>
      </dl>
      <div>
        <h4>Message</h4>
        <p className="crm-detail-text">{enquiry.message}</p>
      </div>
      <LoadStatus query={options}>
        {options.data && (
          <form className="crm-form" onSubmit={save}>
            <fieldset className="crm-fields" disabled={mutation.busy}>
              <Field label="Lead status">
                <select name="status" defaultValue={enquiry.status}><StatusOptions options={ENQUIRY_STATUSES} /></select>
              </Field>
              <Field label="Assign to">
                <select name="assigned_to" defaultValue={enquiry.assigned_to || ''}>
                  <option value="">Unassigned</option>
                  {enquiry.assigned_to && !options.data.people.some((member) => member.id === enquiry.assigned_to) && (
                    <option value={enquiry.assigned_to}>Current assignee</option>
                  )}
                  {options.data.people.filter((member) => member.is_active || member.id === enquiry.assigned_to)
                    .map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.full_name || member.email || 'Team member'}{member.is_active ? '' : ' (inactive)'}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Internal notes" wide>
                <textarea name="internal_notes" rows={4} maxLength={5000} defaultValue={enquiry.internal_notes} />
              </Field>
            </fieldset>
            <div className="crm-actions">
              <button className="dash-action" type="submit" disabled={mutation.busy}>Save enquiry</button>
              {project ? (
                <Link className="crm-button" to={'/dashboard/projects?id=' + project.id}>Open linked project</Link>
              ) : (
                <button className="crm-button" type="button" disabled={mutation.busy || enquiry.status === 'closed'}
                  onClick={() => mutation.run(() => convertEnquiry(enquiry.id), 'Planning project created.')}>
                  Convert to project
                </button>
              )}
            </div>
            <FormError error={mutation.error} />
          </form>
        )}
      </LoadStatus>
    </div>
  )
}

export default function CrmEnquiries() {
  return (
    <CrmRecords type="enquiries" title="Enquiries" singular="Enquiry details"
      description="Follow up on website leads and convert qualified opportunities into projects."
      statuses={ENQUIRY_STATUSES} columns={columns} empty="Website enquiries will appear here after they are received."
      renderDetails={(enquiry, onSave) => <EnquiryDetails enquiry={enquiry} onSave={onSave} />} />
  )
}
