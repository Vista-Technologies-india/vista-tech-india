
import React, { useCallback, useEffect, useState } from 'react'
import { crmDate, statusLabel } from '../../lib/crmFormat'
import { crmInputError } from '../../lib/crmService'
import {
  editorRequestError, getRequestReviewer, listEditorRequests, REQUESTS_PAGE_SIZE, reviewEditorRequest,
} from '../../lib/teamAccessRequestService'
import { CrmDialog, Field, FormError, LoadStatus, StatusBadge } from './CrmUI'
import { useCrmMutation, useCrmQuery } from './useCrm'

const REQUEST_STATUSES = ['pending', 'approved', 'rejected']
const DECISIONS = {
  approve: { label: 'Approve Editor access', feedback: 'Editor access approved.' },
  reject: { label: 'Reject request', feedback: 'Editor access request rejected.' },
  reopen: { label: 'Reopen request', feedback: 'Request reopened for review.' },
}

function RequestDetails({ request, onReview }) {
  const mutation = useCrmMutation(onReview)
  const [reviewer, setReviewer] = useState(null)

  useEffect(() => {
    if (!request.reviewed_by) return
    let active = true
    getRequestReviewer(request.reviewed_by).then((name) => {
      if (active) setReviewer(name)
    }).catch(() => {})
    return () => { active = false }
  }, [request.reviewed_by])

  function save(event) {
    event.preventDefault()
    const decision = event.nativeEvent.submitter?.value
    const action = DECISIONS[decision]
    if (!action || !window.confirm(action.label + ' for ' + request.email + '?')) return
    const form = new FormData(event.currentTarget)

    mutation.run(async () => {
      try {
        await reviewEditorRequest(request.id, decision, String(form.get('note') || '').trim())
      } catch (error) {
        throw crmInputError(editorRequestError(error))
      }
      return decision
    }, action.feedback)
  }

  return (
    <div className="crm-stack">
      <div className="crm-detail-heading"><h3>{request.full_name}</h3><StatusBadge status={request.status} /></div>
      <dl className="crm-facts">
        <div><dt>Email</dt><dd>{request.email}</dd></div>
        <div><dt>Requested role</dt><dd>{statusLabel(request.requested_role)}</dd></div>
        <div><dt>Requested on</dt><dd>{crmDate(request.created_at)}</dd></div>
        <div><dt>Account provider</dt><dd>{request.provider === 'google' ? 'Google' : 'Email'}</dd></div>
        {reviewer && <div><dt>Reviewed by</dt><dd>{reviewer}</dd></div>}
        <div><dt>Reviewed on</dt><dd>{crmDate(request.reviewed_at)}</dd></div>
      </dl>
      {request.review_note && (
        <div><h4>Administrator note</h4><p className="crm-detail-text">{request.review_note}</p></div>
      )}
      {request.status !== 'approved' && (
        <form className="crm-form" onSubmit={save}>
          {request.status === 'pending' && (
            <Field label="Note to applicant (optional)">
              <textarea maxLength={1000} name="note" rows={4} disabled={mutation.busy} />
            </Field>
          )}
          <div className="crm-actions">
            {request.status === 'pending' ? (
              <>
                <button className="dash-action" type="submit" value="approve" disabled={mutation.busy}>Approve Editor access</button>
                <button className="crm-button" type="submit" value="reject" disabled={mutation.busy}>Reject request</button>
              </>
            ) : <button className="crm-button" type="submit" value="reopen" disabled={mutation.busy}>Reopen request</button>}
          </div>
          <FormError error={mutation.error} />
        </form>
      )}
    </div>
  )
}

export default function TeamAccessRequests({ onMembershipChange }) {
  const [status, setStatus] = useState('pending')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState(null)
  const [notice, setNotice] = useState('')
  const load = useCallback((signal) => listEditorRequests(status, page, signal), [status, page])
  const query = useCrmQuery(load)
  const requests = query.data?.slice(0, REQUESTS_PAGE_SIZE) || []

  function reviewed(message, decision) {
    setSelected(null)
    setNotice(message)
    query.reload()
    if (decision === 'approve') onMembershipChange()
  }

  return (
    <section className="dash-card" aria-labelledby="editor-requests-heading">
      <header className="crm-section-header">
        <div>
          <h2 className="dash-card__title" id="editor-requests-heading">
            {status === 'pending' ? 'Pending Editor Access Requests' : 'Editor Access Requests'}
          </h2>
          <p className="dash-card__desc">Review accounts that requested access to the Editor workspace.</p>
        </div>
        <div className="crm-actions">
          <button className="crm-button" type="button" onClick={query.reload} disabled={query.loading}>Refresh requests</button>
          <label className="crm-filter">
            <span>Request status</span>
            <select value={status} onChange={(event) => {
              setStatus(event.target.value)
              setPage(0)
              setNotice('')
            }}>
              {REQUEST_STATUSES.map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}
            </select>
          </label>
        </div>
      </header>
      {notice && <p className="crm-success" role="status">{notice}</p>}
      <LoadStatus query={query}>
        {query.data && (
          <>
            {requests.length === 0 ? (
              <p className="crm-state">No {status} requests on this page.</p>
            ) : (
              <ul className="crm-maintenance-list">
                {requests.map((request) => (
                  <li key={request.id}>
                    <div className="tm-request-identity">
                      {request.avatar_url && (
                        <img src={request.avatar_url} alt="" width={36} height={36}
                          loading="lazy" referrerPolicy="no-referrer" />
                      )}
                      <div>
                        <h3>{request.full_name}</h3>
                        <p>{request.email}</p>
                        <p>
                          {statusLabel(request.requested_role)} · {request.provider === 'google' ? 'Google' : 'Email'} · {crmDate(request.created_at)}
                        </p>
                        {request.review_note && <p>Note: {request.review_note}</p>}
                      </div>
                    </div>
                    <div className="crm-actions">
                      <StatusBadge status={request.status} />
                      <button className="crm-button" type="button" aria-label={'View request from ' + request.email}
                        onClick={() => setSelected(request)}>{request.status === 'pending' ? 'Review' : 'Details'}</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {(page > 0 || query.data.length > REQUESTS_PAGE_SIZE) && (
              <nav className="crm-pagination" aria-label="Access request pages">
                <button className="crm-button" type="button" disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
                <span>Page {page + 1}</span>
                <button className="crm-button" type="button" disabled={query.data.length <= REQUESTS_PAGE_SIZE}
                  onClick={() => setPage(page + 1)}>Next</button>
              </nav>
            )}
          </>
        )}
      </LoadStatus>
      {selected && (
        <CrmDialog title="Editor access request" description="Review the applicant’s details and record your decision."
          onClose={() => setSelected(null)}>
          <RequestDetails key={selected.id} request={selected} onReview={reviewed} />
        </CrmDialog>
      )}
    </section>
  )
}
