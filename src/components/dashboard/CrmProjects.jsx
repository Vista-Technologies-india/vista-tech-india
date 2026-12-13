
import React, { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  crmInputError, listApprovedSubmissions, PROJECT_STATUSES, publishProject, publishProjectCopy, saveProject,
} from '../../lib/crmService'
import CrmRecords from './CrmRecords'
import { crmDate } from '../../lib/crmFormat'
import { Field, FormError, LoadStatus, StatusBadge, StatusOptions } from './CrmUI'
import { useCrmMutation, useCrmQuery } from './useCrm'

const columns = [
  { label: 'Project', value: (row) => row.title },
  { label: 'Client', value: (row) => row.client_name || '—' },
  { label: 'Status', value: (row) => <StatusBadge status={row.status} /> },
  { label: 'Progress', value: (row) => row.progress + '%' },
  { label: 'Portfolio', value: (row) => row.published_at ? 'Published' : 'Private' },
]

function ProjectPublication({ project, onSave }) {
  const load = useCallback((signal) => listApprovedSubmissions(project.id, signal), [project.id])
  const approvals = useCrmQuery(load)
  const mutation = useCrmMutation(onSave)
  const [selection, setSelection] = useState(project.portfolio_submission_id || '')
  const submissionId = project.portfolio_submission_id

  function publish(event) {
    event.preventDefault()
    if (!selection || !window.confirm('Publish the selected submission title and summary on the public website?')) return
    mutation.run(() => publishProject(project, selection), 'Portfolio entry published.')
  }

  function publishCopy(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const title = form.get('public_title').trim()
    const summary = form.get('public_summary').trim()
    if (!window.confirm('Publish this title and summary on the public website?')) return
    mutation.run(async () => {
      if (title.length < 2 || summary.length < 10) {
        throw crmInputError('Enter a public title and a summary of at least ten characters.')
      }
      return publishProjectCopy(project, title, summary)
    }, 'Portfolio entry published.')
  }

  return (
    <section className="crm-publication">
      <h3>Public portfolio</h3>
      <p className="dash-card__desc">
        {project.published_at ? 'Published ' + crmDate(project.published_at) : 'Private project'}
        {' · '}The website shows the 12 most recently published projects.
      </p>
      <form className="crm-form" onSubmit={publishCopy}>
        <Field label="Public title">
          <input name="public_title" required minLength={2} maxLength={140}
            defaultValue={project.public_title || ''} disabled={mutation.busy} />
        </Field>
        <Field label="Public summary">
          <textarea name="public_summary" required minLength={10} maxLength={5000} rows={4}
            defaultValue={project.public_summary || ''} disabled={mutation.busy} />
        </Field>
        <div className="crm-actions">
          <button className="dash-action" type="submit" disabled={mutation.busy}>Publish project copy</button>
        </div>
      </form>
      <LoadStatus query={approvals}>
        {approvals.data?.length === 0 && (
          <p className="dash-card__desc">This project has no linked, approved Editor submissions.</p>
        )}
        {approvals.data?.length > 0 && (
          <form className="crm-form" onSubmit={publish}>
            <Field label="Approved public copy">
              <select value={selection} onChange={(event) => setSelection(event.target.value)} disabled={mutation.busy}>
                <option value="">Select an approved submission</option>
                {submissionId && !approvals.data.some(({ id }) => id === submissionId) && (
                  <option value={submissionId}>Currently published submission</option>
                )}
                {approvals.data.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
              </select>
            </Field>
            <div className="crm-actions">
              <button className="dash-action" type="submit" disabled={mutation.busy || !selection || selection === submissionId}>Publish</button>
              {selection && <Link className="crm-button" to={'/dashboard/submissions?id=' + selection}>Preview submission</Link>}
            </div>
          </form>
        )}
      </LoadStatus>
      {project.published_at && (
        <button className="crm-button" type="button" disabled={mutation.busy} onClick={() => {
          if (window.confirm('Remove this project from the public portfolio?')) {
            mutation.run(() => publishProject(project, null), 'Portfolio entry unpublished.')
          }
        }}>Unpublish</button>
      )}
      <FormError error={mutation.error} />
    </section>
  )
}

function ProjectDetails({ project, onSave }) {
  const mutation = useCrmMutation(onSave)
  function save(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const fields = Object.fromEntries(['title', 'client_name', 'client_email', 'service', 'description', 'status']
      .map((field) => [field, form.get(field).trim()]))
    fields.progress = Number(form.get('progress'))
    fields.start_date = form.get('start_date') || null
    fields.due_date = form.get('due_date') || null

    mutation.run(async () => {
      if (fields.title.length < 2) throw crmInputError('Enter a project title with at least two characters.')
      if (fields.start_date && fields.due_date && fields.due_date < fields.start_date) {
        throw crmInputError('The due date must be on or after the start date.')
      }
      return saveProject(project, fields)
    }, project ? 'Project saved.' : 'Project created.')
  }

  return (
    <div className="crm-stack">
      <form className="crm-form" onSubmit={save}>
        <fieldset className="crm-fields" disabled={mutation.busy}>
          <Field label="Project title" wide><input name="title" required minLength={2} maxLength={140} defaultValue={project?.title} /></Field>
          <Field label="Client name"><input name="client_name" maxLength={120} defaultValue={project?.client_name} /></Field>
          <Field label="Client email"><input name="client_email" type="email" maxLength={160} defaultValue={project?.client_email} /></Field>
          <Field label="Service"><input name="service" maxLength={120} defaultValue={project?.service} /></Field>
          <Field label="Status">
            <select name="status" defaultValue={project?.status || 'planning'}><StatusOptions options={PROJECT_STATUSES} /></select>
          </Field>
          <Field label="Start date"><input name="start_date" type="date" defaultValue={project?.start_date || ''} /></Field>
          <Field label="Due date"><input name="due_date" type="date" defaultValue={project?.due_date || ''} /></Field>
          <Field label="Progress (%)">
            <input name="progress" type="number" required min={0} max={100} step={1} defaultValue={project?.progress ?? 0} />
          </Field>
          <Field label="Internal project description" wide>
            <textarea name="description" rows={4} maxLength={5000} defaultValue={project?.description} />
          </Field>
        </fieldset>
        <div className="crm-actions">
          <button className="dash-action" disabled={mutation.busy} type="submit">{project ? 'Save project' : 'Create project'}</button>
          {project?.enquiry_id && <Link className="crm-button" to={'/dashboard/enquiries?id=' + project.enquiry_id}>View lead</Link>}
        </div>
        <FormError error={mutation.error} />
      </form>
      {project && <ProjectPublication project={project} onSave={onSave} />}
    </div>
  )
}

export default function CrmProjects() {
  return (
    <CrmRecords type="projects" title="Projects" singular="Project details" createLabel="New project"
      description="Track delivery and publish portfolio work." statuses={PROJECT_STATUSES}
      columns={columns} empty="Create a project or convert an enquiry to start tracking delivery."
      renderDetails={(project, onSave) => <ProjectDetails project={project} onSave={onSave} />} />
  )
}
