import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import AuthShell from './AuthShell'

export default function ProtectedRoute({
  children,
  requiredRole,
  requireMultiRole = false,
  allowPendingAccess = false,
}) {
  const { user, profile, roles, isActive, loading, accessError } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <AuthShell
        eyebrow="TEAM ACCESS"
        title="Verifying Credentials"
        subtitle="Checking session integrity and assigned permissions."
      >
        <div className="auth-loading-state" role="status" aria-live="polite">
          <span className="auth-spinner" aria-hidden="true" />
          <span>Synchronizing with Vista authentication...</span>
        </div>
      </AuthShell>
    )
  }

  if (!user) {
    return <Navigate to="/team-login" state={{ from: location.pathname }} replace />
  }

  if (!allowPendingAccess) {
    if (accessError) {
      return (
        <Navigate
          to="/team-access-denied"
          state={{ reason: 'access-error', message: accessError }}
          replace
        />
      )
    }

    if (!profile) {
      return (
        <Navigate
          to="/team-access-denied"
          state={{ reason: 'no-profile' }}
          replace
        />
      )
    }

    if (!isActive) {
      return (
        <Navigate
          to="/team-access-denied"
          state={{ reason: 'inactive' }}
          replace
        />
      )
    }

    if (roles.length === 0) {
      return (
        <Navigate
          to="/team-access-denied"
          state={{ reason: 'no-role' }}
          replace
        />
      )
    }
  }

  if (requireMultiRole && roles.length <= 1) {
    return <Navigate to="/team-access" replace />
  }

  if (requiredRole && !roles.includes(requiredRole)) {
    return (
      <Navigate
        to="/team-access-denied"
        state={{ reason: 'unauthorized-role', requiredRole }}
        replace
      />
    )
  }

  return children
}
