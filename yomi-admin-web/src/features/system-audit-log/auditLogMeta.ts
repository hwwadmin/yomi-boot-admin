import type { TFunction } from 'i18next'

import type { Tone } from '@/components/ui/badge'
import i18n from '@/i18n'
import type { AuditLogResult } from '@/api/types'

export const EVENT_CODES = ['auth.login', 'auth.change_password', 'auth.reset_password'] as const

const EVENT_LABEL_KEYS: Record<string, string> = {
  'auth.login': 'system.auditLog.events.login',
  'auth.change_password': 'system.auditLog.events.changePassword',
  'auth.reset_password': 'system.auditLog.events.resetPassword',
}

export const RESULT_TONES: Record<AuditLogResult, Tone> = {
  PENDING: 'info',
  SUCCESS: 'success',
  FAILURE: 'danger',
}

export function eventLabel(t: TFunction, code: string): string {
  const key = EVENT_LABEL_KEYS[code]
  return key ? t(key) : code
}

export function bizCodeText(t: TFunction, code: string): string {
  if (!code || code === 'OK') return ''
  const key = `errors.codes.${code}`
  return i18n.exists(key) ? t(key) : code
}
