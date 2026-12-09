import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck, FileEdit, ChevronRight, LogOut } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import { getDisplayName } from '../lib/authService'
import AuthShell from '../components/auth/AuthShell'

export default function TeamChooseRolePage() {
  const { user, profile, roles, selectRole, signOut } = useAuth()
  const navigate = useNavigate()

  const displayName = getDisplayName(profile, user)

  const handleChoose = (role) => {
    const ok = selectRole(role)
    if (ok) {
      navigate(role === 'admin' ? '/team/admin' : '/team/editor', { replace: true })
    }
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/team-login', { replace: true })
  }

  return (
    <AuthShell
      eyebrow="MULTI-ROLE ACCESS"
      title="Select Workspace Role"
      subtitle={`Signed in as ${displayName}. Choose which Vista Technologies workspace to open.`}
    >
      <div className="role-choice-list">
        {roles.includes('admin') && (
          <button
            type="button"
            className="role-choice-btn"
            onClick={() => handleChoose('admin')}
          >
            <div className="role-choice-btn__left">
              <div className="role-choice-btn__icon">
                <ShieldCheck size={20} aria-hidden="true" />
              </div>
              <div>
                <span className="role-choice-btn__title">Admin Dashboard</span>
                <span className="role-choice-btn__desc">
                  Platform governance, services oversight, and future approvals.
                </span>
              </div>
            </div>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        )}

        {roles.includes('editor') && (
          <button
            type="button"
            className="role-choice-btn"
            onClick={() => handleChoose('editor')}
          >
            <div className="role-choice-btn__left">
              <div className="role-choice-btn__icon">
                <FileEdit size={20} aria-hidden="true" />
              </div>
              <div>
                <span className="role-choice-btn__title">Editor Dashboard</span>
                <span className="role-choice-btn__desc">
                  Content preparation and project submission workspace.
                </span>
              </div>
            </div>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="auth-actions-stack">
        <button
          type="button"
          className="auth-secondary-btn"
          onClick={handleLogout}
        >
          <LogOut size={15} aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </AuthShell>
  )
}
