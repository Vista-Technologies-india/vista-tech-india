
import React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { statusLabel } from '../../lib/crmFormat'
import './CrmUI.css'

export function StatusBadge({ status, label }) {
  return <span className={'crm-status crm-status--' + status}>{label || statusLabel(status)}</span>
}

export function LoadStatus({ query, children }) {
  if (query.loading) return <p className="crm-state" role="status">Loading…</p>
  if (query.error) {
    return (
      <div className="crm-state">
        <p role="alert">{query.error}</p>
        <button className="crm-button" type="button" onClick={query.reload}>Retry</button>
      </div>
    )
  }
  return children
}

export function CrmDialog({ title, description, onClose, children }) {
  const opener = React.useRef(null)
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="crm-dialog-overlay" />
        <Dialog.Content
          className="crm-dialog"
          onOpenAutoFocus={() => { opener.current = document.activeElement }}
          onCloseAutoFocus={(event) => {
            if (opener.current instanceof HTMLElement && opener.current.isConnected) {
              event.preventDefault()
              opener.current.focus()
            }
          }}
        >
          <header className="crm-dialog-header">
            <div>
              <Dialog.Title>{title}</Dialog.Title>
              <Dialog.Description>{description}</Dialog.Description>
            </div>
            <Dialog.Close className="crm-button crm-icon-button" aria-label="Close details"><X size={20} /></Dialog.Close>
          </header>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function Field({ label, children, wide = false }) {
  return <label className={wide ? 'crm-field crm-field--wide' : 'crm-field'}><span>{label}</span>{children}</label>
}

export function StatusOptions({ options, formatLabel = statusLabel }) {
  return options.map((status) => <option key={status} value={status}>{formatLabel(status)}</option>)
}

export function FormError({ error }) {
  return error && <p className="crm-form-error" role="alert">{error}</p>
}

export function RecordTable({ columns, rows, onOpen, page, hasNext, onPage, empty }) {
  if (!rows.length && page === 0) return <p className="crm-state">{empty}</p>

  return (
    <>
      {rows.length > 0 && (
        <div className="crm-table-scroll" tabIndex={0} role="region" aria-label="Records">
          <table className="crm-table">
            <thead><tr>{columns.map(({ label }) => <th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  {columns.map(({ label, value }, index) => index === 0 ? (
                    <th key={label} scope="row">
                      <button type="button" className="crm-record-link" onClick={() => onOpen(row.id)}>{value(row)}</button>
                    </th>
                  ) : <td key={label}>{value(row, onOpen)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length === 0 && <p className="crm-state">There are no records on this page.</p>}
      {(page > 0 || hasNext) && (
        <nav className="crm-pagination" aria-label="Pagination">
          <button className="crm-button" type="button" onClick={() => onPage(page - 1)} disabled={page === 0}>
            <ArrowLeft size={16} aria-hidden="true" /> Previous
          </button>
          <span>Page {page + 1}</span>
          <button className="crm-button" type="button" onClick={() => onPage(page + 1)} disabled={!hasNext}>
            Next <ArrowRight size={16} aria-hidden="true" />
          </button>
        </nav>
      )}
    </>
  )
}
