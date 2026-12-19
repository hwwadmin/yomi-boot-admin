import type { PermissionGroupItem, RoleItem, Status } from '@/api/types'

export interface MockRole extends RoleItem {
  groupIds: string[]
}

export interface MockPermissionGroup extends PermissionGroupItem {
  permissionIds: string[]
}

export interface MockUserRecord {
  id: string
  username: string
  nickname: string
  email: string
  phone: string
  status: Status
  roleIds: string[]
  createdAt: number
}

export interface MockSession {
  sessionId: string
  userId: string
  username: string
  nickname: string
  clientType: string
  loginIp: string
  userAgent: string
  loginAt: number
  expireAt: number
}

export interface MockAuditLog {
  id: string
  auditId: string
  phase: 'STARTED' | 'FINISHED'
  eventCode: string
  operatorId: string
  operatorName: string
  clientIp: string
  targetType: string
  targetId: string
  targetName: string
  result: 'PENDING' | 'SUCCESS' | 'FAILURE'
  bizCode: string
  createTime: number
}
