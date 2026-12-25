
import { supabase } from './supabaseClient'

export const ENQUIRY_STATUSES = ['new', 'contacted', 'qualified', 'converted', 'closed']
export const PROJECT_STATUSES = ['planning', 'active', 'review', 'completed', 'on_hold']
export const SUBMISSION_STATUSES = ['draft', 'pending', 'approved', 'rejected']
export const CRM_PAGE_SIZE = 20

const RECORDS = {
  enquiries: {
    table: 'contact_enquiries',
    list: 'id,name,email,service,status,created_at',
    fields: 'id,name,email,phone,service,message,status,assigned_to,internal_notes,notification_sent_at,status_changed_at,created_at,updated_at',
    search: ['name', 'email', 'service'],
    order: 'created_at',
    title: 'name',
  },
  projects: {
    table: 'crm_projects',
    list: 'id,title,client_name,status,progress,published_at,created_at,public_category,live_website_url,display_order,cover_image_path',
    fields: 'id,title,enquiry_id,client_name,client_email,service,description,status,progress,start_date,due_date,published_at,portfolio_submission_id,public_title,public_summary,public_category,live_website_url,display_order,cover_image_path,updated_at',
    search: ['title', 'client_name', 'service'],
    order: 'created_at',
    title: 'title',
  },
  submissions: {
    table: 'crm_submissions',
    list: 'id,title,submitted_by,status,submitted_at,updated_at',
    fields: 'id,title,description,submitted_by,project_id,status,review_note,submitted_at,reviewed_at,updated_at',
    search: ['title'],
    order: 'updated_at',
    title: 'title',
  },
}

function check(result) {
  if (result.error) throw { ...result.error, status: result.status }
  return result
}

export function crmErrorMessage(error) {
  const status = error?.status
  const code = error?.code
  if (status === 401 || code === 'PGRST301' || code === 'PGRST303') {
    return 'Your session may have expired. Sign in again and retry.'
  }
  if (status === 403 || code === '42501') {
    return 'Your account does not have permission for this action.'
  }
  if (code === 'P0002' || code === 'PGRST116' || code === 'PGRST123') {
    return 'This record changed or is unavailable. Reload it and try again.'
  }
  if (code === 'P0003') return error.message || 'This project cannot be deleted because it has linked records.'
  if (code === '23505') return 'This record already exists. Reload to see the latest version.'
  if (code === '23503') return 'A linked record is unavailable. Reload and try again.'
  if (['22023', '23502', '23514', '22P02'].includes(code)) {
    return 'Check the field values or workflow status and try again.'
  }
  if (error instanceof Error && error.name === 'CrmInputError') return error.message
  return 'The CRM request failed. Please try again.'
}

export function crmInputError(message) {
  const error = new Error(message)
  error.name = 'CrmInputError'
  return error
}

function searchPattern(search) {
  const wildcard = search.trim().replace(/[\\%_]/g, '\\$&')
  return '"' + ('%' + wildcard + '%').replace(/[\\"]/g, '\\$&') + '"'
}

async function attachSubmissionAuthors(rows, signal) {
  const authorIds = Array.from(new Set(rows.map((row) => row.submitted_by).filter(Boolean)))
  if (authorIds.length === 0) return rows
  const { data } = check(
    await supabase.from('profiles').select('id,full_name,email').in('id', authorIds).abortSignal(signal)
  )
  const byId = new Map((data || []).map((person) => [person.id, person]))
  return rows.map((row) => ({ ...row, author: row.submitted_by ? byId.get(row.submitted_by) || null : null }))
}

export async function listCrmRecords(type, filters, signal) {
  const record = RECORDS[type]
  const start = filters.page * CRM_PAGE_SIZE
  let query = supabase.from(record.table)
    .select(record.list)
    .order(record.order, { ascending: false })
    .order('id', { ascending: false })
    .range(start, start + CRM_PAGE_SIZE)
  if (filters.status) query = query.eq('status', filters.status)
  if (filters.search) {
    const pattern = searchPattern(filters.search)
    query = query.or(record.search.map((field) => field + '.ilike.' + pattern).join(','))
  }
  if (filters.authorId) query = query.eq('submitted_by', filters.authorId)
  const { data } = check(await query.abortSignal(signal))
  const pageRows = data.slice(0, CRM_PAGE_SIZE)
  const rows = type === 'submissions' && !filters.authorId
    ? await attachSubmissionAuthors(pageRows, signal)
    : pageRows
  return { rows, hasNext: data.length > CRM_PAGE_SIZE }
}

export async function getCrmRecord(type, id, signal, authorId) {
  const record = RECORDS[type]
  let query = supabase.from(record.table).select(record.fields).eq('id', id)
  if (authorId) query = query.eq('submitted_by', authorId)
  const { data } = check(await query.abortSignal(signal).single())
  if (type === 'submissions' && !authorId) {
    const [enriched] = await attachSubmissionAuthors([data], signal)
    return enriched
  }
  return data
}

async function rpc(name, args) {
  const { data } = check(await supabase.rpc(name, args))
  return data
}

async function updateRecord(table, key, id, version, fields) {
  const { data } = check(await supabase.from(table).update(fields)
    .eq(key, id).eq('updated_at', version).select(key).single())
  return data[key]
}

export function saveEnquiry(enquiry, fields) {
  return updateRecord('contact_enquiries', 'id', enquiry.id, enquiry.updated_at, fields)
}

export async function getEnquiryOptions(id, signal) {
  const [people, project] = await Promise.all([
    supabase.from('profiles').select('id,full_name,email,is_active').order('full_name').abortSignal(signal),
    supabase.from('crm_projects').select('id,title').eq('enquiry_id', id).abortSignal(signal).maybeSingle(),
  ])
  return { people: check(people).data, project: check(project).data }
}

export function convertEnquiry(id) {
  return rpc('crm_convert_enquiry', { _enquiry_id: id })
}

export async function saveProject(project, fields) {
  if (project) return updateRecord('crm_projects', 'id', project.id, project.updated_at, fields)
  const { data } = check(await supabase.from('crm_projects').insert(fields).select('id').single())
  return data.id
}

export async function uploadProjectCover(file) {
  const extension = file.type === 'image/webp' ? 'webp' : file.type === 'image/png' ? 'png' : 'jpg'
  const path = `project-covers/${crypto.randomUUID()}.${extension}`
  const { error } = await supabase.storage.from('project-covers').upload(path, file, {
    contentType: file.type,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw error
  return path
}

export async function removeProjectCover(path) {
  if (!path) return
  const { error } = await supabase.storage.from('project-covers').remove([path])
  if (error) throw error
}

export async function getProjectCoverUrl(path) {
  if (!path) return null
  const { data, error } = await supabase.storage.from('project-covers').createSignedUrl(path, 3600)
  if (error) throw error
  return data.signedUrl
}

export async function listApprovedSubmissions(projectId, signal) {
  const { data } = check(await supabase.from('crm_submissions').select('id,title')
    .eq('project_id', projectId).eq('status', 'approved')
    .order('reviewed_at', { ascending: false }).limit(100).abortSignal(signal))
  return data
}

export async function findProjects(search, signal) {
  const { data } = check(await supabase.from('crm_projects').select('id,title')
    .or('title.ilike.' + searchPattern(search)).order('title').limit(20).abortSignal(signal))
  return data
}

export function publishProject(project, submissionId) {
  return rpc('crm_publish_project', {
    _id: project.id, _version: project.updated_at, _submission_id: submissionId,
  })
}

export function publishProjectCopy(project, title, summary) {
  return rpc('crm_publish_project_copy', {
    _id: project.id, _version: project.updated_at, _title: title, _summary: summary,
  })
}

export function savePublicProjectCopy(project, title, summary) {
  return rpc('crm_save_public_project_copy', {
    _id: project.id, _version: project.updated_at,
    _title: title || null, _summary: summary || null,
  })
}

export function deleteProject(project) {
  return rpc('crm_delete_project', { _id: project.id, _version: project.updated_at })
}

export async function getSubmissionHistory(id, signal) {
  const { data } = check(await supabase.from('crm_submission_reviews').select('id,decision,note,reviewed_at')
    .eq('submission_id', id).order('reviewed_at', { ascending: false })
    .order('id', { ascending: false }).limit(20).abortSignal(signal))
  return data
}

export function saveSubmission(entry, fields, submit) {
  return rpc('crm_save_submission', {
    _id: entry?.id ?? null,
    _version: entry?.updated_at ?? null,
    _title: fields.title,
    _description: fields.description,
    _submit: submit,
  })
}

export function deleteSubmission(entry) {
  return rpc('crm_delete_submission', {
    _id: entry.id,
    _version: entry.updated_at,
  })
}

export function reviewSubmission(entry, decision, note, projectId) {
  return rpc('crm_review_submission', {
    _id: entry.id, _version: entry.updated_at, _decision: decision, _note: note, _project_id: projectId,
  })
}

export async function getServiceOverrides(signal) {
  const { data } = check(await supabase.from('crm_service_overrides')
    .select('service_id,title,short_title,description,position,enabled,updated_at').abortSignal(signal))
  return data
}

export async function saveServiceOverride(serviceId, version, fields) {
  if (version) return updateRecord('crm_service_overrides', 'service_id', serviceId, version, fields)
  check(await supabase.from('crm_service_overrides').insert({ service_id: serviceId, ...fields }))
  return serviceId
}

export async function resetServiceOverride(serviceId, version) {
  check(await supabase.from('crm_service_overrides').delete()
    .eq('service_id', serviceId).eq('updated_at', version).select('service_id').single())
}

export async function getWebsiteContent(signal) {
  const { data } = check(await supabase.from('crm_website_content')
    .select('content_key,draft_text,published_text,published_at,updated_at').abortSignal(signal))
  return data
}

export function saveContentDraft(entry, text) {
  return updateRecord('crm_website_content', 'content_key', entry.content_key, entry.updated_at, { draft_text: text })
}

export function publishContent(entry, shouldPublish) {
  return rpc('crm_publish_content', { _key: entry.content_key, _version: entry.updated_at, _publish: shouldPublish })
}

export async function getOverview(signal) {
  const recentTypes = ['enquiries', 'projects', 'submissions']
  const counts = ['new', 'active', 'pending']
  const queries = recentTypes.flatMap((type, index) => {
    const record = RECORDS[type]
    let latest = supabase.from(record.table)
      .select('id,' + record.title + ',status,' + record.order)
      .order(record.order, { ascending: false }).order('id', { ascending: false }).limit(5)
    if (type === 'submissions') latest = latest.eq('status', 'pending')
    const count = supabase.from(record.table).select('id', { count: 'exact', head: true })
      .eq('status', counts[index])
    return [count.abortSignal(signal), latest.abortSignal(signal)]
  })
  queries.push(
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('is_active', true).abortSignal(signal)
  )
  const results = (await Promise.all(queries)).map(check)
  return {
    metrics: [results[0].count, results[2].count, results[4].count, results[6].count],
    recent: [results[1].data, results[3].data, results[5].data],
  }
}

export async function getEditorOverview(userId, signal) {
  const countQueries = SUBMISSION_STATUSES.map((status) =>
    supabase.from('crm_submissions')
      .select('id', { count: 'exact', head: true })
      .eq('submitted_by', userId)
      .eq('status', status)
      .abortSignal(signal)
  )
  const recentQuery = supabase.from('crm_submissions')
    .select('id,title,status,review_note,submitted_at,reviewed_at,updated_at')
    .eq('submitted_by', userId)
    .order('updated_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(5)
    .abortSignal(signal)

  const results = (await Promise.all([...countQueries, recentQuery])).map(check)
  return {
    counts: {
      draft: results[0].count ?? 0,
      pending: results[1].count ?? 0,
      approved: results[2].count ?? 0,
      rejected: results[3].count ?? 0,
    },
    recent: results[4].data || [],
  }
}
