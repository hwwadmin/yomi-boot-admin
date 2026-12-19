import type {
  IdentityView,
  RoleDetail,
  RoleItem,
  PermissionGroupItem,
  PermissionItem,
  UserItem,
  UserSessionItem,
  AuditLogItem,
  HttpRecordItem,
  HttpRecordDetail,
} from '@/api/types'

import { permissions } from './permissions'
import { permissionGroups } from './permissionGroups'
import { roles } from './roles'
import type {
  MockAuditLog,
  MockPermissionGroup,
  MockRole,
  MockSession,
  MockUserRecord,
} from './types'
import { users } from './users'

export function findUserById(id: string): MockUserRecord | undefined {
  return users.find((user) => user.id === id)
}

export function findRoleById(id: string): MockRole | undefined {
  return roles.find((role) => role.id === id)
}

export function roleView(role: MockRole): RoleItem {
  return {
    id: role.id,
    code: role.code,
    name: role.name,
    builtin: role.builtin,
    status: role.status,
    remark: role.remark,
    createTime: role.createTime,
    updateTime: role.updateTime,
  }
}

export function groupView(group: MockPermissionGroup): PermissionGroupItem {
  return {
    id: group.id,
    code: group.code,
    name: group.name,
    status: group.status,
    remark: group.remark,
    createTime: group.createTime,
    updateTime: group.updateTime,
  }
}

export function userView(user: MockUserRecord): UserItem {
  return {
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    email: user.email,
    phone: user.phone,
    status: user.status,
    roles: user.roleIds
      .map((id) => findRoleById(id))
      .filter((role): role is MockRole => role !== undefined)
      .map((role) => ({ id: role.id, code: role.code, name: role.name, status: role.status })),
    createdAt: user.createdAt,
  }
}

export function isSuper(user: MockUserRecord): boolean {
  return user.roleIds.some((id) => {
    const role = findRoleById(id)
    return role?.code === 'super_admin' && role.status === 'ENABLED'
  })
}

export function aggregatedPermissionIdsOfRole(role: MockRole): string[] {
  const ids = new Set<string>()
  for (const groupId of role.groupIds) {
    const group = permissionGroups.find((item) => item.id === groupId)
    if (!group) continue
    for (const permissionId of group.permissionIds) ids.add(permissionId)
  }
  return [...ids]
}

export function effectivePermissionIdsOfRole(role: MockRole): string[] {
  const ids = new Set<string>()
  for (const groupId of role.groupIds) {
    const group = permissionGroups.find((item) => item.id === groupId)
    if (!group || group.status !== 'ENABLED') continue
    for (const permissionId of group.permissionIds) {
      const permission = permissions.find((item) => item.id === permissionId)
      if (permission?.status === 'ENABLED') ids.add(permissionId)
    }
  }
  return [...ids]
}

export function roleDetail(role: MockRole): RoleDetail {
  return {
    ...roleView(role),
    groupIds: role.groupIds,
    permissionIds: aggregatedPermissionIdsOfRole(role),
    effectivePermissionIds: effectivePermissionIdsOfRole(role),
  }
}

export function effectivePermissionsOfUser(user: MockUserRecord): PermissionItem[] {
  const ids = new Set<string>()
  for (const roleId of user.roleIds) {
    const role = findRoleById(roleId)
    if (!role || role.status !== 'ENABLED') continue
    for (const permissionId of effectivePermissionIdsOfRole(role)) ids.add(permissionId)
  }
  return permissions.filter((item) => item.status === 'ENABLED' && ids.has(item.id))
}

export function visibleMenus(user: MockUserRecord): PermissionItem[] {
  const menus = permissions.filter((item) => item.type === 'MENU' && item.status === 'ENABLED')
  if (isSuper(user)) return menus
  const granted = new Set(effectivePermissionsOfUser(user).map((item) => item.id))
  return menus.filter((item) => granted.has(item.id))
}

export function grantedCodes(user: MockUserRecord): string[] {
  if (isSuper(user)) return ['*']
  return effectivePermissionsOfUser(user).map((item) => item.code)
}

export function identity(user: MockUserRecord): IdentityView {
  return {
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    email: user.email,
    phone: user.phone,
    roles: user.roleIds
      .map((id) => findRoleById(id))
      .filter((role): role is MockRole => role !== undefined)
      .map((role) => ({ code: role.code, name: role.name, status: role.status })),
    permissions: grantedCodes(user),
    menus: visibleMenus(user).map((item) => ({
      code: item.code,
      name: item.name,
      uiPath: item.uiPath ?? '',
    })),
  }
}

export function sessionView(session: MockSession, current: MockUserRecord): UserSessionItem {
  return {
    ...session,
    current: session.sessionId === 'mock-session-current' && session.userId === current.id,
  }
}

export function auditLogItem(log: MockAuditLog): AuditLogItem {
  return { ...log }
}

export function httpRecordItem(record: HttpRecordDetail): HttpRecordItem {
  return {
    id: record.id,
    serviceType: record.serviceType,
    serviceVersion: record.serviceVersion,
    traceParent: record.traceParent,
    requestAt: record.requestAt,
    durationMs: record.durationMs,
    method: record.method,
    path: record.path,
    route: record.route,
    clientIp: record.clientIp,
    userId: record.userId,
    clientType: record.clientType,
    statusCode: record.statusCode,
    bizCode: record.bizCode,
    bizMsg: record.bizMsg,
  }
}
