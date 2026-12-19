import { HttpResponse } from 'msw'

import type { ParamValueType } from '@/api/types'

import { captchaStore, now, tokens, users, type MockUserRecord } from '../db'

export type Body = Record<string, unknown>

export const ok = <T>(data?: T) =>
  HttpResponse.json({
    code: 'OK',
    msg: 'success',
    timestamp: Date.now(),
    ...(data === undefined ? {} : { data }),
  })

export const fail = (code: string, msg = code) =>
  HttpResponse.json({ code, msg, timestamp: Date.now() })

export async function readBody(request: Request): Promise<Body> {
  try {
    const value: unknown = await request.json()
    if (typeof value === 'object' && value !== null) return value as Body
    return {}
  } catch {
    return {}
  }
}

export function text(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value)
}

export function paramValueType(value: unknown): ParamValueType {
  const raw = text(value)
  return raw === 'BOOL' || raw === 'INT' || raw === 'JSON' ? raw : 'STRING'
}

export function textList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string')
}

export function currentUser(request: Request): MockUserRecord | null {
  const header = request.headers.get('authorization')
  if (!header?.startsWith('Bearer ')) return null
  const token = header.slice('Bearer '.length)
  let username = tokens.get(token)
  if (username === undefined && token.startsWith('mock.')) {
    const rest = token.slice('mock.'.length)
    const dot = rest.indexOf('.')
    username = decodeURIComponent(dot === -1 ? rest : rest.slice(0, dot))
  }
  if (!username) return null
  return users.find((user) => user.username === username) ?? null
}

export function unauthorized() {
  return fail('TOKEN_REQUIRED', '登录已过期，请重新登录')
}

export function pageOf<T>(items: T[], query: URLSearchParams) {
  const page = Math.max(1, Number(query.get('page')) || 1)
  const pageSize = Math.min(200, Math.max(1, Number(query.get('pageSize')) || 10))
  const start = (page - 1) * pageSize
  return { items: items.slice(start, start + pageSize), total: items.length }
}

export function createCaptcha() {
  for (const [key, value] of captchaStore) {
    if (value.expiresAt < now()) captchaStore.delete(key)
  }
  const code = String(Math.floor(1000 + Math.random() * 9000))
  const id = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
  const expiresIn = 180
  captchaStore.set(id, { code, expiresAt: now() + expiresIn * 1000 })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="60" viewBox="0 0 160 60"><rect width="160" height="60" fill="rgb(242,243,245)"/><text x="80" y="42" text-anchor="middle" font-family="monospace" font-size="32" font-weight="700" letter-spacing="8" fill="rgb(48,49,51)">${code}</text></svg>`
  return {
    id,
    image: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    expiresIn,
  }
}
