
import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock3, LogOut, RefreshCw, UserPlus } from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import {
  editorRequestError, getMyEditorRequest, submitEditorRequest,
} from '../../lib/teamAccessRequestService'
import AuthShell from './AuthShell'

const COPY = {
  new: {
    title: 'Request Editor Access',
    subtitle: 'A Vista Technologies administrator reviews each Editor access request.',
  },
  pending: {
    title: 'Pending Approval',
    subtitle: 'Your access request is pending approval. Check its status here after an administrator reviews it.',
  },
  rejected: {
    title: 'Access Request Rejected',
    subtitle: 'An administrator declined your Editor request. Contact your Vista administrator if you would like it reconsidered.',
  },
  approved: {
    title: 'Editor Request Approved',
    subtitle: 'Check your access to continue to the Editor workspace.',
  },
}

export default function EditorAccessOnboarding() {
  const { user, refreshAccess, signOut } = useAuth()
  const navigate = useNavigate()
  const [result, setResult] = useState(null)
  const [operation, setOperation] = useState('')
  const [actionError, setActionError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getMyEditorRequest(user.id, controller.signal).then((request) => {
      if (!controller.signal.aborted) setResult({ version, request })
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ version, error: editorRequestError(error) })
    })
    return () => controller.abort()
  }, [user.id, version])

  const current = result?.version === version ? result : null
  const request = current?.request
  const copy = COPY[request?.status || 'new']

  async function run(name, action) {
    if (operation) return
    setOperation(name)
    setActionError('')
    try {
      await action()
    } catch (error) {
      setActionError(editorRequestError(error))
    } finally {
      setOperation('')
    }
  }

  return (
    <AuthShell eyebrow="EDITOR ACCESS" title={!current ? 'Checking Editor Access' : copy.title}
      subtitle={current && !current.error ? copy.subtitle : 'Check the access request for your signed-in account.'}>
      <div className="auth-actions-stack">
        <p className="auth-request-account">Signed in as <strong>{user.email}</strong></p>
        {!current && <p className="auth-loading-state" role="status">Checking request status…</p>}
        {current?.error && <div className="auth-error-box" role="alert">{current.error}</div>}
        {actionError && <div className="auth-error-box" role="alert">{actionError}</div>}
        {request?.status === 'rejected' && request.review_note && (
          <div className="auth-request-note"><strong>Administrator note</strong><p>{request.review_note}</p></div>
        )}
        {current && !current.error && !request && (
          <button className="auth-submit-btn" type="button" disabled={Boolean(operation)}
            onClick={() => run('submit', async () => {
              await submitEditorRequest()
              setVersion((value) => value + 1)
            })}>
            <UserPlus size={17} aria-hidden="true" />
            {operation === 'submit' ? 'Submitting request…' : 'Request Editor Access'}
          </button>
        )}
        {(request || current?.error) && (
          <button className="auth-submit-btn" type="button" disabled={Boolean(operation)}
            onClick={() => run('refresh', async () => {
              await refreshAccess()
              setVersion((value) => value + 1)
            })}>
            {request?.status === 'pending' ? <Clock3 size={17} aria-hidden="true" /> : <RefreshCw size={17} aria-hidden="true" />}
            Check status
          </button>
        )}
        <button className="auth-secondary-btn" type="button" disabled={Boolean(operation)}
          onClick={() => run('signout', async () => {
            const { error } = await signOut()
            if (error) throw error
            navigate('/team-login', { replace: true })
          })}>
          <LogOut size={16} aria-hidden="true" /> Sign out
        </button>
      </div>
    </AuthShell>
  )
}
