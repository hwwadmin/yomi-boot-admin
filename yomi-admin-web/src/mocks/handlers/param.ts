import { http, delay } from 'msw'

import { nextId, now, params } from '../db'

import {
  ok,
  fail,
  readBody,
  text,
  paramValueType,
  currentUser,
  unauthorized,
  pageOf,
} from './shared'

export const paramHandlers = [
  http.get('*/api/system/param', async ({ request }) => {
    await delay(50)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const keyword = (query.get('keyword') ?? '').trim().toLowerCase()
    const valueType = query.get('valueType') ?? ''
    const status = query.get('status') ?? ''
    const filtered = params.filter((item) => {
      const matchKeyword =
        !keyword ||
        item.key.toLowerCase().includes(keyword) ||
        item.name.toLowerCase().includes(keyword) ||
        item.remark.toLowerCase().includes(keyword)
      return (
        matchKeyword &&
        (!valueType || item.valueType === valueType) &&
        (!status || item.status === status)
      )
    })
    return ok(pageOf(filtered, query))
  }),

  http.get('*/api/system/param/detail', async ({ request }) => {
    await delay(40)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const item = params.find((param) => param.id === query.get('id'))
    if (!item) return fail('ADMIN_PARAM_NOT_FOUND', '参数不存在')
    return ok(item)
  }),

  http.post('*/api/system/param/create', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const key = text(body.key).trim()
    if (params.some((item) => item.key === key)) {
      return fail('ADMIN_PARAM_KEY_EXISTS', '参数键已存在')
    }
    const valueType = paramValueType(body.valueType)
    const item = {
      id: nextId('param'),
      key,
      value: text(body.value),
      valueType,
      name: text(body.name).trim() || key,
      remark: text(body.remark).trim(),
      status: 'ENABLED' as const,
      createTime: now(),
      updateTime: now(),
    }
    params.unshift(item)
    return ok(item)
  }),

  http.post('*/api/system/param/update', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const item = params.find((param) => param.id === text(body.id))
    if (!item) return fail('ADMIN_PARAM_NOT_FOUND', '参数不存在')
    if (body.value !== undefined) item.value = text(body.value)
    if (body.name !== undefined) item.name = text(body.name).trim()
    if (body.remark !== undefined) item.remark = text(body.remark).trim()
    item.updateTime = now()
    return ok()
  }),

  http.post('*/api/system/param/delete', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const id = text(body.id)
    const index = params.findIndex((param) => param.id === id)
    if (index === -1) return ok()
    params.splice(index, 1)
    return ok()
  }),

  http.post('*/api/system/param/set-status', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const item = params.find((param) => param.id === text(body.id))
    if (!item) return fail('ADMIN_PARAM_NOT_FOUND', '参数不存在')
    if (body.status === 'ENABLED' || body.status === 'DISABLED') item.status = body.status
    item.updateTime = now()
    return ok()
  }),
]
