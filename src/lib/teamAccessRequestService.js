
import { fetchUserProfile } from './authService'
import { supabase } from './supabaseClient'

export const REQUESTS_PAGE_SIZE = 20
const summaryFields = 'id,requested_role,status,review_note,created_at,reviewed_at'

function requireResult(result) {
  if (result.error) throw { ...result.error, status: result.status }
  return result.data
}

export async function getMyEditorRequest(userId, signal) {
  return requireResult(await supabase.from('team_access_requests')
    .select(summaryFields).eq('user_id', userId).abortSignal(signal).maybeSingle())
}

export async function submitEditorRequest() {
  return requireResult(await supabase.rpc('request_editor_access'))
}

export async function listEditorRequests(status, page, signal) {
  const start = page * REQUESTS_PAGE_SIZE
  return requireResult(await supabase.from('team_access_requests')
    .select(summaryFields + ',email,full_name,avatar_url,provider,reviewed_by').eq('status', status)
    .order('created_at', { ascending: false }).order('id', { ascending: false })
    .range(start, start + REQUESTS_PAGE_SIZE).abortSignal(signal))
}

export async function getRequestReviewer(userId) {
  const { profile } = await fetchUserProfile(userId)
  return profile?.full_name || profile?.email || null
}

export async function reviewEditorRequest(requestId, decision, note) {
  return requireResult(await supabase.rpc('review_editor_access', {
    _request_id: requestId, _decision: decision, _review_note: note,
  }))
}

export function editorRequestError(error) {
  if (error.status === 401 || ['PGRST301', 'PGRST303'].includes(error.code)) {
    return 'Your session has expired. Sign in again to continue.'
  }
  if (error.code === '42501') return 'This account cannot take that access request action.'
  if (error.code === '23505') return 'This applicant already has a team record. Check the team directory.'
  if (error.code === 'P0002') return 'This request has changed. Refresh the list before trying again.'
  if (error.code === '22023') return 'The review details or verified account changed. Refresh and check this request.'
  return 'The access request could not be processed. Please try again.'
}
