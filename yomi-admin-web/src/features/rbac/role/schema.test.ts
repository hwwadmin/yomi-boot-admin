import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import i18n from '@/i18n'

import { createRoleSchema } from './schema'

const schema = createRoleSchema(i18n.t as TFunction)

describe('role schema', () => {
  it('validates code pattern and required name', () => {
    expect(schema.safeParse({ code: 'ops_admin', name: '运营', remark: '' }).success).toBe(true)
    expect(schema.safeParse({ code: 'Bad Code', name: '运营', remark: '' }).success).toBe(false)
    expect(schema.safeParse({ code: 'ops_admin', name: ' ', remark: '' }).success).toBe(false)
    expect(
      schema.safeParse({ code: 'ops_admin', name: '运营', remark: 'a'.repeat(256) }).success,
    ).toBe(false)
  })
})
