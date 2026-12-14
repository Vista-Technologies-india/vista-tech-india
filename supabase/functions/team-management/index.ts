import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const allowedOrigins = new Set((Deno.env.get('VISTA_FRONTEND_ORIGINS') ?? '')
  .split(',').map((origin) => origin.trim()).filter(Boolean))
const corsHeaders = {
  'Vary': 'Origin',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ALLOWED_ROLES = new Set(['admin', 'editor'])

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin')
  const headers = new Headers(corsHeaders)
  if (origin && !allowedOrigins.has(origin)) {
    return Response.json({ error: 'Origin is not allowed.' }, { status: 403, headers })
  }
  if (origin) headers.set('Access-Control-Allow-Origin', origin)

  function jsonResponse(body: unknown, status = 200) {
    return Response.json(body, { status, headers })
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  const diagnostic = { stage: 'configuration' }

  function backendError(stage: string, code?: string) {
    // Only emit fixed stage names and database error codes. Never log raw exceptions.
    const errorCode = code && /^(?:[0-9A-Z]{5}|PGRST[0-9]{3})$/.test(code) ? code : 'unknown'
    console.error('Team management failure', { stage, code: errorCode })
    return jsonResponse({
      error: stage,
      message: 'Unable to complete team management. Use the error code to locate the failing stage in Edge Function logs.',
    }, 500)
  }

  try {
    return await handleTeamRequest(req, origin, jsonResponse, backendError, diagnostic)
  } catch {
    return backendError(diagnostic.stage)
  }
})

async function handleTeamRequest(
  req: Request,
  origin: string | null,
  jsonResponse: (body: unknown, status?: number) => Response,
  backendError: (stage: string, code?: string) => Response,
  diagnostic: { stage: string },
) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim()
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim()

  if (!supabaseUrl) return backendError('supabase_url_missing')
  if (!serviceRoleKey) return backendError('service_role_key_missing')

  const authHeader = req.headers.get('Authorization') || ''
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()

  if (!token) {
    return jsonResponse({ error: 'Missing authorization token.' }, 401)
  }

  diagnostic.stage = 'admin_client_initialization_failed'
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  })

  diagnostic.stage = 'caller_auth_verification_failed'
  const {
    data: { user: caller },
    error: authError,
  } = await adminClient.auth.getUser(token)

  if (authError && (authError.status === undefined || authError.status >= 500)) {
    return backendError('caller_auth_verification_failed')
  }
  if (authError || !caller) {
    return jsonResponse({ error: 'Invalid or expired authentication session.' }, 401)
  }

  diagnostic.stage = 'caller_permissions_lookup_failed'
  const [callerProfileRes, callerRolesRes] = await Promise.all([
    adminClient
      .from('profiles')
      .select('id, is_active')
      .eq('id', caller.id)
      .maybeSingle(),
    adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', caller.id),
  ])

  if (callerProfileRes.error) {
    return backendError('caller_profile_lookup_failed', callerProfileRes.error.code)
  }
  if (callerRolesRes.error) {
    return backendError('caller_roles_lookup_failed', callerRolesRes.error.code)
  }

  const isCallerActive = callerProfileRes.data?.is_active === true
  const callerRoles = (callerRolesRes.data ?? []).map((r) =>
    String(r.role || '').trim().toLowerCase()
  )
  const isCallerAdmin = callerRoles.includes('admin')

  if (!isCallerActive || !isCallerAdmin) {
    return jsonResponse(
      { error: 'Forbidden: active Administrator privileges are required.' },
      403
    )
  }

  let payload: Record<string, unknown> = {}
  try {
    const input = await req.json()
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error()
    payload = input
  } catch {
    return jsonResponse({ error: 'Invalid JSON request payload.' }, 400)
  }

  const action = typeof payload.action === 'string' ? payload.action.trim() : ''

  // ACTION: LIST TEAM MEMBERS
  if (action === 'list') {
    diagnostic.stage = 'team_directory_failed'
    const [profilesRes, rolesRes] = await Promise.all([
      adminClient
        .from('profiles')
        .select('id, email, full_name, is_active, created_at, updated_at')
        .order('created_at', { ascending: true }),
      adminClient
        .from('user_roles')
        .select('user_id, role'),
    ])

    if (profilesRes.error) {
      return backendError('team_directory_profiles_failed', profilesRes.error.code)
    }
    if (rolesRes.error) {
      return backendError('team_directory_roles_failed', rolesRes.error.code)
    }

    const rolesByUser = new Map<string, string[]>()
    for (const row of rolesRes.data ?? []) {
      const uid = String(row.user_id)
      const role = String(row.role || '').trim().toLowerCase()
      if (!ALLOWED_ROLES.has(role)) continue
      const existing = rolesByUser.get(uid) ?? []
      if (!existing.includes(role)) {
        existing.push(role)
        rolesByUser.set(uid, existing)
      }
    }

    const members = (profilesRes.data ?? [])
      .map((p) => ({
        id: p.id,
        email: p.email,
        full_name: p.full_name,
        is_active: p.is_active === true,
        roles: rolesByUser.get(String(p.id)) ?? [],
        created_at: p.created_at,
        updated_at: p.updated_at,
      }))
      .filter((member) => member.roles.length > 0)

    return jsonResponse({ members })
  }

  // ACTION: INVITE NEW EDITOR
  if (action === 'invite') {
    diagnostic.stage = 'invite_editor_failed'
    const fullName = String(payload.fullName || '').trim()
    const email = String(payload.email || '').trim().toLowerCase()
    let redirectTo = origin ? new URL('/team-reset-password', origin).href : undefined
    if (!origin && typeof payload.redirectTo === 'string') {
      try {
        const requested = new URL(payload.redirectTo)
        const expected = new URL('/team-reset-password', requested.origin).href
        if (!allowedOrigins.has(requested.origin) || requested.href !== expected) throw new Error()
        redirectTo = expected
      } catch {
        return jsonResponse({ error: 'Invalid invitation redirect.' }, 400)
      }
    }

    if (!fullName || fullName.length < 2 || fullName.length > 120) {
      return jsonResponse({ error: 'Please provide the team member full name.' }, 400)
    }
    if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
      return jsonResponse({ error: 'Please provide a valid email address.' }, 400)
    }

    // Prevent duplicate profiles/accounts
    diagnostic.stage = 'invite_profile_lookup_failed'
    const existingProfile = await adminClient
      .from('profiles')
      .select('id, email')
      .eq('email', email)
      .maybeSingle()

    if (existingProfile.error) {
      return backendError(diagnostic.stage, existingProfile.error.code)
    }

    if (existingProfile.data) {
      return jsonResponse(
        { error: 'A team member account with this email already exists.' },
        409
      )
    }

    const inviteOptions: {
      data: { full_name: string }
      redirectTo?: string
    } = {
      data: { full_name: fullName },
    }
    if (redirectTo) {
      inviteOptions.redirectTo = redirectTo
    }

    diagnostic.stage = 'invite_auth_failed'
    const { data: inviteData, error: inviteError } =
      await adminClient.auth.admin.inviteUserByEmail(email, inviteOptions)

    if (inviteError || !inviteData?.user) {
      if (inviteError?.code === 'email_exists' || inviteError?.code === 'user_already_exists') {
        return jsonResponse({ error: 'A team member account with this email already exists.' }, 409)
      }
      return backendError(diagnostic.stage, inviteError?.code)
    }

    const invitedUserId = inviteData.user.id

    // Ensure profile exists and carries full_name + active status
    diagnostic.stage = 'invite_profile_write_failed'
    const { error: profileUpsertErr } = await adminClient
      .from('profiles')
      .upsert(
        {
          id: invitedUserId,
          email,
          full_name: fullName,
          is_active: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )

    if (profileUpsertErr) {
      return backendError(diagnostic.stage, profileUpsertErr.code)
    }

    // Assign editor role without creating duplicate role rows
    diagnostic.stage = 'invite_role_lookup_failed'
    const existingRole = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', invitedUserId)
      .eq('role', 'editor')
      .maybeSingle()

    if (existingRole.error) return backendError(diagnostic.stage, existingRole.error.code)
    if (!existingRole.data) {
      diagnostic.stage = 'invite_role_write_failed'
      const { error: roleInsertErr } = await adminClient.from('user_roles').insert({
        user_id: invitedUserId,
        role: 'editor',
        assigned_by: caller.id,
      })

      if (roleInsertErr) {
        return backendError(diagnostic.stage, roleInsertErr.code)
      }
    }

    return jsonResponse({
      message: `Invitation sent to ${email} with Editor access.`,
      member: {
        id: invitedUserId,
        email,
        full_name: fullName,
        is_active: true,
        roles: ['editor'],
      },
    })
  }

  // ACTION: ACTIVATE / DEACTIVATE MEMBER
  if (action === 'toggle_active') {
    diagnostic.stage = 'update_active_status_failed'
    const targetUserId = String(payload.targetUserId || '').trim()
    const isActive = payload.isActive === true

    if (!targetUserId) {
      return jsonResponse({ error: 'Target user ID is required.' }, 400)
    }

    if (targetUserId === caller.id && !isActive) {
      return jsonResponse(
        { error: 'Administrators cannot deactivate their own active account.' },
        400
      )
    }

    const { data: updated, error: updateErr } = await adminClient
      .from('profiles')
      .update({
        is_active: isActive,
        updated_at: new Date().toISOString(),
      })
      .eq('id', targetUserId)
      .select('id, email, full_name, is_active')
      .maybeSingle()

    if (updateErr) {
      return backendError(diagnostic.stage, updateErr.code)
    }
    if (!updated) {
      return jsonResponse({ error: 'Team member profile not found.' }, 404)
    }

    return jsonResponse({
      message: `${updated.full_name || updated.email} has been ${
        isActive ? 'activated' : 'deactivated'
      }.`,
      member: updated,
    })
  }

  // ACTION: SET SINGLE ROLE (admin or editor)
  if (action === 'set_role') {
    diagnostic.stage = 'set_role_failed'
    const targetUserId = String(payload.targetUserId || '').trim()
    const role = String(payload.role || '').trim().toLowerCase()

    if (!targetUserId || !ALLOWED_ROLES.has(role)) {
      return jsonResponse({ error: 'Valid target user ID and role (admin or editor) are required.' }, 400)
    }

    if (targetUserId === caller.id && role !== 'admin') {
      return jsonResponse(
        { error: 'Administrators cannot remove their own Admin role.' },
        400
      )
    }

    diagnostic.stage = 'set_role_remove_previous_failed'
    const { error: deleteErr } = await adminClient
      .from('user_roles')
      .delete()
      .eq('user_id', targetUserId)
      .neq('role', role)

    if (deleteErr) {
      return backendError(diagnostic.stage, deleteErr.code)
    }

    diagnostic.stage = 'set_role_lookup_failed'
    const existing = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', targetUserId)
      .eq('role', role)
      .maybeSingle()

    if (existing.error) return backendError(diagnostic.stage, existing.error.code)
    if (!existing.data) {
      diagnostic.stage = 'set_role_write_failed'
      const { error: insertErr } = await adminClient.from('user_roles').insert({
        user_id: targetUserId,
        role,
        assigned_by: caller.id,
      })

      if (insertErr) {
        return backendError(diagnostic.stage, insertErr.code)
      }
    }

    return jsonResponse({
      message: `Updated role to ${role}.`,
      targetUserId,
      role,
    })
  }

  return jsonResponse({ error: 'Unsupported action.' }, 400)
}
