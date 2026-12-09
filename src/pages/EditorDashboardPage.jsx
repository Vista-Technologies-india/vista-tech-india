import React, { useState } from 'react'
import {
  LayoutDashboard,
  FilePlus2,
  FolderGit2,
  Image,
} from 'lucide-react'
import { useAuth } from '../context/useAuth'
import { getDisplayName } from '../lib/authService'
import DashboardLayout from '../components/dashboard/DashboardLayout'

const EDITOR_NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, upcoming: false },
  { id: 'submit-project', label: 'Submit Project', icon: FilePlus2, upcoming: true },
  { id: 'my-submissions', label: 'My Submissions', icon: FolderGit2, upcoming: true },
  { id: 'media-assets', label: 'Media Assets', icon: Image, upcoming: true },
]

export default function EditorDashboardPage() {
  const { user, profile, roles, isActive } = useAuth()
  const [activeNavId, setActiveNavId] = useState('overview')

  const displayName = getDisplayName(profile, user)
  const selectedNav = EDITOR_NAV_ITEMS.find((n) => n.id === activeNavId)

  return (
    <DashboardLayout
      roleLabel="Editor"
      heading="Editor Dashboard"
      subheading="Vista Technologies content & project submission workspace"
      navItems={EDITOR_NAV_ITEMS}
      activeNavId={activeNavId}
      onSelectNav={setActiveNavId}
    >
      <div className="dash-stats-strip" aria-label="Editor Workspace Summary">
        <div className="dash-stat-box">
          <span className="dash-stat-box__label">WORKSPACE ROLE</span>
          <span className="dash-stat-box__value dash-stat-box__value--orange">
            Editor
          </span>
        </div>
        <div className="dash-stat-box">
          <span className="dash-stat-box__label">ACCOUNT STATUS</span>
          <span className="dash-stat-box__value">
            {isActive ? 'Active' : 'Inactive'}
          </span>
        </div>
        <div className="dash-stat-box">
          <span className="dash-stat-box__label">ASSIGNED ROLES</span>
          <span className="dash-stat-box__value">{roles.length}</span>
        </div>
        <div className="dash-stat-box">
          <span className="dash-stat-box__label">ADMIN CONTROLS</span>
          <span className="dash-stat-box__value">Restricted</span>
        </div>
      </div>

      <div className="dash-grid">
        <section className="dash-card dash-card--full" aria-labelledby="editor-account-heading">
          <h2 id="editor-account-heading" className="dash-card__title">
            Logged-In Editor Account
          </h2>
          <dl className="dash-info-list">
            <div className="dash-info-item">
              <dt>Name</dt>
              <dd>{displayName}</dd>
            </div>
            <div className="dash-info-item">
              <dt>Email</dt>
              <dd>{user?.email || '—'}</dd>
            </div>
            <div className="dash-info-item">
              <dt>Account Status</dt>
              <dd>
                <span className="dash-badge">{isActive ? 'Active' : 'Inactive'}</span>
              </dd>
            </div>
            <div className="dash-info-item">
              <dt>Assigned Roles</dt>
              <dd>{roles.join(', ')}</dd>
            </div>
          </dl>
        </section>

        <section className="dash-card">
          <h2 className="dash-card__title">
            {selectedNav?.upcoming
              ? `${selectedNav.label} (Planned Phase 2)`
              : 'Editor Workspace Ready'}
          </h2>
          <p className="dash-card__desc">
            {selectedNav?.upcoming
              ? `The ${selectedNav.label} workflow will be enabled in the next phase once Our Works tables and Storage buckets are added.`
              : 'Authentication, active profile verification, and Editor route protection are active.'}
          </p>
        </section>

        <section className="dash-card">
          <h2 className="dash-card__title">Role Scope &amp; Permissions</h2>
          <p className="dash-card__desc">
            Editor accounts are restricted to content &amp; submission workflows and do not receive Administrator controls, Team &amp; Roles access, or Admin-only endpoints.
          </p>
        </section>
      </div>
    </DashboardLayout>
  )
}
