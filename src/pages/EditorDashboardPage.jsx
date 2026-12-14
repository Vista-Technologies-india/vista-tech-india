import React, { useCallback } from 'react'
import { FolderGit2, Plus } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getDisplayName } from '../lib/authService'
import { crmDate, submissionStatusLabel } from '../lib/crmFormat'
import { getEditorOverview } from '../lib/crmService'
import DashboardLayout from '../components/dashboard/DashboardLayout'
import CrmSubmissions from '../components/dashboard/CrmSubmissions'
import { LoadStatus, StatusBadge } from '../components/dashboard/CrmUI'
import { useCrmQuery } from '../components/dashboard/useCrm'

const EDITOR_NAV_ITEMS = [
  { id: 'submissions', to: '/team/editor', label: 'Editor Dashboard', icon: FolderGit2 },
]

const METRIC_CARDS = [
  { status: 'draft', label: 'Drafts' },
  { status: 'pending', label: 'Pending Review' },
  { status: 'approved', label: 'Approved' },
  { status: 'rejected', label: 'Needs Revision' },
]

export default function EditorDashboardPage() {
  const { user, profile, isActive } = useAuth()
  const [params, setParams] = useSearchParams()
  const activeStatus = params.get('status') || ''

  const loadOverview = useCallback(
    (signal) => getEditorOverview(user.id, signal),
    [user.id]
  )
  const overview = useCrmQuery(loadOverview)

  function openSubmission(id) {
    const next = new URLSearchParams(params)
    if (id) next.set('id', id)
    else next.delete('id')
    setParams(next)
  }

  function toggleStatusFilter(status) {
    const next = new URLSearchParams(params)
    if (activeStatus === status) next.delete('status')
    else next.set('status', status)
    setParams(next, { replace: true })
  }

  const displayName = getDisplayName(profile, user)
  const accountEmail = profile?.email || user?.email || '—'

  return (
    <DashboardLayout
      roleLabel="Editor"
      heading="Editor Workspace"
      subheading="Vista Technologies CRM"
      navItems={EDITOR_NAV_ITEMS}
    >
      <div className="dash-overview crm-stack">
        <section className="dash-welcome" aria-labelledby="editor-welcome-heading">
          <div>
            <h2 id="editor-welcome-heading">Welcome, {displayName}</h2>
            <p>Create case-study drafts, submit work for Admin review, and track approval status.</p>
            <div className="dash-welcome-meta">
              <span>Account: {accountEmail}</span>
              <span>Role: Editor</span>
              <span>Status: {isActive ? 'Active' : 'Inactive'}</span>
            </div>
          </div>
          <button
            type="button"
            className="dash-action"
            onClick={() => openSubmission('new')}
          >
            <Plus size={16} aria-hidden="true" />
            New Submission
          </button>
        </section>

        <LoadStatus query={overview}>
          {overview.data && (
            <>
              <section className="dash-stats-strip" aria-label="Submission summary">
                {METRIC_CARDS.map(({ status, label }) => {
                  const isFiltered = activeStatus === status
                  return (
                    <button
                      type="button"
                      key={status}
                      className={`dash-stat-box crm-stat-link${isFiltered ? ' crm-stat-link--active' : ''}`}
                      onClick={() => toggleStatusFilter(status)}
                      aria-pressed={isFiltered}
                    >
                      <span className="dash-stat-box__label">{label}</span>
                      <span className="dash-stat-box__value">{overview.data.counts[status] ?? 0}</span>
                    </button>
                  )
                })}
              </section>

              <section className="dash-card" aria-labelledby="editor-recent-heading">
                <header className="crm-section-header">
                  <div>
                    <h2 className="dash-card__title" id="editor-recent-heading">Recent submissions</h2>
                    <p className="dash-card__desc">Your latest drafts, pending reviews, and Admin feedback.</p>
                  </div>
                  {activeStatus && (
                    <button
                      type="button"
                      className="crm-button crm-button--sm"
                      onClick={() => toggleStatusFilter(activeStatus)}
                    >
                      Show all statuses
                    </button>
                  )}
                </header>

                {overview.data.recent.length === 0 ? (
                  <p className="dash-card__desc">No submissions yet. Select New Submission to create your first draft.</p>
                ) : (
                  <ul className="crm-recent-list">
                    {overview.data.recent.map((row) => (
                      <li key={row.id}>
                        <div>
                          <button
                            type="button"
                            className="crm-recent-item-btn"
                            onClick={() => openSubmission(row.id)}
                          >
                            {row.title}
                          </button>
                          <small>
                            Updated {crmDate(row.updated_at)}
                            {row.status === 'rejected' && row.review_note ? ` · Feedback: ${row.review_note.slice(0, 90)}${row.review_note.length > 90 ? '…' : ''}` : ''}
                          </small>
                        </div>
                        <StatusBadge status={row.status} label={submissionStatusLabel(row.status)} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </LoadStatus>

        <CrmSubmissions editor onRecordsChange={overview.reload} />
      </div>
    </DashboardLayout>
  )
}
