
import React from 'react'
import { useAuth } from '../../context/useAuth'
import { getDisplayName } from '../../lib/authService'
import { crmDate, statusLabel } from '../../lib/crmFormat'

export default function CrmSettings() {
  const { user, profile, roles, isActive, session } = useAuth()
  const expiresAt = session?.expires_at ? session.expires_at * 1000 : null

  return (
    <div className="crm-stack">
      <section className="dash-card">
        <h2 className="dash-card__title">Your account</h2>
        <dl className="crm-facts">
          <div><dt>Name</dt><dd>{getDisplayName(profile, user)}</dd></div>
          <div><dt>Sign-in email</dt><dd>{user.email}</dd></div>
          <div><dt>Account status</dt><dd>{isActive ? 'Active' : 'Inactive'}</dd></div>
          <div><dt>Assigned roles</dt><dd>{roles.map(statusLabel).join(', ')}</dd></div>
          <div><dt>Last sign-in</dt><dd>{crmDate(user.last_sign_in_at)}</dd></div>
          <div><dt>Current session refresh due</dt><dd>{crmDate(expiresAt)}</dd></div>
        </dl>
      </section>
      <section className="dash-card">
        <h2 className="dash-card__title">Workspace</h2>
        <p className="dash-card__desc">Vista Technologies CRM uses Supabase Auth. To end this session, choose Logout in the sidebar.</p>
      </section>
    </div>
  )
}
