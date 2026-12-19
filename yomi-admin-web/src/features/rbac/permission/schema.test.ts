import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import i18n from '@/i18n'

import { createPermissionSchema } from './schema'

const schema = createPermissionSchema(i18n.t as TFunction)
const base = {
  type: 'MENU' as const,
  code: 'system:user',
  name: '用户管理',
  uiPath: '/system/user',
  httpMethod: '',
  httpPath: '',
  remark: '',
}

describe('permission schema', () => {
  it('validates MENU and API resource fields', () => {
    expect(schema.safeParse(base).success).toBe(true)
    expect(schema.safeParse({ ...base, uiPath: '' }).success).toBe(false)
    expect(schema.safeParse({ ...base, uiPath: 'system/user' }).success).toBe(false)

    expect(
      schema.safeParse({
        ...base,
        type: 'API',
        uiPath: '',
        httpMethod: 'GET',
        httpPath: '/api/system/user',
      }).success,
    ).toBe(true)
    expect(
      schema.safeParse({
        ...base,
        type: 'API',
        uiPath: '',
        httpMethod: '',
        httpPath: 'api/system/user',
      }).success,
    ).toBe(false)
  })

  it('rejects malformed codes', () => {
    expect(schema.safeParse({ ...base, code: 'Bad Code' }).success).toBe(false)
  })
})
