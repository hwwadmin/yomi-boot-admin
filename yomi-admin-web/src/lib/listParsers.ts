import type { Status } from '@/api/types'

export const PAGE_SIZE_OPTIONS = [10, 20, 50] as const
export type PageSizeParam = (typeof PAGE_SIZE_OPTIONS)[number]

export function createEnumParamParser<T extends string>(values: readonly T[]) {
  return (raw: string): T | '' | undefined =>
    raw === '' || values.includes(raw as T) ? (raw as T | '') : undefined
}

export const parseStatusParam = createEnumParamParser<Status>(['ENABLED', 'DISABLED'])

export function parsePageSizeParam(raw: string): PageSizeParam | undefined {
  const value = Number(raw)
  return (PAGE_SIZE_OPTIONS as readonly number[]).includes(value)
    ? (value as PageSizeParam)
    : undefined
}

export function normalizeStatus(value: string): Status | '' {
  return value === 'ENABLED' || value === 'DISABLED' ? value : ''
}
