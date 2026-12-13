
import { SERVICES_SECTION_CONTENT } from '../data/servicesData'
import { supabase } from './supabaseClient'

export async function getPublicWebsite(signal) {
  const { data, error } = await supabase.rpc('crm_public_website').abortSignal(signal)
  return error ? null : data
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
