import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import i18n from '@/i18n'

import { createPermissionGroupSchema } from './schema'

const schema = createPermissionGroupSchema(i18n.t as TFunction)

describe('permission group schema', () => {
  it('validates code, name and remark', () => {
    expect(schema.safeParse({ code: 'ops_group', name: '运营组', remark: '' }).success).toBe(true)
    expect(schema.safeParse({ code: 'x', name: '运营组', remark: '' }).success).toBe(false)
    expect(schema.safeParse({ code: 'ops_group', name: '', remark: '' }).success).toBe(false)
  })
})
