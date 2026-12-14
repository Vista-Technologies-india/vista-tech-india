
const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

export function crmDate(value) {
  return value == null ? '—' : dateFormat.format(new Date(value))
}

export function statusLabel(value) {
  return value.replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
}

const SUBMISSION_STATUS_LABELS = {
  draft: 'Draft',
  pending: 'Pending Review',
  approved: 'Approved',
  rejected: 'Needs Revision',
}

export function submissionStatusLabel(value) {
  return SUBMISSION_STATUS_LABELS[value] || statusLabel(value)
}
