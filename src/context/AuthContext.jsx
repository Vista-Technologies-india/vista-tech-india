import React, {
  useEffect,
  useState,
  useCallback,
  useRef,
} from 'react'
import { supabase } from '../lib/supabaseClient'
import { resolveUserAccess } from '../lib/authService'
import { AuthContext } from './useAuth'

const ROLE_STORAGE_PREFIX = 'vista_active_role_'

function getStoredRole(userId) {
  if (!userId) return null
  try {
    const val = sessionStorage.getItem(`${ROLE_STORAGE_PREFIX}${userId}`)
    return val === 'admin' || val === 'editor' ? val : null
  } catch {
    return null
  }
}

function setStoredRole(userId, role) {
  if (!userId) return
  try {
    if (role) {
      sessionStorage.setItem(`${ROLE_STORAGE_PREFIX}${userId}`, role)
    } else {
      sessionStorage.removeItem(`${ROLE_STORAGE_PREFIX}${userId}`)
    }
  } catch {
    // Ignore sessionStorage restrictions
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [roles, setRoles] = useState([])
  const [isActive, setIsActive] = useState(false)
  const [selectedRole, setSelectedRole] = useState(null)
  const [loading, setLoading] = useState(true)
  const [accessError, setAccessError] = useState(null)

  const resolveSeqRef = useRef(0)

  const syncUserAccess = useCallback(async (nextSession) => {
    const seq = ++resolveSeqRef.current
    setSession(nextSession)

    if (!nextSession?.user) {
      setProfile(null)
      setRoles([])
      setIsActive(false)
      setSelectedRole(null)
      setAccessError(null)
      setLoading(false)
      return
    }

    setLoading(true)
    const result = await resolveUserAccess(nextSession.user)

    if (seq !== resolveSeqRef.current) return

    setProfile(result.profile)
    setRoles(result.roles)
    setIsActive(result.isActive)
    setAccessError(result.error ? result.error.message || 'Unable to verify account access.' : null)

    const stored = getStoredRole(nextSession.user.id)
    if (stored && result.roles.includes(stored)) {
      setSelectedRole(stored)
    } else if (result.roles.length === 1) {
      setSelectedRole(result.roles[0])
      setStoredRole(nextSession.user.id, result.roles[0])
    } else {
      setSelectedRole(null)
      setStoredRole(nextSession.user.id, null)
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    let mounted = true

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return
        if (error) {
          setAccessError(error.message)
          setLoading(false)
          return
        }
        syncUserAccess(data?.session ?? null)
      })
      .catch((err) => {
        if (!mounted) return
        setAccessError(err?.message || 'Failed to restore session.')
        setLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return
      syncUserAccess(nextSession ?? null)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [syncUserAccess])

  const signIn = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error) {
      return { data: null, error }
    }

    if (data?.session) {
      await syncUserAccess(data.session)
    }

    return { data, error: null }
  }, [syncUserAccess])

  const userId = session?.user?.id ?? null

  const signOut = useCallback(async () => {
    if (userId) {
      setStoredRole(userId, null)
    }
    const { error } = await supabase.auth.signOut()
    if (!error) {
      setSession(null)
      setProfile(null)
      setRoles([])
      setIsActive(false)
      setSelectedRole(null)
      setAccessError(null)
    }
    return { error }
  }, [userId])

  const selectRole = useCallback(
    (role) => {
      if (!userId || !roles.includes(role)) return false
      setSelectedRole(role)
      setStoredRole(userId, role)
      return true
    },
    [userId, roles]
  )

  const refreshAccess = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    await syncUserAccess(data?.session ?? null)
  }, [syncUserAccess])

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    roles,
    isActive,
    selectedRole,
    loading,
    accessError,
    signIn,
    signOut,
    selectRole,
    refreshAccess,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
