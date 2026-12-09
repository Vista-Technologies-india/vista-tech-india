import React from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ShieldAlert, LogOut, ArrowLeft, LayoutDashboard } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import AuthShell from '../components/auth/AuthShell'

function getDeniedCopy(reason, requiredRole, customMessage) {
  switch (reason) {
    case 'inactive':
      return {
        title: 'Account Inactive',
        subtitle:
          'Your Vista Technologies team account is currently inactive. Contact an Administrator to activate your access.',
      }
    case 'no-profile':
      return {
        title: 'Profile Not Found',
        subtitle:
          'No active team profile was found for this account. Contact an Administrator if you believe this is an error.',
      }
    case 'no-role':
      return {
        title: 'No Assigned Role',
        subtitle:
          'Your account does not currently have an Admin or Editor role assigned. Access is restricted until a role is granted.',
      }
    case 'unauthorized-role':
      return {
        title: 'Access Restricted',
        subtitle: `You do not have permission to open the ${
          requiredRole === 'admin' ? 'Admin' : 'Editor'
        } workspace with your assigned role.`,
      }
    case 'access-error':
      return {
        title: 'Verification Failed',
        subtitle:
          customMessage ||
          'We could not verify your account permissions with Supabase at this time.',
      }
    default:
      return {
        title: 'Access Denied',
        subtitle:
          'You do not have permission to access this internal Vista Technologies route.',
      }
  }
}

export default function TeamAccessDeniedPage() {
  const { user, roles, isActive, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const state = location.state || {}
  const copy = getDeniedCopy(state.reason, state.requiredRole, state.message)
  const canReturnToOwnWorkspace = user && isActive && roles.length > 0

  const handleSignOut = async () => {
    await signOut()
    navigate('/team-login', { replace: true })
  }

  return (
    <AuthShell
      eyebrow="ACCESS CONTROL"
      title={copy.title}
      subtitle={copy.subtitle}
    >
      <div className="auth-error-box" role="alert">
        <ShieldAlert size={18} aria-hidden="true" />
        <span>Access blocked by Vista Technologies role and account verification.</span>
      </div>

      {user && (
        <div className="auth-denied-meta">
          <span>Signed-in account: {user.email}</span>
          <span>
            Assigned roles: {roles.length > 0 ? roles.join(', ') : 'None'}
          </span>
        </div>
      )}

      <div className="auth-actions-stack">
        {canReturnToOwnWorkspace && (
          <Link to="/team-access" className="auth-submit-btn">
            <LayoutDashboard size={16} aria-hidden="true" />
            <span>Go to My Workspace</span>
          </Link>
        )}

        {user ? (
          <button
            type="button"
            className="auth-secondary-btn"
            onClick={handleSignOut}
          >
            <LogOut size={15} aria-hidden="true" />
            <span>Sign Out &amp; Switch Account</span>
          </button>
        ) : (
          <Link to="/team-login" className="auth-submit-btn">
            <span>Go to Team Login</span>
          </Link>
        )}

        <Link to="/" className="auth-secondary-btn">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Return to Public Website</span>
        </Link>
      </div>
    </AuthShell>
  )
}
