import { seedTime } from './constants'
import type { MockUserRecord } from './types'

export const users: MockUserRecord[] = Array.from({ length: 28 }, (_, index) => {
  const id = index + 1
  return {
    id: String(100000000000000000n + BigInt(id)),
    username: id === 1 ? 'admin' : `user${String(id).padStart(3, '0')}`,
    nickname: id === 1 ? '超级管理员' : `用户${id}`,
    email: `user${id}@yomi.dev`,
    phone: `138${String(10000000 + id * 7).slice(0, 8)}`,
    status: id % 7 === 0 ? 'DISABLED' : 'ENABLED',
    roleIds: id === 1 ? ['r1'] : id === 2 ? ['r2'] : id === 3 ? ['r3'] : [],
    createdAt: seedTime - (28 - id) * 86_400_000,
  }
})

export const userPasswords = new Map<string, string>([
  ['admin', 'admin123'],
  ['user002', 'test1234'],
  ['user003', 'test1234'],
])
