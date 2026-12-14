import React, { useEffect, useState, useCallback } from 'react'
import {
  UserPlus,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  AlertCircle,
  CheckCircle2,
  Power,
  Info,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import {
  listTeamMembers,
  inviteEditorMember,
  toggleMemberActiveStatus,
  updateMemberRole,
} from '../../lib/teamManagementService'
import TeamAccessRequests from './TeamAccessRequests'
import './TeamManagementPanel.css'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function TeamManagementPanel() {
  const { user: currentUser } = useAuth()

  const [members, setMembers] = useState([])
  const [loadingList, setLoadingList] = useState(true)
  const [edgeFunctionReady, setEdgeFunctionReady] = useState(true)
  const [listError, setListError] = useState('')

  // Invite form state
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [inviting, setInviting] = useState(false)
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  // Per-row busy tracker
  const [busyUserId, setBusyUserId] = useState(null)

  const loadMembers = useCallback(async () => {
    setLoadingList(true)
    setListError('')
    const res = await listTeamMembers()
    setMembers(res.members)
    setEdgeFunctionReady(res.edgeFunctionReady)
    if (res.error) {
      setListError(res.error)
    }
    setLoadingList(false)
  }, [])

  useEffect(() => {
    let active = true
    listTeamMembers().then((res) => {
      if (!active) return
      setMembers(res.members)
      setEdgeFunctionReady(res.edgeFunctionReady)
      if (res.error) {
        setListError(res.error)
      }
      setLoadingList(false)
    })
    return () => {
      active = false
    }
  }, [])

  const handleInviteSubmit = async (e) => {
    e.preventDefault()
    setFeedback({ type: '', text: '' })

    const cleanName = fullName.trim()
    const cleanEmail = email.trim().toLowerCase()

    if (cleanName.length < 2) {
      setFeedback({ type: 'error', text: 'Please enter the team member full name.' })
      return
    }
    if (!EMAIL_RE.test(cleanEmail)) {
      setFeedback({ type: 'error', text: 'Please enter a valid email address.' })
      return
    }

    setInviting(true)
    const result = await inviteEditorMember({
      fullName: cleanName,
      email: cleanEmail,
    })
    setInviting(false)

    if (result.error) {
      setFeedback({ type: 'error', text: result.error })
      if (result.notDeployed) setEdgeFunctionReady(false)
      return
    }

    setFeedback({
      type: 'success',
      text: result.data?.message || `Invitation sent to ${cleanEmail}.`,
    })
    setFullName('')
    setEmail('')
    await loadMembers()
  }

  const handleToggleActive = async (member) => {
    if (member.id === currentUser?.id) return
    setFeedback({ type: '', text: '' })
    setBusyUserId(member.id)

    const nextActive = !member.is_active
    const res = await toggleMemberActiveStatus({
      targetUserId: member.id,
      isActive: nextActive,
    })

    setBusyUserId(null)

    if (res.error) {
      setFeedback({ type: 'error', text: res.error })
      return
    }

    setFeedback({
      type: 'success',
      text:
        res.data?.message ||
        `${member.full_name || member.email} updated.`,
    })
    await loadMembers()
  }

  const handleRoleChange = async (member, nextRole) => {
    if (member.id === currentUser?.id) return
    setFeedback({ type: '', text: '' })
    setBusyUserId(member.id)

    const res = await updateMemberRole({
      targetUserId: member.id,
      role: nextRole,
    })

    setBusyUserId(null)

    if (res.error) {
      setFeedback({ type: 'error', text: res.error })
      return
    }

    setFeedback({
      type: 'success',
      text: `Updated role for ${member.full_name || member.email} to ${nextRole}.`,
    })
    await loadMembers()
  }

  const teamMembers = members.filter((m) => Array.isArray(m.roles) && m.roles.length > 0)
  const activeCount = teamMembers.filter((m) => m.is_active).length
  const editorCount = teamMembers.filter((m) => m.is_active && m.roles.includes('editor')).length
  const adminCount = teamMembers.filter((m) => m.is_active && m.roles.includes('admin')).length

  return (
    <div className="tm-wrap">
      <TeamAccessRequests onMembershipChange={loadMembers} />
      {!edgeFunctionReady && (
        <div className="tm-notice-banner" role="status">
          <Info size={18} aria-hidden="true" />
          <div>
            <strong>Edge Function Setup Required for Invitations &amp; Account Updates:</strong>{' '}
            Deploy <code>supabase/functions/team-management</code> to your Supabase project to send Editor invitations and toggle account status securely with server-side service-role validation.
          </div>
        </div>
      )}

      {/* Summary Metrics */}
      <div className="tm-stats-grid">
        <div className="tm-stat-card">
          <span className="tm-stat-label">Total Members</span>
          <strong className="tm-stat-val">{teamMembers.length}</strong>
        </div>
        <div className="tm-stat-card">
          <span className="tm-stat-label">Active Accounts</span>
          <strong className="tm-stat-val tm-stat-val--cyan">{activeCount}</strong>
        </div>
        <div className="tm-stat-card">
          <span className="tm-stat-label">Admins</span>
          <strong className="tm-stat-val">{adminCount}</strong>
        </div>
        <div className="tm-stat-card">
          <span className="tm-stat-label">Editors</span>
          <strong className="tm-stat-val">{editorCount}</strong>
        </div>
      </div>

      {/* Invite New Editor Form */}
      <section className="dash-card" aria-labelledby="invite-editor-heading">
        <div className="tm-card-head">
          <div>
            <h2 id="invite-editor-heading" className="dash-card__title">
              Invite Editor Team Member
            </h2>
            <p className="dash-card__desc">
              Creates a Supabase Auth invitation, initializes an active profile, assigns the Editor role, and sends a password-setup link to their email.
            </p>
          </div>
        </div>

        {feedback.text && (
          <div
            className={
              feedback.type === 'error' ? 'auth-error-box' : 'auth-success-box'
            }
            role={feedback.type === 'error' ? 'alert' : 'status'}
          >
            {feedback.type === 'error' ? (
              <AlertCircle size={17} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={17} aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <form className="tm-invite-form" onSubmit={handleInviteSubmit} noValidate>
          <div className="tm-invite-field">
            <label htmlFor="invite-fullname" className="auth-label">
              Full Name
            </label>
            <input
              id="invite-fullname"
              type="text"
              placeholder="Team member full name"
              className="tm-input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={inviting}
              required
            />
          </div>

          <div className="tm-invite-field">
            <label htmlFor="invite-email" className="auth-label">
              Email Address
            </label>
            <input
              id="invite-email"
              type="email"
              placeholder="member@vistatechnologies.in"
              className="tm-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={inviting}
              required
            />
          </div>

          <div className="tm-invite-actions">
            <button
              type="submit"
              className="tm-invite-btn"
              disabled={inviting}
            >
              {inviting ? (
                <>
                  <span className="auth-spinner" aria-hidden="true" />
                  <span>Sending Invite...</span>
                </>
              ) : (
                <>
                  <UserPlus size={16} aria-hidden="true" />
                  <span>Invite as Editor</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Existing Team Members List */}
      <section className="dash-card" aria-labelledby="team-directory-heading">
        <div className="tm-card-head">
          <div>
            <h2 id="team-directory-heading" className="dash-card__title">
              Team Directory &amp; Access Controls
            </h2>
            <p className="dash-card__desc">
              Review assigned roles and manage account activation status.
            </p>
          </div>

          <button
            type="button"
            className="tm-refresh-btn"
            onClick={loadMembers}
            disabled={loadingList}
          >
            <RefreshCw
              size={14}
              className={loadingList ? 'tm-spin' : ''}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>

        {listError && (
          <div className="auth-error-box" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{listError}</span>
          </div>
        )}

        {loadingList ? (
          <div className="auth-loading-state" role="status">
            <span className="auth-spinner" aria-hidden="true" />
            <span>Loading Vista team accounts...</span>
          </div>
        ) : teamMembers.length === 0 ? (
          <p className="tm-empty-state">
            No team profiles returned yet. Deploy the Edge Function or verify Admin RLS read policies.
          </p>
        ) : (
          <div className="tm-member-list">
            {teamMembers.map((member) => {
              const isSelf = member.id === currentUser?.id
              const isBusy = busyUserId === member.id
              const primaryRole = member.roles.includes('admin')
                ? 'admin'
                : member.roles[0] || 'none'

              return (
                <div key={member.id} className="tm-member-row">
                  <div className="tm-member-info">
                    <div className="tm-member-name-row">
                      <span className="tm-member-name">
                        {member.full_name || 'Unnamed Account'}
                      </span>
                      {isSelf && <span className="tm-self-pill">You</span>}
                    </div>
                    <span className="tm-member-email">{member.email}</span>
                  </div>

                  <div className="tm-member-meta">
                    <span
                      className={`tm-status-badge ${
                        member.is_active ? 'is-active' : 'is-inactive'
                      }`}
                    >
                      {member.is_active ? 'Active' : 'Inactive'}
                    </span>

                    <div className="tm-role-wrap">
                      {primaryRole === 'admin' ? (
                        <ShieldCheck size={14} className="tm-role-icon--admin" aria-hidden="true" />
                      ) : (
                        <UserCheck size={14} className="tm-role-icon--editor" aria-hidden="true" />
                      )}

                      {isSelf ? (
                        <span className="tm-role-text">
                          {member.roles.length > 0 ? member.roles.join(', ') : 'None'}
                        </span>
                      ) : (
                        <select
                          aria-label={`Role for ${member.full_name || member.email}`}
                          className="tm-role-select"
                          value={primaryRole === 'none' ? '' : primaryRole}
                          onChange={(e) => handleRoleChange(member, e.target.value)}
                          disabled={isBusy || !edgeFunctionReady}
                        >
                          {primaryRole === 'none' && <option value="" disabled>No role</option>}
                          <option value="editor">Editor</option>
                          <option value="admin">Admin</option>
                        </select>
                      )}
                    </div>
                  </div>

                  <div className="tm-member-actions">
                    <button
                      type="button"
                      className={`tm-toggle-btn ${
                        member.is_active ? 'is-deactivate' : 'is-activate'
                      }`}
                      onClick={() => handleToggleActive(member)}
                      disabled={isSelf || isBusy || !edgeFunctionReady}
                      title={
                        isSelf
                          ? 'You cannot deactivate your own active Admin account'
                          : member.is_active
                            ? 'Deactivate team access'
                            : 'Activate team access'
                      }
                    >
                      <Power size={14} aria-hidden="true" />
                      <span>
                        {isBusy
                          ? 'Updating...'
                          : member.is_active
                            ? 'Deactivate'
                            : 'Activate'}
                      </span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
