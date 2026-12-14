
import React, { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import {
  crmInputError, deleteSubmission, findProjects, getSubmissionHistory, reviewSubmission, saveSubmission, SUBMISSION_STATUSES,
} from '../../lib/crmService'
import CrmRecords from './CrmRecords'
import { crmDate, submissionStatusLabel } from '../../lib/crmFormat'
import { Field, FormError, LoadStatus, StatusBadge } from './CrmUI'
import { useCrmMutation, useCrmQuery } from './useCrm'

function formatAuthor(author) {
  if (!author) return '—'
  if (author.full_name && author.email) return `${author.full_name} (${author.email})`
  return author.full_name || author.email || '—'
}

function actionLabel(row, editor) {
  if (!editor) return row.status === 'pending' ? 'Review' : 'View'
  if (row.status === 'draft') return 'Edit'
  if (row.status === 'rejected') return 'Revise'
  return row.reviewed_at ? 'View Review' : 'View'
}

function buildColumns(editor) {
  const base = [
    { label: 'Submission', value: (row) => row.title },
  ]
  if (!editor) {
    base.push({ label: 'Editor', value: (row) => row.author?.full_name || row.author?.email || '—' })
  }
  base.push(
    {
      label: 'Status',
      value: (row) => <StatusBadge status={row.status} label={submissionStatusLabel(row.status)} />,
    },
    { label: 'Submitted', value: (row) => crmDate(row.submitted_at) },
    { label: 'Last updated', value: (row) => crmDate(row.updated_at) },
    {
      label: 'Action',
      value: (row, onOpen) => (
        <button type="button" className="crm-button crm-button--sm" onClick={() => onOpen(row.id)}>
          {actionLabel(row, editor)}
        </button>
      ),
    }
  )
  return base
}

const EDITOR_COLUMNS = buildColumns(true)
const ADMIN_COLUMNS = buildColumns(false)

function DraftForm({ entry, canDelete = false, onSave }) {
  const mutation = useCrmMutation(onSave)
  const [title, setTitle] = useState(entry?.title || '')
  const [description, setDescription] = useState(entry?.description || '')
  const isRevision = entry?.status === 'rejected'

  function save(event) {
    event.preventDefault()
    const sendForReview = event.nativeEvent.submitter?.value === 'submit'
    const trimmedTitle = title.trim()
    const trimmedDescription = description.trim()

    mutation.run(async () => {
      if (trimmedTitle.length < 2 || trimmedTitle.length > 140) {
        throw crmInputError('Enter a submission title between 2 and 140 characters.')
      }
      if (trimmedDescription.length < 10 || trimmedDescription.length > 3000) {
        throw crmInputError('Enter a summary/description between 10 and 3,000 characters.')
      }
      return saveSubmission(entry, { title: trimmedTitle, description: trimmedDescription }, sendForReview)
    }, sendForReview
      ? (isRevision ? 'Revised submission sent for Admin review.' : 'Submitted for Admin review.')
      : 'Draft saved.')
  }

  function handleDelete() {
    if (!canDelete || mutation.busy) return
    if (!window.confirm('Delete this draft permanently? This cannot be undone.')) return
    mutation.run(async () => {
      await deleteSubmission(entry)
      return null
    }, 'Draft deleted.')
  }

  return (
    <form className="crm-form" onSubmit={save} noValidate>
      <p className="dash-card__desc">
        {isRevision
          ? 'Update your case study based on the Administrator review note, then save or resubmit for review.'
          : 'Prepare a case-study title and public summary for Administrator review.'}
      </p>
      <fieldset className="crm-fields" disabled={mutation.busy}>
        <Field label="Case-study title" wide>
          <input
            name="title"
            required
            minLength={2}
            maxLength={140}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g., Enterprise Web Portal Modernization"
          />
          <span className="crm-field-hint">{title.trim().length} / 140 characters (minimum 2)</span>
        </Field>
        <Field label="Public summary / description" wide>
          <textarea
            name="description"
            rows={7}
            required
            minLength={10}
            maxLength={3000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Describe the project scope, deliverables, and measurable client outcome."
          />
          <span className="crm-field-hint">{description.trim().length} / 3,000 characters (minimum 10)</span>
        </Field>
      </fieldset>
      <div className="crm-actions">
        <button className="crm-button" type="submit" value="draft" disabled={mutation.busy}>Save Draft</button>
        <button className="dash-action" type="submit" value="submit" disabled={mutation.busy}>
          {isRevision ? 'Resubmit for Review' : 'Submit for Review'}
        </button>
        {canDelete && (
          <button
            className="crm-button crm-button--danger"
            type="button"
            disabled={mutation.busy}
            onClick={handleDelete}
          >
            Delete Draft
          </button>
        )}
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

function SubmissionHistory({ history }) {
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
                  <StatusBadge status={decision} label={submissionStatusLabel(decision)} />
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

function ExistingSubmissionDetails({ entry, editor, userId, onSave }) {
  const load = useCallback((signal) => getSubmissionHistory(entry.id, signal), [entry.id])
  const history = useCrmQuery(load)
  const canRevise = editor && ['draft', 'rejected'].includes(entry.status)
  const canDeleteDraft = editor && entry.status === 'draft' && Array.isArray(history.data) && history.data.length === 0
  const ownSubmission = entry.submitted_by === userId

  function handleSaved(message, savedId) {
    onSave(message, savedId)
    if (savedId !== null) history.reload()
  }

  return (
    <div className="crm-stack">
      <div className="crm-detail-heading">
        <h3>{entry.title}</h3>
        <StatusBadge status={entry.status} label={submissionStatusLabel(entry.status)} />
      </div>
      <dl className="crm-facts">
        {!editor && <div><dt>Editor</dt><dd>{formatAuthor(entry.author)}</dd></div>}
        <div><dt>Status</dt><dd>{submissionStatusLabel(entry.status)}</dd></div>
        <div><dt>Submitted</dt><dd>{crmDate(entry.submitted_at)}</dd></div>
        <div><dt>Reviewed</dt><dd>{crmDate(entry.reviewed_at)}</dd></div>
      </dl>

      {entry.review_note && (
        <div className={entry.status === 'rejected' ? 'crm-review-callout crm-review-callout--revision' : 'crm-review-callout'}>
          <strong>{entry.status === 'rejected' ? 'Revision requested by Admin' : 'Admin review note'}</strong>
          <p className="crm-detail-text">{entry.review_note}</p>
        </div>
      )}

      {canRevise ? (
        <DraftForm
          key={`${entry.id}:${entry.updated_at}`}
          entry={entry}
          canDelete={canDeleteDraft}
          onSave={handleSaved}
        />
      ) : (
        <div className="crm-stack">
          <div>
            <h4>Public summary</h4>
            <p className="crm-detail-text">{entry.description}</p>
          </div>
          {editor && entry.status === 'pending' && (
            <p className="dash-card__desc">Submitted and awaiting Administrator review. Editing is locked while under review.</p>
          )}
          {editor && entry.status === 'approved' && (
            <p className="dash-card__desc">Approved by an Administrator. Approved submissions are locked and eligible for Admin publication.</p>
          )}
        </div>
      )}

      {!editor && entry.status === 'pending' && (
        ownSubmission
          ? <p className="dash-card__desc">A different administrator must review this submission.</p>
          : <ReviewForm entry={entry} onSave={handleSaved} />
      )}
      <SubmissionHistory history={history} />
      {!editor && entry.project_id && (
        <div><Link className="crm-button" to={'/dashboard/projects?id=' + entry.project_id}>Open project and publication controls</Link></div>
      )}
    </div>
  )
}

function SubmissionDetails({ entry, editor, userId, onSave }) {
  if (!entry) return <DraftForm key="new" onSave={onSave} />
  return <ExistingSubmissionDetails entry={entry} editor={editor} userId={userId} onSave={onSave} />
}

export default function CrmSubmissions({ editor = false, onRecordsChange }) {
  const { user } = useAuth()

  return (
    <CrmRecords type="submissions" title={editor ? 'My submissions' : 'Submissions'} singular="Submission details"
      description={editor ? 'Create drafts, submit case studies for Admin review, and revise feedback.' : 'Review Editor submissions and link approved work to a project.'}
      createLabel={editor ? 'New Submission' : undefined} authorId={editor ? user.id : undefined}
      statuses={SUBMISSION_STATUSES} formatStatus={submissionStatusLabel}
      columns={editor ? EDITOR_COLUMNS : ADMIN_COLUMNS}
      onRecordsChange={onRecordsChange}
      empty={editor ? 'Create your first case-study draft using New Submission.' : 'Submissions will appear here when editors create them.'}
      renderDetails={(entry, onSave) => (
        <SubmissionDetails entry={entry} editor={editor} userId={user.id} onSave={onSave} />
      )} />
  )
}
