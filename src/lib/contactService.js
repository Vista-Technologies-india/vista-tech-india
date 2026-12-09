import { supabase } from './supabaseClient'

async function extractEnquiryError(error) {
  if (!error) return 'Unable to send your enquiry right now.'

  const name = error.name || ''
  if (name === 'FunctionsFetchError' || name === 'FunctionsRelayError') {
    return 'Unable to reach the enquiry service right now. Please try again shortly.'
  }

  if (error.context && typeof error.context.json === 'function') {
    const status = error.context.status
    if (status === 404) {
      return 'The contact enquiry service has not been deployed yet. Please try again later.'
    }
    try {
      const body = await error.context.json()
      if (body?.error) return body.error
    } catch {
      // Ignore JSON parse fallback
    }
  }

  return error.message || 'Unable to send your enquiry right now.'
}

export async function submitContactEnquiry(payload) {
  try {
    const { data, error } = await supabase.functions.invoke('send-contact-enquiry', {
      body: payload,
    })

    if (error) {
      const message = await extractEnquiryError(error)
      return { ok: false, error: message }
    }

    if (!data?.ok) {
      return {
        ok: false,
        error: data?.error || 'Unexpected response from the enquiry service.',
      }
    }

    return { ok: true, data }
  } catch {
    return {
      ok: false,
      error: 'A network error occurred while sending your enquiry. Please try again.',
    }
  }
}
