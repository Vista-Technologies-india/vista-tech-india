import React, { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle2, LogIn } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import AuthShell from '../components/auth/AuthShell'
import { signInWithGoogle } from '../lib/authService'

export default function TeamLoginPage() {
  const { user, loading: authLoading, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [googlePending, setGooglePending] = useState(false)

  const requestedPath = location.state?.from
  const destination = location.pathname === '/login' &&
    typeof requestedPath === 'string' &&
    /^\/dashboard(?:[/?#]|$)/.test(requestedPath)
    ? requestedPath
    : '/team-access'

  const statusMessage = location.state?.statusMessage || ''

  // If already logged in once auth check settles, resolve access automatically
  if (!authLoading && user) {
    return <Navigate to={destination} replace />
  }

  const handleGoogle = async () => {
    if (submitting || googlePending) return
    setGooglePending(true)
    setErrorMsg('')
    try {
      const { data, error } = await signInWithGoogle()
      if (error || !data?.url) throw error || new Error('Google sign-in URL unavailable')
    } catch {
      setErrorMsg('Could not start Google sign-in. Please try again.')
      setGooglePending(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || googlePending) return
    setErrorMsg('')

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your team email address and password.')
      return
    }

    setSubmitting(true)
    const { error } = await signIn(email, password)
    setSubmitting(false)

    if (error) {
      const msg = error.message || 'Authentication failed. Please check your credentials.'
      setErrorMsg(
        msg.toLowerCase().includes('invalid login credentials')
          ? 'Invalid email or password. Please verify your team credentials.'
          : 'Sign-in failed. Check your credentials or try again shortly.'
      )
      return
    }

    navigate(destination, { replace: true })
  }

  return (
    <AuthShell
      eyebrow="INTERNAL TEAM PORTAL"
      title="Team Sign In"
      subtitle="Sign in to your Vista Technologies team account."
      footerNote="Signed-in users can request Editor access for administrator review."
    >
      {authLoading ? (
        <div className="auth-loading-state" role="status" aria-live="polite">
          <span className="auth-spinner" aria-hidden="true" />
          <span>Checking active session...</span>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {statusMessage && !errorMsg && (
            <div className="auth-success-box" role="status">
              <CheckCircle2 size={17} aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          {(errorMsg || location.state?.oauthError) && (
            <div className="auth-error-box" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{errorMsg || location.state.oauthError}</span>
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="team-email" className="auth-label">
              Email Address
            </label>
            <div className="auth-input-wrap">
              <Mail size={16} className="auth-input-icon" aria-hidden="true" />
              <input
                id="team-email"
                type="email"
                autoComplete="email"
                placeholder="name@vistatechnologies.in"
                className="auth-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting || googlePending}
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="team-password" className="auth-label">
              Password
            </label>
            <div className="auth-input-wrap">
              <Lock size={16} className="auth-input-icon" aria-hidden="true" />
              <input
                id="team-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                className="auth-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting || googlePending}
                required
              />
              <button
                type="button"
                className="auth-toggle-pw"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                disabled={submitting || googlePending}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <div className="auth-field-footer">
              <Link to="/team-forgot-password" className="auth-inline-link">
                Forgot Password?
              </Link>
            </div>
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={submitting || googlePending}
          >
            {submitting ? (
              <>
                <span className="auth-spinner" aria-hidden="true" />
                <span>Authenticating...</span>
              </>
            ) : (
              <>
                <LogIn size={16} aria-hidden="true" />
                <span>Sign In to Workspace</span>
              </>
            )}
          </button>
          <button type="button" className="auth-secondary-btn" onClick={handleGoogle}
            disabled={submitting || googlePending}>
            {googlePending ? 'Opening Google sign-in…' : 'Continue with Google'}
          </button>
        </form>
      )}
    </AuthShell>
  )
}
