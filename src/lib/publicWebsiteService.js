
import { SERVICES_SECTION_CONTENT } from '../data/servicesData'
import { supabase } from './supabaseClient'

export async function getPublicWebsite(signal) {
  const { data, error } = await supabase.rpc('crm_public_website').abortSignal(signal)
  if (error || !data) return null
  const projects = await Promise.all((data.projects || []).map(async (project) => {
    if (!project.cover_image_path) return project
    const result = await supabase.storage.from('project-covers')
      .createSignedUrl(project.cover_image_path, 3600)
    return { ...project, cover_image_url: result.error ? null : result.data?.signedUrl || null }
  }))
  return { ...data, projects }
}

export function resolvePublicServices(overrides) {
  const defaults = SERVICES_SECTION_CONTENT.items
  if (!overrides?.length) return defaults

  const settings = new Map(overrides.map((row) => [row.service_id, row]))
  return defaults
    .map((service, index) => {
      const override = settings.get(service.id)
      return {
        ...service,
        originalIndex: index,
        position: override?.position ?? index + 1,
        enabled: override?.enabled ?? true,
        title: override?.title ?? service.title,
        shortTitle: override?.short_title ?? service.shortTitle,
        description: override?.description ?? service.description,
      }
    })
    .filter((service) => service.enabled)
    .sort((a, b) => a.position - b.position || a.originalIndex - b.originalIndex)
    .map((service, index) => ({ ...service, step: String(index + 1).padStart(2, '0') }))
}
