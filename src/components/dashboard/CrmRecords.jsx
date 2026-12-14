
import React, { useCallback, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { getCrmRecord, listCrmRecords } from '../../lib/crmService'
import { statusLabel } from '../../lib/crmFormat'
import { useCrmQuery } from './useCrm'
import { CrmDialog, LoadStatus, RecordTable, StatusOptions } from './CrmUI'

function RecordDetails({ type, id, authorId, render, onSave }) {
  const load = useCallback((signal) => getCrmRecord(type, id, signal, authorId), [type, id, authorId])
  const detail = useCrmQuery(load)

  function saved(message, savedId) {
    onSave(message, savedId)
    if (savedId !== null) detail.reload()
  }

  return (
    <LoadStatus query={detail}>
      {detail.data && render(detail.data, saved)}
    </LoadStatus>
  )
}

export default function CrmRecords({
  type, title, description, singular, statuses, columns, authorId,
  renderDetails, createLabel, empty, formatStatus = statusLabel, onRecordsChange,
}) {
  const [params, setParams] = useSearchParams()
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState('')
  const selection = params.get('id')
  const filter = params.get('status')
  const status = statuses.includes(filter) ? filter : ''
  const [pageState, setPageState] = useState({ status, page: 0 })
  const page = pageState.status === status ? pageState.page : 0
  const setPage = useCallback((nextPage) => setPageState({ status, page: nextPage }), [status])
  const load = useCallback((signal) => listCrmRecords(type, { search, status, page, authorId }, signal),
    [type, search, status, page, authorId])
  const query = useCrmQuery(load)

  function open(id, replace = false) {
    const next = new URLSearchParams(params)
    if (id) next.set('id', id)
    else next.delete('id')
    setParams(next, { replace })
    setNotice('')
  }

  function changeStatus(value) {
    const next = new URLSearchParams(params)
    if (value) next.set('status', value)
    else next.delete('status')
    setPage(0)
    setParams(next, { replace: true })
  }

  function saved(message, id) {
    if (id === null) open(null, true)
    else if (selection === 'new' && id) open(id, true)
    setNotice(message)
    query.reload()
    onRecordsChange?.()
  }

  return (
    <>
      <section className="dash-card crm-module">
        <header className="crm-section-header">
          <div>
            <h2 className="dash-card__title">{title}</h2>
            <p className="dash-card__desc">{description}</p>
          </div>
          {createLabel && (
            <button className="dash-action" type="button" onClick={() => open('new')}>
              <Plus size={16} aria-hidden="true" />{createLabel}
            </button>
          )}
        </header>

        <div className="crm-controls">
          <form className="crm-search" onSubmit={(event) => {
            event.preventDefault()
            setPage(0)
            setSearch(searchInput.trim())
          }}>
            <input aria-label={'Search ' + title.toLowerCase()} type="search" value={searchInput}
              maxLength={120} placeholder="Search records" onChange={(event) => {
                setSearchInput(event.target.value)
                if (!event.target.value) {
                  setPage(0)
                  setSearch('')
                }
              }} />
            <button className="crm-button" type="submit"><Search size={16} aria-hidden="true" /> Search</button>
          </form>
          <label className="crm-filter">
            <span>Status</span>
            <select value={status} onChange={(event) => changeStatus(event.target.value)}>
              <option value="">All statuses</option>
              <StatusOptions options={statuses} formatLabel={formatStatus} />
            </select>
          </label>
        </div>

        {!selection && notice && <p className="crm-success" role="status">{notice}</p>}
        <LoadStatus query={query}>
          {query.data && (
            <RecordTable columns={columns} rows={query.data.rows} onOpen={open}
              empty={search || status ? 'No records match these filters.' : empty}
              page={page} hasNext={query.data.hasNext} onPage={setPage} />
          )}
        </LoadStatus>
      </section>

      {selection && (
        <CrmDialog
          title={selection === 'new' && createLabel ? createLabel : singular}
          description={description}
          onClose={() => open(null, true)}
        >
          {notice && <p className="crm-success" role="status">{notice}</p>}
          {selection === 'new' && createLabel
            ? renderDetails(null, saved)
            : <RecordDetails key={selection} type={type} id={selection} authorId={authorId}
                render={renderDetails} onSave={saved} />}
        </CrmDialog>
      )}
    </>
  )
}
