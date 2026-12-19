import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import i18n from '@/i18n'

import { createResetPasswordSchema, createUserFormSchema } from './schema'

const t = i18n.t as TFunction
const base = {
  username: 'alice_01',
  password: 'secret123',
  nickname: 'Alice',
  email: 'alice@example.com',
  phone: '13800138000',
  status: 'ENABLED' as const,
}

describe('user form schema', () => {
  it('requires password on create and allows empty password on edit', () => {
    const createSchema = createUserFormSchema(t, false)
    const editSchema = createUserFormSchema(t, true)

    expect(createSchema.safeParse(base).success).toBe(true)
    expect(createSchema.safeParse({ ...base, password: '' }).success).toBe(false)
    expect(createSchema.safeParse({ ...base, password: '123' }).success).toBe(false)
    expect(editSchema.safeParse({ ...base, password: '' }).success).toBe(true)
  })

  it('validates username, email and phone formats', () => {
    const schema = createUserFormSchema(t, false)
    expect(schema.safeParse({ ...base, username: 'ab' }).success).toBe(false)
    expect(schema.safeParse({ ...base, email: 'invalid' }).success).toBe(false)
    expect(schema.safeParse({ ...base, phone: '123' }).success).toBe(false)
    expect(schema.safeParse({ ...base, email: '', phone: '' }).success).toBe(true)
  })

  it('validates reset password length', () => {
    const schema = createResetPasswordSchema(t)
    expect(schema.safeParse({ newPassword: 'secret123' }).success).toBe(true)
    expect(schema.safeParse({ newPassword: '123' }).success).toBe(false)
  })
})
