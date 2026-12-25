
import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  crmInputError, getProjectCoverUrl, listApprovedSubmissions, PROJECT_STATUSES, publishProject, publishProjectCopy,
  removeProjectCover, saveProject, uploadProjectCover,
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
  const coverMutation = useCrmMutation(onSave)
  const [coverPath, setCoverPath] = useState(project?.cover_image_path || '')
  const [coverPreview, setCoverPreview] = useState('')
  const [coverFile, setCoverFile] = useState(null)
  const [coverError, setCoverError] = useState('')
  const [coverProgress, setCoverProgress] = useState(0)

  useEffect(() => {
    let active = true
    if (project?.cover_image_path) getProjectCoverUrl(project.cover_image_path).then((url) => {
      if (active) setCoverPreview(url)
    }).catch(() => {})
    return () => { active = false }
  }, [project?.cover_image_path])

  function chooseCover(event) {
    const file = event.target.files?.[0]
    setCoverError('')
    if (!file) return
    if (!['image/webp', 'image/png', 'image/jpeg'].includes(file.type)) {
      setCoverError('Use a WebP, PNG, or JPEG image.')
      event.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setCoverError('The cover image must be 5 MB or smaller.')
      event.target.value = ''
      return
    }
    setCoverFile(file)
    setCoverPreview(URL.createObjectURL(file))
  }

  async function uploadCover() {
    if (!project?.id || !coverFile) return
    setCoverProgress(10)
    const previousPath = coverPath
    const nextPath = await uploadProjectCover(coverFile)
    setCoverProgress(70)
    try {
      await saveProject(project, { cover_image_path: nextPath })
      if (previousPath) await removeProjectCover(previousPath)
      setCoverPath(nextPath)
      setCoverFile(null)
      setCoverProgress(100)
      return nextPath
    } catch (error) {
      await removeProjectCover(nextPath).catch(() => {})
      throw error
    }
  }

  function handleUpload() {
    setCoverError('')
    coverMutation.run(uploadCover, 'Project cover uploaded.')
  }

  function handleRemoveCover() {
    if (!project?.id || !coverPath || !window.confirm('Remove this project cover image?')) return
    setCoverError('')
    coverMutation.run(async () => {
      await saveProject(project, { cover_image_path: null })
      await removeProjectCover(coverPath)
      setCoverPath('')
      setCoverPreview('')
    }, 'Project cover removed.')
  }

  function save(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const fields = Object.fromEntries(['title', 'client_name', 'client_email', 'service', 'description', 'status', 'public_category', 'live_website_url']
      .map((field) => [field, form.get(field).trim()]))
    fields.progress = Number(form.get('progress'))
    fields.display_order = Number(form.get('display_order'))
    fields.live_website_url = fields.live_website_url || null
    fields.start_date = form.get('start_date') || null
    fields.due_date = form.get('due_date') || null

    mutation.run(async () => {
      if (fields.title.length < 2) throw crmInputError('Enter a project title with at least two characters.')
      if (fields.start_date && fields.due_date && fields.due_date < fields.start_date) {
        throw crmInputError('The due date must be on or after the start date.')
      }
      if (fields.live_website_url) {
        try {
          if (new URL(fields.live_website_url).protocol !== 'https:') throw new Error()
        } catch { throw crmInputError('Live website URL must be a valid HTTPS URL.') }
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
          <Field label="Public category"><input name="public_category" maxLength={80} defaultValue={project?.public_category || 'Web Development'} /></Field>
          <Field label="Display order"><input name="display_order" type="number" min={0} max={100000} step={1} defaultValue={project?.display_order ?? 0} /></Field>
          <Field label="Live website URL" wide>
            <input name="live_website_url" type="url" placeholder="https://example.com" defaultValue={project?.live_website_url || ''} />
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
      <section className="crm-cover-manager" aria-labelledby="cover-manager-heading">
        <h3 id="cover-manager-heading">Public project cover</h3>
        <p className="crm-field-hint">Use a 16:9 WebP, PNG, or JPEG up to 5 MB. Upload the project first before adding a cover.</p>
        {coverPreview && <img className="crm-cover-preview" src={coverPreview} alt="Project cover preview" />}
        <label className="crm-button" htmlFor="project-cover-file">Choose cover image</label>
        <input id="project-cover-file" type="file" accept="image/webp,image/png,image/jpeg" onChange={chooseCover} hidden />
        <div className="crm-actions">
          <button className="dash-action" type="button" disabled={!project?.id || !coverFile || coverMutation.busy} onClick={handleUpload}>
            {coverMutation.busy ? 'Uploading cover...' : coverFile ? 'Upload / replace cover' : 'Select an image to upload'}
          </button>
          {coverPath && <button className="crm-button crm-button--danger" type="button" disabled={coverMutation.busy} onClick={handleRemoveCover}>Remove cover</button>}
        </div>
        {coverMutation.busy && <progress className="crm-upload-progress" value={coverProgress || undefined} max="100" aria-label="Cover upload progress" />}
        <FormError error={coverError || coverMutation.error} />
      </section>
      <section className="crm-public-preview" aria-label="Public project card preview">
        <div className="crm-public-preview__label">Public card preview</div>
        {coverPreview && <img src={coverPreview} alt="" />}
        <div className="crm-public-preview__body">
          <span>{project?.public_category || project?.service || 'Web Development'}</span>
          <h3>{project?.public_title || project?.title || 'Project title'}</h3>
          <p>{project?.public_summary || project?.description || 'Add public copy in the publication panel below.'}</p>
          <small>{project?.live_website_url ? 'Explore Live Website ↗' : 'Live website unavailable'}</small>
        </div>
      </section>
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
