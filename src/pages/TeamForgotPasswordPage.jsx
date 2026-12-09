import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, AlertCircle, CheckCircle2, Send, ArrowLeft } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import AuthShell from '../components/auth/AuthShell'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function TeamForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid team email address.')
      return
    }

    setSubmitting(true)
    try {
      const redirectTo = `${window.location.origin}/team-reset-password`
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo,
      })

      if (error) {
        const lower = (error.message || '').toLowerCase()
        if (lower.includes('rate limit') || error.status === 429) {
          setErrorMsg('Too many recovery attempts. Please wait a few minutes before trying again.')
        } else if (lower.includes('network') || lower.includes('fetch')) {
          setErrorMsg('Unable to reach the authentication service. Please check your connection and try again.')
        } else {
          setErrorMsg(error.message || 'Unable to process recovery request right now.')
        }
        return
      }

      // Neutral message that does not reveal whether the email is registered
      setSubmitted(true)
    } catch {
      setErrorMsg('A network error occurred while sending the recovery request.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      eyebrow="PASSWORD RECOVERY"
      title="Forgot Password"
      subtitle="Enter your registered Vista Technologies team email to receive a secure password reset link."
      footerNote="For security, recovery instructions are sent only if the email corresponds to an authorized account."
    >
      {submitted ? (
        <div className="auth-form">
          <div className="auth-success-box" role="status">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>
              If an account is associated with that email address, a password recovery email has been sent. Please check your inbox and follow the link to set a new password.
            </span>
          </div>

          <Link to="/team-login" className="auth-secondary-btn">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Team Login</span>
          </Link>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {errorMsg && (
            <div className="auth-error-box" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="recovery-email" className="auth-label">
              Registered Team Email
            </label>
            <div className="auth-input-wrap">
              <Mail size={16} className="auth-input-icon" aria-hidden="true" />
              <input
                id="recovery-email"
                type="email"
                autoComplete="email"
                placeholder="name@vistatechnologies.in"
                className="auth-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                required
              />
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
                <span>Sending Recovery Email...</span>
              </>
            ) : (
              <>
                <Send size={15} aria-hidden="true" />
                <span>Send Recovery Email</span>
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
