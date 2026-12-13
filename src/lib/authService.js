import { supabase } from './supabaseClient'

const ALLOWED_ROLES = new Set(['admin', 'editor'])

export function signInWithGoogle() {
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: new URL('/team-access', window.location.origin).href },
  })
}

export function isProfileActive(profile) {
  if (!profile) return false
  if (typeof profile.is_active === 'boolean') return profile.is_active
  if (typeof profile.active === 'boolean') return profile.active
  if (typeof profile.status === 'string') {
    return profile.status.trim().toLowerCase() === 'active'
  }
  return false
}

export function getDisplayName(profile, user) {
  if (!profile && !user) return 'Vista Team Member'
  return (
    profile?.full_name ||
    profile?.name ||
    profile?.display_name ||
    user?.user_metadata?.full_name ||
    user?.email ||
    'Vista Team Member'
  )
}

export async function fetchUserProfile(userId) {
  if (!userId) return { profile: null, error: null }

  const primary = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (!primary.error) {
    return { profile: primary.data, error: null }
  }

  // Fallback in case profiles table uses user_id column instead of id
  if (primary.error.code === '42703') {
    const fallback = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()
    return { profile: fallback.data, error: fallback.error }
  }

  return { profile: null, error: primary.error }
}

export async function fetchUserRoles(userId) {
  if (!userId) return { roles: [], error: null }

  const { data, error } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)

  if (!error) {
    const normalized = Array.from(
      new Set(
        (data || [])
          .map((row) => String(row.role || '').trim().toLowerCase())
          .filter((r) => ALLOWED_ROLES.has(r))
      )
    )
    return { roles: normalized, error: null }
  }

  // Secondary check via public.has_role(_role) if direct table select is restricted by RLS
  const [adminCheck, editorCheck] = await Promise.all([
    supabase.rpc('has_role', { _role: 'admin' }),
    supabase.rpc('has_role', { _role: 'editor' }),
  ])

  if (adminCheck.error && editorCheck.error) {
    return { roles: [], error }
  }

  const rpcRoles = []
  if (adminCheck.data === true) rpcRoles.push('admin')
  if (editorCheck.data === true) rpcRoles.push('editor')

  return { roles: rpcRoles, error: null }
}

export async function resolveUserAccess(user) {
  if (!user?.id) {
    return {
      profile: null,
      isActive: false,
      roles: [],
      error: null,
    }
  }

  const [profileResult, rolesResult] = await Promise.all([
    fetchUserProfile(user.id),
    fetchUserRoles(user.id),
  ])

  const error = profileResult.error || rolesResult.error || null
  const profile = profileResult.profile || null
  const isActive = !error && isProfileActive(profile)
  const roles = !error ? rolesResult.roles : []

  return {
    profile,
    isActive,
    roles,
    error,
  }
}
