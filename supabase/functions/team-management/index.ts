import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ALLOWED_ROLES = new Set(['admin', 'editor'])

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function isAllowedRedirect(urlStr: unknown): string | undefined {
  if (typeof urlStr !== 'string' || !urlStr) return undefined
  try {
    const parsed = new URL(urlStr)
    if (
      parsed.protocol === 'https:' ||
      (parsed.protocol === 'http:' &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))
    ) {
      return parsed.toString()
    }
  } catch {
    return undefined
  }
  return undefined
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Server environment is missing Supabase configuration.' }, 500)
  }

  const authHeader = req.headers.get('Authorization') || ''
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()

  if (!token) {
    return jsonResponse({ error: 'Missing authorization token.' }, 401)
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // 1. Verify caller JWT
  const {
    data: { user: caller },
    error: authError,
  } = await adminClient.auth.getUser(token)

  if (authError || !caller) {
    return jsonResponse({ error: 'Invalid or expired authentication session.' }, 401)
  }

  // 2. Enforce active profile + Admin role server-side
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

  if (callerProfileRes.error || callerRolesRes.error) {
    return jsonResponse({ error: 'Failed to verify administrator permissions.' }, 500)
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
    payload = await req.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON request payload.' }, 400)
  }

  const action = String(payload.action || '').trim()

  // ACTION: LIST TEAM MEMBERS
  if (action === 'list') {
    const [profilesRes, rolesRes] = await Promise.all([
      adminClient
        .from('profiles')
        .select('id, email, full_name, is_active, created_at, updated_at')
        .order('created_at', { ascending: true }),
      adminClient
        .from('user_roles')
        .select('id, user_id, role, assigned_by, created_at'),
    ])

    if (profilesRes.error) {
      return jsonResponse({ error: profilesRes.error.message }, 500)
    }
    if (rolesRes.error) {
      return jsonResponse({ error: rolesRes.error.message }, 500)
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

    const members = (profilesRes.data ?? []).map((p) => ({
      id: p.id,
      email: p.email,
      full_name: p.full_name,
      is_active: p.is_active === true,
      roles: rolesByUser.get(String(p.id)) ?? [],
      created_at: p.created_at,
      updated_at: p.updated_at,
    }))

    return jsonResponse({ members })
  }

  // ACTION: INVITE NEW EDITOR
  if (action === 'invite') {
    const fullName = String(payload.fullName || '').trim()
    const email = String(payload.email || '').trim().toLowerCase()
    const redirectTo = isAllowedRedirect(payload.redirectTo)

    if (!fullName || fullName.length < 2) {
      return jsonResponse({ error: 'Please provide the team member full name.' }, 400)
    }
    if (!email || !EMAIL_RE.test(email)) {
      return jsonResponse({ error: 'Please provide a valid email address.' }, 400)
    }

    // Prevent duplicate profiles/accounts
    const existingProfile = await adminClient
      .from('profiles')
      .select('id, email')
      .ilike('email', email)
      .maybeSingle()

    if (existingProfile.error) {
      return jsonResponse({ error: existingProfile.error.message }, 500)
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

    const { data: inviteData, error: inviteError } =
      await adminClient.auth.admin.inviteUserByEmail(email, inviteOptions)

    if (inviteError || !inviteData?.user) {
      const msg = inviteError?.message || 'Unable to send invitation.'
      const status = msg.toLowerCase().includes('already') ? 409 : 400
      return jsonResponse({ error: msg }, status)
    }

    const invitedUserId = inviteData.user.id

    // Ensure profile exists and carries full_name + active status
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
      return jsonResponse({ error: profileUpsertErr.message }, 500)
    }

    // Assign editor role without creating duplicate role rows
    const existingRole = await adminClient
      .from('user_roles')
      .select('id')
      .eq('user_id', invitedUserId)
      .eq('role', 'editor')
      .maybeSingle()

    if (!existingRole.data) {
      const { error: roleInsertErr } = await adminClient.from('user_roles').insert({
        user_id: invitedUserId,
        role: 'editor',
        assigned_by: caller.id,
      })

      if (roleInsertErr) {
        return jsonResponse({ error: roleInsertErr.message }, 500)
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
      return jsonResponse({ error: updateErr.message }, 500)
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

    const { error: deleteErr } = await adminClient
      .from('user_roles')
      .delete()
      .eq('user_id', targetUserId)
      .neq('role', role)

    if (deleteErr) {
      return jsonResponse({ error: deleteErr.message }, 500)
    }

    const existing = await adminClient
      .from('user_roles')
      .select('id')
      .eq('user_id', targetUserId)
      .eq('role', role)
      .maybeSingle()

    if (!existing.data) {
      const { error: insertErr } = await adminClient.from('user_roles').insert({
        user_id: targetUserId,
        role,
        assigned_by: caller.id,
      })

      if (insertErr) {
        return jsonResponse({ error: insertErr.message }, 500)
      }
    }

    return jsonResponse({
      message: `Updated role to ${role}.`,
      targetUserId,
      role,
    })
  }

  return jsonResponse({ error: `Unsupported action: ${action}` }, 400)
})
