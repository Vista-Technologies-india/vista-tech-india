import { supabase } from './supabaseClient'

async function extractFunctionError(error) {
  if (!error) return { message: 'Unknown error.', notDeployed: false }

  const name = error.name || ''
  if (name === 'FunctionsFetchError' || name === 'FunctionsRelayError') {
    return {
      message:
        'The team-management Edge Function is not reachable or has not been deployed yet.',
      notDeployed: true,
    }
  }

  if (error.context && typeof error.context.json === 'function') {
    if (error.context.status >= 500) {
      return { message: 'Team management is temporarily unavailable. Try again shortly.', notDeployed: false }
    }
    const status = error.context.status
    if (status === 404) {
      return {
        message:
          'The team-management Edge Function is not deployed on this Supabase project yet.',
        notDeployed: true,
      }
    }
    try {
      const body = await error.context.json()
      if (body?.error) {
        return { message: body.error, notDeployed: false }
      }
    } catch {
      // Ignore JSON parse fallback
    }
  }

  return {
    message: error.message || 'Unable to complete team management request.',
    notDeployed: false,
  }
}

async function listViaRlsFallback() {
  const [profilesRes, rolesRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, email, full_name, is_active, created_at, updated_at')
      .order('created_at', { ascending: true }),
    supabase.from('user_roles').select('user_id, role'),
  ])

  if (profilesRes.error || rolesRes.error) {
    return { members: [], error: 'Unable to verify the team directory. Please retry.' }
  }

  const rolesByUser = new Map()
  for (const row of rolesRes.data || []) {
    const uid = String(row.user_id)
    const role = String(row.role || '').trim().toLowerCase()
    if (role !== 'admin' && role !== 'editor') continue
    const list = rolesByUser.get(uid) || []
    if (!list.includes(role)) {
      list.push(role)
      rolesByUser.set(uid, list)
    }
  }

  const members = (profilesRes.data || [])
    .map((p) => ({
      id: p.id,
      email: p.email,
      full_name: p.full_name,
      is_active: p.is_active === true,
      roles: rolesByUser.get(String(p.id)) || [],
      created_at: p.created_at,
      updated_at: p.updated_at,
    }))
    .filter((member) => member.roles.length > 0)

  return { members, error: null }
}

export async function listTeamMembers() {
  const { data, error } = await supabase.functions.invoke('team-management', {
    body: { action: 'list' },
  })

  if (!error && Array.isArray(data?.members)) {
    return {
      members: data.members.filter((member) => Array.isArray(member.roles) && member.roles.length > 0),
      edgeFunctionReady: true,
      error: null,
    }
  }

  const parsed = await extractFunctionError(error)
  if (parsed.notDeployed) {
    const fallback = await listViaRlsFallback()
    return {
      members: fallback.members,
      edgeFunctionReady: false,
      error: fallback.error,
    }
  }

  return {
    members: [],
    edgeFunctionReady: true,
    error: parsed.message,
  }
}

export async function inviteEditorMember({ fullName, email }) {
  const redirectTo = `${window.location.origin}/team-reset-password`
  const { data, error } = await supabase.functions.invoke('team-management', {
    body: {
      action: 'invite',
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      redirectTo,
    },
  })

  if (error) {
    const parsed = await extractFunctionError(error)
    return { data: null, error: parsed.message, notDeployed: parsed.notDeployed }
  }

  return { data, error: null, notDeployed: false }
}

export async function toggleMemberActiveStatus({ targetUserId, isActive }) {
  const { data, error } = await supabase.functions.invoke('team-management', {
    body: {
      action: 'toggle_active',
      targetUserId,
      isActive,
    },
  })

  if (error) {
    const parsed = await extractFunctionError(error)
    return { data: null, error: parsed.message }
  }

  return { data, error: null }
}

export async function updateMemberRole({ targetUserId, role }) {
  const { data, error } = await supabase.functions.invoke('team-management', {
    body: {
      action: 'set_role',
      targetUserId,
      role,
    },
  })

  if (error) {
    const parsed = await extractFunctionError(error)
    return { data: null, error: parsed.message }
  }

  return { data, error: null }
}
