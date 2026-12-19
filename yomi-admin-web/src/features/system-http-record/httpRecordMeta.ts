import type { Tone } from '@/components/ui/badge'
import type { HttpRecordItem } from '@/api/types'

export const METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] as const
export const STATUS_CLASSES = ['2xx', '3xx', '4xx', '5xx'] as const

export const STATUS_CLASS_LABEL_KEYS: Record<string, string> = {
  '2xx': 'system.httpRecord.statusClass.success',
  '3xx': 'system.httpRecord.statusClass.redirect',
  '4xx': 'system.httpRecord.statusClass.clientError',
  '5xx': 'system.httpRecord.statusClass.serverError',
}

const METHOD_TONES: Record<string, Tone> = {
  GET: 'success',
  POST: 'primary',
  PUT: 'warning',
  DELETE: 'danger',
}

export function methodTone(method: string): Tone {
  return METHOD_TONES[method] ?? 'neutral'
}

export function statusTone(statusCode: number): Tone {
  if (statusCode >= 500) return 'danger'
  if (statusCode >= 400) return 'warning'
  if (statusCode >= 300) return 'info'
  return 'success'
}

export function recordResultTone(row: HttpRecordItem): Tone {
  if (row.bizCode && row.bizCode !== 'OK') return 'danger'
  return statusTone(row.statusCode)
}

export function prettyJSON(value: string): string {
  if (!value) return ''
  try {
    return JSON.stringify(JSON.parse(value), null, 2)
  } catch {
    return value
  }
}
