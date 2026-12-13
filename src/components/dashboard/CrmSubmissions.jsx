
import React, { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import {
  crmInputError, findProjects, getSubmissionHistory, reviewSubmission, saveSubmission, SUBMISSION_STATUSES,
} from '../../lib/crmService'
import CrmRecords from './CrmRecords'
import { crmDate } from '../../lib/crmFormat'
import { Field, FormError, LoadStatus, StatusBadge } from './CrmUI'
import { useCrmMutation, useCrmQuery } from './useCrm'

const columns = [
  { label: 'Submission', value: (row) => row.title },
  { label: 'Status', value: (row) => <StatusBadge status={row.status} /> },
  { label: 'Submitted', value: (row) => crmDate(row.submitted_at) },
  { label: 'Last updated', value: (row) => crmDate(row.updated_at) },
]

function DraftForm({ entry, onSave }) {
  const mutation = useCrmMutation(onSave)

  function save(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const sendForReview = event.nativeEvent.submitter?.value === 'submit'
    const title = form.get('title').trim()
    const description = form.get('description').trim()

    mutation.run(async () => {
      if (title.length < 2 || description.length < 10) {
        throw crmInputError('Enter a title and a summary of at least ten characters.')
      }
      return saveSubmission(entry, { title, description }, sendForReview)
    }, sendForReview ? 'Sent for review.' : 'Draft saved.')
  }

  return (
    <form className="crm-form" onSubmit={save}>
      <p className="dash-card__desc">Prepare a case-study title and summary suitable for the public portfolio.</p>
      <fieldset className="crm-fields" disabled={mutation.busy}>
        <Field label="Case-study title" wide>
          <input name="title" required minLength={2} maxLength={140} defaultValue={entry?.title} />
        </Field>
        <Field label="Public summary" wide>
          <textarea name="description" rows={7} required minLength={10} maxLength={3000} defaultValue={entry?.description} />
        </Field>
      </fieldset>
      <div className="crm-actions">
        <button className="crm-button" type="submit" value="draft" disabled={mutation.busy}>Save draft</button>
        <button className="dash-action" type="submit" value="submit" disabled={mutation.busy}>Send for review</button>
      </div>
      <FormError error={mutation.error} />
    </form>
  )
}

function ReviewForm({ entry, onSave }) {
  const mutation = useCrmMutation(onSave)
  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [project, setProject] = useState('')
  const load = useCallback((signal) => appliedSearch ? findProjects(appliedSearch, signal) : Promise.resolve([]),
    [appliedSearch])
  const matches = useCrmQuery(load)

  function review(event) {
    event.preventDefault()
    const note = new FormData(event.currentTarget).get('note').trim()
    const decision = event.nativeEvent.submitter?.value
    if (!decision) return
    const approved = decision === 'approved'

    mutation.run(async () => {
      if (!approved && !note) throw crmInputError('Add a review note so the editor knows what to revise.')
      return reviewSubmission(entry, decision, note, approved ? project || null : null)
    }, approved ? 'Submission approved. It can now be published from its project.' : 'Submission returned to the editor.')
  }

  return (
    <section className="crm-publication">
      <h3>Review decision</h3>
      <p className="dash-card__desc">Approval will create a planning project unless you link an existing project.</p>
      <form className="crm-search" onSubmit={(event) => {
        event.preventDefault()
        setProject('')
        setAppliedSearch(search.trim())
      }}>
        <input type="search" aria-label="Find an existing project" placeholder="Search project titles"
          maxLength={120} value={search} onChange={(event) => setSearch(event.target.value)} />
        <button className="crm-button" type="submit" disabled={mutation.busy}>Find project</button>
      </form>
      {appliedSearch && (
        <LoadStatus query={matches}>
          {matches.data?.length === 0 && <p className="dash-card__desc">No matching projects.</p>}
          {matches.data?.length > 0 && (
            <Field label="Project to link on approval">
              <select value={project} onChange={(event) => setProject(event.target.value)} disabled={mutation.busy}>
                <option value="">Create a new planning project</option>
                {matches.data.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
              </select>
            </Field>
          )}
        </LoadStatus>
      )}
      <form className="crm-form" onSubmit={review}>
        <Field label="Review note (required for rejection)">
          <textarea name="note" rows={4} maxLength={2000} disabled={mutation.busy} />
        </Field>
        <div className="crm-actions">
          <button className="dash-action" type="submit" value="approved" disabled={mutation.busy}>Approve</button>
          <button className="crm-button" type="submit" value="rejected" disabled={mutation.busy}>Reject</button>
        </div>
        <FormError error={mutation.error} />
      </form>
    </section>
  )
}

function SubmissionHistory({ entry }) {
  const load = useCallback((signal) => getSubmissionHistory(entry.id, signal), [entry.id])
  const history = useCrmQuery(load)

  return (
    <section className="crm-publication">
      <h3>Review history</h3>
      <LoadStatus query={history}>
        {history.data?.length === 0 && <p className="dash-card__desc">No review decisions yet.</p>}
        {history.data?.length > 0 && (
          <ol className="crm-maintenance-list crm-review-history">
            {history.data.map(({ id, decision, note, reviewed_at: reviewedAt }) => (
              <li key={id}>
                <div>
                  <StatusBadge status={decision} />
                  {note && <p className="crm-review-note">{note}</p>}
                </div>
                <time dateTime={reviewedAt}>{crmDate(reviewedAt)}</time>
              </li>
            ))}
          </ol>
        )}
      </LoadStatus>
    </section>
  )
}

function SubmissionDetails({ entry, editor, userId, onSave }) {
  if (!entry) return <DraftForm onSave={onSave} />
  const canRevise = editor && ['draft', 'rejected'].includes(entry.status)
  const ownSubmission = entry.submitted_by === userId

  return (
    <div className="crm-stack">
      <div className="crm-detail-heading"><h3>{entry.title}</h3><StatusBadge status={entry.status} /></div>
      <dl className="crm-facts">
        <div><dt>Submitted</dt><dd>{crmDate(entry.submitted_at)}</dd></div>
        <div><dt>Reviewed</dt><dd>{crmDate(entry.reviewed_at)}</dd></div>
      </dl>

      {canRevise
        ? <DraftForm entry={entry} onSave={onSave} />
        : <div><h4>Public summary</h4><p className="crm-detail-text">{entry.description}</p></div>}
      {!editor && entry.status === 'pending' && (
        ownSubmission
          ? <p className="dash-card__desc">A different administrator must review this submission.</p>
          : <ReviewForm entry={entry} onSave={onSave} />
      )}
      <SubmissionHistory entry={entry} />
      {!editor && entry.project_id && (
        <div><Link className="crm-button" to={'/dashboard/projects?id=' + entry.project_id}>Open project and publication controls</Link></div>
      )}
    </div>
  )
}

export default function CrmSubmissions({ editor = false }) {
  const { user } = useAuth()

  return (
    <CrmRecords type="submissions" title={editor ? 'My submissions' : 'Submissions'} singular="Submission details"
      description={editor ? 'Prepare case studies, submit them for review, and read feedback.' : 'Review case studies and link approved work to a project.'}
      createLabel={editor ? 'New submission' : undefined} authorId={editor ? user.id : undefined}
      statuses={SUBMISSION_STATUSES} columns={columns}
      empty={editor ? 'Create your first case-study draft.' : 'Submissions will appear here when editors create them.'}
      renderDetails={(entry, onSave) => (
        <SubmissionDetails entry={entry} editor={editor} userId={user.id} onSave={onSave} />
      )} />
  )
}
