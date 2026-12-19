import { params } from './params'
import { permissions } from './permissions'
import { permissionGroups } from './permissionGroups'
import { roles } from './roles'
import { users } from './users'

export const tokens = new Map<string, string>()
export const captchaStore = new Map<string, { code: string; expiresAt: number }>()

export let nextRoleId = roles.length + 1
export let nextGroupId = permissionGroups.length + 1
export let nextUserId = users.length + 1
export let nextPermissionId = permissions.length + 1
export let nextParamId = params.length + 1

export function nextId(kind: 'role' | 'group' | 'user' | 'permission' | 'param'): string {
  if (kind === 'role') return `r${nextRoleId++}`
  if (kind === 'group') return `g${nextGroupId++}`
  if (kind === 'user') return String(100000000000000000n + BigInt(nextUserId++))
  if (kind === 'permission') return `p${nextPermissionId++}`
  return `param${nextParamId++}`
}
