const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/
const PHONE_RE = /^[+\d\s().-]+$/

const MAX_BODY_BYTES = 16 * 1024
const LIMITS = {
  nameMin: 2,
  nameMax: 100,
  emailMax: 160,
  phoneMax: 30,
  serviceMax: 120,
  messageMin: 10,
  messageMax: 3000,
}

// Per-instance sliding-window rate limiter (basic edge abuse protection)
const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_MAX_REQUESTS = 5
const rateBucket = new Map<string, number[]>()

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function getClientIp(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')
  if (cfIp) return cfIp.trim()
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return 'unknown'
}

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const cutoff = now - RATE_WINDOW_MS
  const existing = (rateBucket.get(ip) ?? []).filter((ts) => ts > cutoff)

  if (existing.length >= RATE_MAX_REQUESTS) {
    rateBucket.set(ip, existing)
    return true
  }

  existing.push(now)
  rateBucket.set(ip, existing)

  // Bound map size in long-lived isolates
  if (rateBucket.size > 500) {
    for (const [key, timestamps] of rateBucket.entries()) {
      const fresh = timestamps.filter((ts) => ts > cutoff)
      if (fresh.length === 0) rateBucket.delete(key)
    }
  }

  return false
}

function filterControlChars(text: string, allowNewline: boolean): string {
  let out = ''
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    if (allowNewline && code === 10) {
      out += '\n'
    } else if ((code >= 32 && code !== 127) || code > 127) {
      out += text[i]
    } else if (!allowNewline && (code === 10 || code === 13 || code === 9)) {
      out += ' '
    }
  }
  return out
}

function stripControlChars(input: string, allowNewlines = false): string {
  if (allowNewlines) {
    return filterControlChars(input.replace(/\r\n?/g, '\n'), true).trim()
  }

  return filterControlChars(input, false)
    .replace(/\s+/g, ' ')
    .trim()
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\//g, '&#x2F;')
}

function formatSubmissionTimestamp(date: Date): string {
  const ist = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'medium',
    timeZone: 'Asia/Kolkata',
    hour12: true,
  }).format(date)

  return `${ist} IST (${date.toISOString()})`
}

function buildEmailHtml(fields: {
  name: string
  email: string
  phone: string
  service: string
  message: string
  submittedAt: string
}): string {
  const safeName = escapeHtml(fields.name)
  const safeEmail = escapeHtml(fields.email)
  const safePhone = escapeHtml(fields.phone || 'Not provided')
  const safeService = escapeHtml(fields.service)
  const safeSubmittedAt = escapeHtml(fields.submittedAt)
  const safeMessageHtml = escapeHtml(fields.message).replace(/\n/g, '<br />')

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>New Website Enquiry — Vista Technologies</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F3F3F3;font-family:Arial,Helvetica,sans-serif;color:#111111;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F3F3F3;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background-color:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid #E5E5E5;">
            <tr>
              <td style="height:5px;background-color:#F47721;font-size:0;line-height:0;">&nbsp;</td>
            </tr>
            <tr>
              <td style="background-color:#111111;padding:24px 28px;">
                <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#F47721;">
                  VISTA TECHNOLOGIES · WEBSITE ENQUIRY
                </p>
                <h1 style="margin:0;font-size:22px;line-height:1.25;font-weight:700;color:#FFFFFF;">
                  New Website Enquiry
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#686868;">
                  A visitor submitted a new project enquiry through the Vista Technologies public contact form. Reply directly to respond to the visitor.
                </p>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-bottom:22px;">
                  <tr>
                    <td style="padding:10px 12px;border:1px solid #E5E5E5;background-color:#F3F3F3;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#686868;width:34%;">
                      Visitor Name
                    </td>
                    <td style="padding:10px 12px;border:1px solid #E5E5E5;font-size:14px;font-weight:600;color:#111111;">
                      ${safeName}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:10px 12px;border:1px solid #E5E5E5;background-color:#F3F3F3;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#686868;">
                      Visitor Email
                    </td>
                    <td style="padding:10px 12px;border:1px solid #E5E5E5;font-size:14px;font-weight:600;color:#111111;">
                      <a href="mailto:${safeEmail}" style="color:#F47721;text-decoration:none;">${safeEmail}</a>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:10px 12px;border:1px solid #E5E5E5;background-color:#F3F3F3;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#686868;">
                      Phone Number
                    </td>
                    <td style="padding:10px 12px;border:1px solid #E5E5E5;font-size:14px;color:#111111;">
                      ${safePhone}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:10px 12px;border:1px solid #E5E5E5;background-color:#F3F3F3;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#686868;">
                      Interested Service
                    </td>
                    <td style="padding:10px 12px;border:1px solid #E5E5E5;font-size:14px;font-weight:600;color:#111111;">
                      ${safeService}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:10px 12px;border:1px solid #E5E5E5;background-color:#F3F3F3;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#686868;">
                      Submitted At
                    </td>
                    <td style="padding:10px 12px;border:1px solid #E5E5E5;font-size:13px;color:#242424;">
                      ${safeSubmittedAt}
                    </td>
                  </tr>
                </table>

                <div style="border:1px solid #E5E5E5;border-left:4px solid #F47721;border-radius:10px;background-color:#F3F3F3;padding:16px 18px;">
                  <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#F47721;">
                    ENQUIRY MESSAGE
                  </p>
                  <p style="margin:0;font-size:14px;line-height:1.65;color:#111111;">
                    ${safeMessageHtml}
                  </p>
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px;border-top:1px solid #E5E5E5;background-color:#FAFAFA;font-size:12px;color:#686868;">
                Sent via Vista Technologies Contact Form
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  const contentType = (req.headers.get('content-type') || '').toLowerCase()
  if (!contentType.includes('application/json')) {
    return jsonResponse({ error: 'Content-Type must be application/json.' }, 415)
  }

  const contentLength = Number(req.headers.get('content-length') || '0')
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Request payload is too large.' }, 413)
  }

  const clientIp = getClientIp(req)
  if (isRateLimited(clientIp)) {
    return jsonResponse(
      { error: 'Too many enquiries submitted recently. Please wait a few minutes before trying again.' },
      429
    )
  }

  const resendApiKey = Deno.env.get('RESEND_API_KEY') ?? ''
  if (!resendApiKey) {
    return jsonResponse({ error: 'Email delivery service is not configured yet.' }, 503)
  }

  let rawText = ''
  try {
    rawText = await req.text()
  } catch {
    return jsonResponse({ error: 'Unable to read request payload.' }, 400)
  }

  if (rawText.length > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Request payload exceeds maximum allowed size.' }, 413)
  }

  let payload: Record<string, unknown>
  try {
    const parsed = JSON.parse(rawText)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400)
    }
    payload = parsed as Record<string, unknown>
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400)
  }

  // Reject automated honeypot submissions cleanly
  if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
    return jsonResponse({ error: 'Invalid submission.' }, 400)
  }

  const name = typeof payload.name === 'string' ? stripControlChars(payload.name, false) : ''
  const email = typeof payload.email === 'string' ? stripControlChars(payload.email, false).toLowerCase() : ''
  const phone = typeof payload.phone === 'string' ? stripControlChars(payload.phone, false) : ''
  const service = typeof payload.service === 'string' ? stripControlChars(payload.service, false) : ''
  const message = typeof payload.message === 'string' ? stripControlChars(payload.message, true) : ''

  if (name.length < LIMITS.nameMin || name.length > LIMITS.nameMax) {
    return jsonResponse(
      { error: `Name must be between ${LIMITS.nameMin} and ${LIMITS.nameMax} characters.` },
      400
    )
  }

  if (!email || email.length > LIMITS.emailMax || !EMAIL_RE.test(email)) {
    return jsonResponse({ error: 'Please provide a valid email address.' }, 400)
  }

  if (phone && (phone.length > LIMITS.phoneMax || !PHONE_RE.test(phone))) {
    return jsonResponse({ error: 'Please provide a valid phone number.' }, 400)
  }

  if (!service || service.length > LIMITS.serviceMax) {
    return jsonResponse({ error: 'Please select an interested service.' }, 400)
  }

  if (message.length < LIMITS.messageMin || message.length > LIMITS.messageMax) {
    return jsonResponse(
      { error: `Enquiry message must be between ${LIMITS.messageMin} and ${LIMITS.messageMax} characters.` },
      400
    )
  }

  const submittedAt = formatSubmissionTimestamp(new Date())
  const htmlBody = buildEmailHtml({
    name,
    email,
    phone,
    service,
    message,
    submittedAt,
  })

  const textBody = [
    'New Website Enquiry — Vista Technologies',
    `Submitted At: ${submittedAt}`,
    `Visitor Name: ${name}`,
    `Visitor Email: ${email}`,
    `Phone Number: ${phone || 'Not provided'}`,
    `Interested Service: ${service}`,
    '',
    'Enquiry Message:',
    message,
  ].join('\n')

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Vista Technologies <onboarding@resend.dev>',
        to: ['vistatechnologies.india@gmail.com'],
        reply_to: email,
        subject: 'New Website Enquiry — Vista Technologies',
        html: htmlBody,
        text: textBody,
      }),
    })

    if (!resendRes.ok) {
      console.error('Resend API error status:', resendRes.status)
      return jsonResponse(
        { error: 'Unable to deliver your enquiry at this time. Please try again shortly.' },
        502
      )
    }

    const resendData = await resendRes.json().catch(() => ({}))
    return jsonResponse({
      ok: true,
      id: typeof resendData?.id === 'string' ? resendData.id : null,
      message: 'Your enquiry has been sent to the Vista Technologies team.',
    })
  } catch (err) {
    console.error('Unexpected enquiry delivery failure:', err instanceof Error ? err.message : 'unknown')
    return jsonResponse(
      { error: 'A network error occurred while sending your enquiry. Please try again.' },
      502
    )
  }
})
