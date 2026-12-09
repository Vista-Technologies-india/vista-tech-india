import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  ArrowLeft,
} from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import AuthShell from '../components/auth/AuthShell'

const MIN_PASSWORD_LENGTH = 8

function parseUrlAuthParams() {
  const hashStr = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash
  const hashParams = new URLSearchParams(hashStr)
  const searchParams = new URLSearchParams(window.location.search)

  return {
    error: hashParams.get('error') || searchParams.get('error'),
    errorCode: hashParams.get('error_code') || searchParams.get('error_code'),
    errorDescription:
      hashParams.get('error_description') || searchParams.get('error_description'),
    code: searchParams.get('code'),
    type: hashParams.get('type') || searchParams.get('type'),
    hasAccessToken: Boolean(hashParams.get('access_token')),
  }
}

export default function TeamResetPasswordPage() {
  const navigate = useNavigate()

  const [checkingSession, setCheckingSession] = useState(true)
  const [hasValidRecoverySession, setHasValidRecoverySession] = useState(false)
  const [linkErrorMsg, setLinkErrorMsg] = useState('')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formErrorMsg, setFormErrorMsg] = useState('')
  const [resetDone, setResetDone] = useState(false)

  useEffect(() => {
    let mounted = true
    let timeoutId = null

    const verifyRecovery = async () => {
      const urlInfo = parseUrlAuthParams()

      if (urlInfo.error || urlInfo.errorCode) {
        if (!mounted) return
        const desc = urlInfo.errorDescription
          ? decodeURIComponent(urlInfo.errorDescription.replace(/\+/g, ' '))
          : ''
        const isExpired =
          urlInfo.errorCode === 'otp_expired' ||
          desc.toLowerCase().includes('expired')

        setLinkErrorMsg(
          isExpired
            ? 'This password recovery or invitation link has expired. Please request a new recovery link.'
            : desc || 'This password reset link is invalid or has already been used.'
        )
        setHasValidRecoverySession(false)
        setCheckingSession(false)
        return
      }

      // Handle PKCE ?code= exchange if present in redirect URL
      if (urlInfo.code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(urlInfo.code)
        if (!mounted) return
        if (error || !data?.session) {
          setLinkErrorMsg(
            'This recovery link is invalid or has expired. Please request a new password reset link.'
          )
          setHasValidRecoverySession(false)
          setCheckingSession(false)
          return
        }
        setHasValidRecoverySession(true)
        setCheckingSession(false)
        return
      }

      const { data } = await supabase.auth.getSession()
      if (!mounted) return

      if (data?.session) {
        setHasValidRecoverySession(true)
        setCheckingSession(false)
        return
      }

      // Give Supabase hash-fragment detection a brief window if access_token is present
      if (urlInfo.hasAccessToken) {
        timeoutId = setTimeout(async () => {
          if (!mounted) return
          const retry = await supabase.auth.getSession()
          if (!mounted) return
          if (retry.data?.session) {
            setHasValidRecoverySession(true)
          } else {
            setLinkErrorMsg(
              'This recovery link could not be verified or has expired. Please request a new link.'
            )
          }
          setCheckingSession(false)
        }, 1200)
        return
      }

      setLinkErrorMsg(
        'No active password recovery session was found. Open this page from your recovery email link or request a new reset email.'
      )
      setHasValidRecoverySession(false)
      setCheckingSession(false)
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return
      if (
        (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') &&
        session
      ) {
        if (timeoutId) clearTimeout(timeoutId)
        setHasValidRecoverySession(true)
        setLinkErrorMsg('')
        setCheckingSession(false)
      }
    })

    verifyRecovery()

    return () => {
      mounted = false
      if (timeoutId) clearTimeout(timeoutId)
      subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormErrorMsg('')

    if (password.length < MIN_PASSWORD_LENGTH) {
      setFormErrorMsg(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`)
      return
    }

    if (password !== confirmPassword) {
      setFormErrorMsg('Passwords do not match. Please enter the same password in both fields.')
      return
    }

    setSubmitting(true)
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        setFormErrorMsg(
          error.message || 'Unable to update your password. Please request a fresh recovery link.'
        )
        return
      }

      setResetDone(true)
      setPassword('')
      setConfirmPassword('')

      // Sign out cleanly so the user signs in fresh via /team-login
      await supabase.auth.signOut()

      setTimeout(() => {
        navigate('/team-login', {
          replace: true,
          state: {
            statusMessage:
              'Your password has been updated successfully. Please sign in with your new password.',
          },
        })
      }, 1500)
    } catch {
      setFormErrorMsg('A network error occurred while updating your password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      eyebrow="ACCOUNT SECURITY"
      title="Set New Password"
      subtitle="Create a strong password for your Vista Technologies team account."
      footerNote={`Use at least ${MIN_PASSWORD_LENGTH} characters. You will be redirected to Team Sign In after saving.`}
    >
      {checkingSession ? (
        <div className="auth-loading-state" role="status" aria-live="polite">
          <span className="auth-spinner" aria-hidden="true" />
          <span>Verifying recovery link...</span>
        </div>
      ) : resetDone ? (
        <div className="auth-form">
          <div className="auth-success-box" role="status">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>
              Password updated successfully. Redirecting you to Team Sign In...
            </span>
          </div>
          <Link to="/team-login" className="auth-secondary-btn">
            <span>Proceed to Team Login</span>
          </Link>
        </div>
      ) : !hasValidRecoverySession ? (
        <div className="auth-form">
          <div className="auth-error-box" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{linkErrorMsg}</span>
          </div>

          <div className="auth-actions-stack">
            <Link to="/team-forgot-password" className="auth-submit-btn">
              <span>Request New Recovery Link</span>
            </Link>
            <Link to="/team-login" className="auth-secondary-btn">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Back to Team Login</span>
            </Link>
          </div>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {formErrorMsg && (
            <div className="auth-error-box" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{formErrorMsg}</span>
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="reset-password" className="auth-label">
              New Password
            </label>
            <div className="auth-input-wrap">
              <Lock size={16} className="auth-input-icon" aria-hidden="true" />
              <input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder={`Minimum ${MIN_PASSWORD_LENGTH} characters`}
                className="auth-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                required
              />
              <button
                type="button"
                className="auth-toggle-pw"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide new password' : 'Show new password'}
                disabled={submitting}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="reset-confirm-password" className="auth-label">
              Confirm New Password
            </label>
            <div className="auth-input-wrap">
              <Lock size={16} className="auth-input-icon" aria-hidden="true" />
              <input
                id="reset-confirm-password"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                className="auth-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={submitting}
                required
              />
              <button
                type="button"
                className="auth-toggle-pw"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                disabled={submitting}
              >
                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <span className="auth-spinner" aria-hidden="true" />
                <span>Updating Password...</span>
              </>
            ) : (
              <>
                <KeyRound size={16} aria-hidden="true" />
                <span>Update Password</span>
              </>
            )}
          </button>

          <Link to="/team-login" className="auth-center-link">
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to Team Login</span>
          </Link>
        </form>
      )}
    </AuthShell>
  )
}
