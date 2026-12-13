import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import AuthShell from '../components/auth/AuthShell'
import EditorAccessOnboarding from '../components/auth/EditorAccessOnboarding'

export default function TeamAccessPage() {
  const { user, profile, roles, isActive, loading, accessError } = useAuth()

  const location = useLocation()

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
    const failedOAuth = new URLSearchParams(location.search).has('error') ||
      new URLSearchParams(location.hash.slice(1)).has('error')
    return (
      <Navigate to="/team-login" replace
        state={failedOAuth ? { oauthError: 'Google sign-in was cancelled or could not be completed.' } : undefined} />
    )
  }

  if (accessError) {
    return (
      <Navigate
        to="/team-access-denied"
        state={{ reason: 'access-error' }}
        replace
      />
    )
  }

  if (roles.length === 0) {
    return <EditorAccessOnboarding key={user.id} />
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

  return <Navigate to={roles.includes('admin') ? '/dashboard' : '/team/editor'} replace />
}
