
import React, { useState } from 'react'
import { SERVICES_SECTION_CONTENT } from '../../data/servicesData'
import { WEBSITE_COPY } from '../../data/websiteContent'
import {
  crmInputError, getServiceOverrides, getWebsiteContent, publishContent,
  resetServiceOverride, saveContentDraft, saveServiceOverride,
} from '../../lib/crmService'
import { crmDate } from '../../lib/crmFormat'
import { CrmDialog, Field, FormError, LoadStatus } from './CrmUI'
import { useCrmMutation, useCrmQuery } from './useCrm'

function saveText(value, min, message) {
  const text = value.trim()
  if (text.length < min) throw crmInputError(message)
  return text
}

function ServiceForm({ service, index, override, onSave }) {
  const mutation = useCrmMutation(onSave)

  function save(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    mutation.run(() => saveServiceOverride(service.id, override?.updated_at, {
      title: saveText(form.get('title'), 2, 'Enter a service title.'),
      short_title: saveText(form.get('short_title'), 1, 'Enter a short orbit label.'),
      description: saveText(form.get('description'), 10, 'Enter a description of at least ten characters.'),
      position: Number(form.get('position')),
      enabled: form.has('enabled'),
    }), 'Service changes saved to the public website.')
  }

  return (
    <form className="crm-form" onSubmit={save}>
      <fieldset className="crm-fields" disabled={mutation.busy}>
        <Field label="Service title" wide>
          <input name="title" required minLength={2} maxLength={120} defaultValue={override?.title ?? service.title} />
        </Field>
        <Field label="Orbit label"><input name="short_title" required maxLength={16} defaultValue={override?.short_title ?? service.shortTitle} /></Field>
        <Field label="Display order (1–6)">
          <input name="position" type="number" required min={1} max={6} step={1} defaultValue={override?.position ?? index + 1} />
        </Field>
        <Field label="Description" wide>
          <textarea name="description" rows={4} required minLength={10} maxLength={360} defaultValue={override?.description ?? service.description} />
        </Field>
        <label className="crm-checkbox"><input type="checkbox" name="enabled" defaultChecked={override?.enabled ?? true} /> Show on website</label>
      </fieldset>
      <div className="crm-actions">
        <button className="dash-action" type="submit" disabled={mutation.busy}>Save live changes</button>
        {override && (
          <button className="crm-button" type="button" disabled={mutation.busy} onClick={() => {
            if (window.confirm('Restore the original public service copy and order?')) {
              mutation.run(() => resetServiceOverride(service.id, override.updated_at), 'Original service restored.')
            }
          }}>Restore default</button>
        )}
      </div>
      <FormError error={mutation.error} />
    </form>
  )
}

export function CrmServices() {
  const query = useCrmQuery(getServiceOverrides)
  const [selection, setSelection] = useState(null)
  const [notice, setNotice] = useState('')
  const defaults = SERVICES_SECTION_CONTENT.items
  const settings = new Map(query.data?.map((entry) => [entry.service_id, entry]))
  const services = defaults.map((service, index) => ({ service, index, override: settings.get(service.id) }))
    .sort((a, b) => (a.override?.position ?? a.index + 1) - (b.override?.position ?? b.index + 1) || a.index - b.index)
  const current = services.find(({ service }) => service.id === selection)

  function saved(message) {
    setNotice(message)
    setSelection(null)
    query.reload()
  }

  return (
    <section className="dash-card crm-module">
      <h2 className="dash-card__title">Service catalogue</h2>
      <p className="dash-card__desc">Edit the six services used in the public showcase and contact form. Equal display positions keep their original order.</p>
      {notice && <p className="crm-success" role="status">{notice}</p>}
      <LoadStatus query={query}>
        {query.data && (
          <ul className="crm-maintenance-list">
            {services.map(({ service, index, override }) => (
              <li key={service.id}>
                <div>
                  <h3>{override?.title ?? service.title}</h3>
                  <p>Position {override?.position ?? index + 1} · {override?.enabled === false ? 'Hidden' : 'Visible'}</p>
                </div>
                <button className="crm-button" type="button" aria-label={'Edit ' + service.title}
                  onClick={() => { setNotice(''); setSelection(service.id) }}>Edit</button>
              </li>
            ))}
          </ul>
        )}
      </LoadStatus>
      {current && query.data && (
        <CrmDialog title="Edit service" description="Saving updates the public catalogue immediately." onClose={() => setSelection(null)}>
          <ServiceForm {...current} onSave={saved} />
        </CrmDialog>
      )}
    </section>
  )
}

function CopyForm({ entry, onSave }) {
  const definition = WEBSITE_COPY[entry.content_key]
  const mutation = useCrmMutation(onSave)
  const savedText = entry.draft_text ?? definition.text
  const [text, setText] = useState(savedText)
  const dirty = text.trim() !== savedText

  function save(event) {
    event.preventDefault()
    mutation.run(() => saveContentDraft(entry, saveText(text, 10, 'Enter at least ten characters of copy.')), 'Content draft saved.')
  }

  return (
    <div className="crm-stack">
      <form className="crm-form" onSubmit={save}>
        <Field label="Draft text">
          <textarea rows={5} value={text} onChange={(event) => setText(event.target.value)}
            required minLength={10} maxLength={320} disabled={mutation.busy} />
        </Field>
        <div className="crm-actions">
          <button className="dash-action" type="submit" disabled={mutation.busy || !dirty}>Save draft</button>
          <button className="crm-button" type="button"
            disabled={mutation.busy || dirty || entry.draft_text == null || entry.draft_text === entry.published_text}
            onClick={() => mutation.run(() => publishContent(entry, true), 'Website copy published.')}>Publish saved draft</button>
          {entry.published_at && (
            <button className="crm-button" type="button" disabled={mutation.busy} onClick={() => {
              if (window.confirm('Restore the default website copy for visitors?')) {
                mutation.run(() => publishContent(entry, false), 'Default website copy restored.')
              }
            }}>Restore live default</button>
          )}
        </div>
        <FormError error={mutation.error} />
      </form>
      <div>
        <h3>Live copy{entry.published_at && ' · ' + crmDate(entry.published_at)}</h3>
        <p className="crm-detail-text">{entry.published_text ?? definition.text}</p>
      </div>
    </div>
  )
}

export function CrmContent() {
  const query = useCrmQuery(getWebsiteContent)
  const [selection, setSelection] = useState(null)
  const [notice, setNotice] = useState('')
  const current = query.data?.find((entry) => entry.content_key === selection)

  function saved(message) {
    setNotice(message)
    query.reload()
  }

  return (
    <section className="dash-card crm-module">
      <h2 className="dash-card__title">Website copy</h2>
      <p className="dash-card__desc">Draft, preview, and publish plain-text copy for the contact section and footer.</p>
      {!selection && notice && <p className="crm-success" role="status">{notice}</p>}
      <LoadStatus query={query}>
        {query.data?.length === 0 && <p className="crm-state">No editable content areas were found.</p>}
        {query.data?.length > 0 && (
          <ul className="crm-maintenance-list">
            {query.data.map((entry) => (
              <li key={entry.content_key}>
                <div>
                  <h3>{WEBSITE_COPY[entry.content_key].label}</h3>
                  <p>{entry.published_text ? 'Custom copy live' : 'Default copy live'}
                    {entry.draft_text && entry.draft_text !== entry.published_text ? ' · Draft available' : ''}</p>
                </div>
                <button className="crm-button" type="button" aria-label={'Edit ' + WEBSITE_COPY[entry.content_key].label}
                  onClick={() => { setNotice(''); setSelection(entry.content_key) }}>Edit</button>
              </li>
            ))}
          </ul>
        )}
      </LoadStatus>
      {selection && (
        <CrmDialog title={WEBSITE_COPY[selection].label} description="Save changes as a draft, then publish when ready."
          onClose={() => setSelection(null)}>
          {notice && <p className="crm-success" role="status">{notice}</p>}
          <LoadStatus query={query}>
            {current && <CopyForm entry={current} onSave={saved} />}
          </LoadStatus>
        </CrmDialog>
      )}
    </section>
  )
}
