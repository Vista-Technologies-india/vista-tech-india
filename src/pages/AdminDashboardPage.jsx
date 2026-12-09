import React, { useState } from 'react'
import {
  LayoutDashboard,
  Layers,
  FolderKanban,
  CheckSquare,
  Users,
} from 'lucide-react'
import { useAuth } from '../context/useAuth'
import { getDisplayName } from '../lib/authService'
import DashboardLayout from '../components/dashboard/DashboardLayout'
import TeamManagementPanel from '../components/dashboard/TeamManagementPanel'

const ADMIN_NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, upcoming: false },
  { id: 'services', label: 'Services Management', icon: Layers, upcoming: true },
  { id: 'works', label: 'Works Submissions', icon: FolderKanban, upcoming: true },
  { id: 'approvals', label: 'Approvals Queue', icon: CheckSquare, upcoming: true },
  { id: 'team-roles', label: 'Team & Roles', icon: Users, upcoming: false },
]

export default function AdminDashboardPage() {
  const { user, profile, roles, isActive } = useAuth()
  const [activeNavId, setActiveNavId] = useState('overview')

  const displayName = getDisplayName(profile, user)
  const selectedNav = ADMIN_NAV_ITEMS.find((n) => n.id === activeNavId)

  return (
    <DashboardLayout
      roleLabel="Admin"
      heading={activeNavId === 'team-roles' ? 'Team & Roles' : 'Admin Dashboard'}
      subheading={
        activeNavId === 'team-roles'
          ? 'Invite Editor accounts, inspect roles, and manage account status'
          : 'Vista Technologies internal administration console'
      }
      navItems={ADMIN_NAV_ITEMS}
      activeNavId={activeNavId}
      onSelectNav={setActiveNavId}
    >
      {activeNavId === 'team-roles' ? (
        <TeamManagementPanel />
      ) : (
        <>
          <div className="dash-stats-strip" aria-label="Workspace Summary">
            <div className="dash-stat-box">
              <span className="dash-stat-box__label">ACCESS LEVEL</span>
              <span className="dash-stat-box__value dash-stat-box__value--orange">
                Administrator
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
              <span className="dash-stat-box__label">ACTIVE MODULES</span>
              <span className="dash-stat-box__value">2 / {ADMIN_NAV_ITEMS.length}</span>
            </div>
          </div>

          <div className="dash-grid">
            <section className="dash-card dash-card--full" aria-labelledby="admin-account-heading">
              <h2 id="admin-account-heading" className="dash-card__title">
                Logged-In Administrator Account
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
                  ? `${selectedNav.label} (Planned Phase 2+)`
                  : 'Team Management Ready'}
              </h2>
              <p className="dash-card__desc">
                {selectedNav?.upcoming
                  ? `The ${selectedNav.label} module is scheduled for a later CMS phase. Authentication, role verification, and team management are active.`
                  : 'Invite Editors, assign roles, and activate or deactivate team accounts from the Team & Roles tab.'}
              </p>
              {!selectedNav?.upcoming && (
                <div>
                  <button
                    type="button"
                    className="tm-invite-btn"
                    onClick={() => setActiveNavId('team-roles')}
                  >
                    <Users size={16} aria-hidden="true" />
                    <span>Open Team &amp; Roles</span>
                  </button>
                </div>
              )}
            </section>

            <section className="dash-card">
              <h2 className="dash-card__title">Security &amp; Access Control</h2>
              <p className="dash-card__desc">
                Access is enforced via Supabase session authentication, active profile checks, Row Level Security policies on public.profiles and public.user_roles, and server-side Admin validation in the team-management Edge Function.
              </p>
            </section>
          </div>
        </>
      )}
    </DashboardLayout>
  )
}
