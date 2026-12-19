import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import i18n from '@/i18n'

import { createParamSchema } from './schema'

const schema = createParamSchema(i18n.t as TFunction)
const base = {
  name: '开关',
  key: 'feature.flag',
  remark: '',
}

describe('param schema', () => {
  it('validates typed values', () => {
    expect(schema.safeParse({ ...base, valueType: 'BOOL', value: 'true' }).success).toBe(true)
    expect(schema.safeParse({ ...base, valueType: 'BOOL', value: 'yes' }).success).toBe(false)

    expect(schema.safeParse({ ...base, valueType: 'INT', value: '-42' }).success).toBe(true)
    expect(schema.safeParse({ ...base, valueType: 'INT', value: 'abc' }).success).toBe(false)
    expect(
      schema.safeParse({ ...base, valueType: 'INT', value: '9223372036854775808' }).success,
    ).toBe(false)

    expect(schema.safeParse({ ...base, valueType: 'JSON', value: '{"a":1}' }).success).toBe(true)
    expect(schema.safeParse({ ...base, valueType: 'JSON', value: '{bad' }).success).toBe(false)
  })

  it('rejects invalid key and overlong string values', () => {
    expect(
      schema.safeParse({ name: 'n', key: 'Bad.Key', valueType: 'STRING', value: '', remark: '' })
        .success,
    ).toBe(false)
    expect(
      schema.safeParse({
        ...base,
        valueType: 'STRING',
        value: 'a'.repeat(2049),
      }).success,
    ).toBe(false)
  })
})
