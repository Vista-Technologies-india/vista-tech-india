
const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

export function crmDate(value) {
  return value == null ? '—' : dateFormat.format(new Date(value))
}

export function statusLabel(value) {
  return value.replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
}
