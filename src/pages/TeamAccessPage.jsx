import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import AuthShell from '../components/auth/AuthShell'

export default function TeamAccessPage() {
  const { user, profile, roles, isActive, selectedRole, loading, accessError } = useAuth()

  if (loading) {
    return (
      <AuthShell
        eyebrow="TEAM ACCESS"
        title="Resolving Workspace"
        subtitle="Checking your account status and assigned role permissions."
      >
        <div className="auth-loading-state" role="status" aria-live="polite">
          <span className="auth-spinner" aria-hidden="true" />
          <span>Verifying profile and roles...</span>
        </div>
      </AuthShell>
    )
  }

  if (!user) {
    return <Navigate to="/team-login" replace />
  }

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

  if (roles.length > 1) {
    if (selectedRole === 'admin') return <Navigate to="/team/admin" replace />
    if (selectedRole === 'editor') return <Navigate to="/team/editor" replace />
    return <Navigate to="/team-choose-role" replace />
  }

  if (roles[0] === 'admin') {
    return <Navigate to="/team/admin" replace />
  }

  if (roles[0] === 'editor') {
    return <Navigate to="/team/editor" replace />
  }

  return (
    <Navigate
      to="/team-access-denied"
      state={{ reason: 'no-role' }}
      replace
    />
  )
}
