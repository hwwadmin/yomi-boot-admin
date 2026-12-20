import type { PermissionItem } from '@/api/types'

import { seedTime } from './constants'

type PermissionSeed = {
  code: string
  name: string
  type: 'MENU' | 'API'
  uiPath?: string
  httpMethod?: string
  httpPath?: string
}

const permissionSeeds: PermissionSeed[] = [
  { code: 'system', name: '系统管理', type: 'MENU', uiPath: '/system' },
  { code: 'audit', name: '运营审计', type: 'MENU', uiPath: '/audit' },
  { code: 'system:user', name: '系统用户', type: 'MENU', uiPath: '/system/user' },
  { code: 'system:role', name: '角色', type: 'MENU', uiPath: '/system/role' },
  {
    code: 'system:permission-group',
    name: '权限组',
    type: 'MENU',
    uiPath: '/system/permission-group',
  },
  { code: 'system:permission', name: '权限', type: 'MENU', uiPath: '/system/permission' },
  {
    code: 'system:http-record',
    name: '访问记录',
    type: 'MENU',
    uiPath: '/system/http-record',
  },
  { code: 'system:audit-log', name: '审计日志', type: 'MENU', uiPath: '/system/audit-log' },
  { code: 'system:param', name: '系统参数', type: 'MENU', uiPath: '/system/param' },
  {
    code: 'system:user:list',
    name: '用户列表',
    type: 'API',
    httpMethod: 'GET',
    httpPath: '/api/system/user',
  },
  {
    code: 'system:user:create',
    name: '创建用户',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/user/create',
  },
  {
    code: 'system:user:update',
    name: '更新用户',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/user/update',
  },
  {
    code: 'system:user:delete',
    name: '删除用户',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/user/delete',
  },
  {
    code: 'system:user:reset-password',
    name: '重置用户密码',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/user/reset-password',
  },
  {
    code: 'system:user:role:list',
    name: '用户角色查询',
    type: 'API',
    httpMethod: 'GET',
    httpPath: '/api/system/user/role',
  },
  {
    code: 'system:user:role:bind',
    name: '用户角色绑定',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/user/bind-role',
  },
  {
    code: 'system:user:session:list',
    name: '用户会话列表',
    type: 'API',
    httpMethod: 'GET',
    httpPath: '/api/system/user/session',
  },
  {
    code: 'system:user:session:revoke',
    name: '强制下线会话',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/user/session/revoke',
  },
  {
    code: 'system:user:session:revoke-all',
    name: '强制下线全部会话',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/user/session/revoke-all',
  },
  {
    code: 'system:role:list',
    name: '角色列表',
    type: 'API',
    httpMethod: 'GET',
    httpPath: '/api/system/role',
  },
  {
    code: 'system:role:detail',
    name: '角色详情',
    type: 'API',
    httpMethod: 'GET',
    httpPath: '/api/system/role/detail',
  },
  {
    code: 'system:role:create',
    name: '创建角色',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/role/create',
  },
  {
    code: 'system:role:update',
    name: '更新角色',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/role/update',
  },
  {
    code: 'system:role:delete',
    name: '删除角色',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/role/delete',
  },
  {
    code: 'system:role:status',
    name: '角色启停',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/role/set-status',
  },
  {
    code: 'system:role:bind-group',
    name: '角色绑定权限组',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/role/bind-group',
  },
  {
    code: 'system:rbac_cache:refresh',
    name: '刷新鉴权缓存',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/rbac-cache/refresh',
  },
  {
    code: 'system:permission:list',
    name: '权限列表',
    type: 'API',
    httpMethod: 'GET',
    httpPath: '/api/system/permission',
  },
  {
    code: 'system:permission:create',
    name: '创建权限',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/permission/create',
  },
  {
    code: 'system:permission:update',
    name: '更新权限',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/permission/update',
  },
  {
    code: 'system:permission:delete',
    name: '删除权限',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/permission/delete',
  },
  {
    code: 'system:permission:status',
    name: '权限启停',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/permission/set-status',
  },
  {
    code: 'system:permission-group:list',
    name: '权限组列表',
    type: 'API',
    httpMethod: 'GET',
    httpPath: '/api/system/permission-group',
  },
  {
    code: 'system:permission-group:detail',
    name: '权限组详情',
    type: 'API',
    httpMethod: 'GET',
    httpPath: '/api/system/permission-group/detail',
  },
  {
    code: 'system:permission-group:create',
    name: '创建权限组',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/permission-group/create',
  },
  {
    code: 'system:permission-group:update',
    name: '更新权限组',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/permission-group/update',
  },
  {
    code: 'system:permission-group:delete',
    name: '删除权限组',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/permission-group/delete',
  },
  {
    code: 'system:permission-group:status',
    name: '权限组启停',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/permission-group/set-status',
  },
  {
    code: 'system:permission-group:bind-permission',
    name: '权限组绑定权限',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/permission-group/bind-permission',
  },
  {
    code: 'system:http-record:list',
    name: '访问记录列表',
    type: 'API',
    httpMethod: 'GET',
    httpPath: '/api/system/http-record',
  },
  {
    code: 'system:http-record:detail',
    name: '访问记录详情',
    type: 'API',
    httpMethod: 'GET',
    httpPath: '/api/system/http-record/detail',
  },
  {
    code: 'system:audit-log:list',
    name: '审计日志列表',
    type: 'API',
    httpMethod: 'GET',
    httpPath: '/api/system/audit-log',
  },
  {
    code: 'system:param:list',
    name: '参数列表',
    type: 'API',
    httpMethod: 'GET',
    httpPath: '/api/system/param',
  },
  {
    code: 'system:param:detail',
    name: '参数详情',
    type: 'API',
    httpMethod: 'GET',
    httpPath: '/api/system/param/detail',
  },
  {
    code: 'system:param:create',
    name: '创建参数',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/param/create',
  },
  {
    code: 'system:param:update',
    name: '更新参数',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/param/update',
  },
  {
    code: 'system:param:delete',
    name: '删除参数',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/param/delete',
  },
  {
    code: 'system:param:status',
    name: '参数启停',
    type: 'API',
    httpMethod: 'POST',
    httpPath: '/api/system/param/set-status',
  },
]

export const permissions: PermissionItem[] = permissionSeeds.map((seed, index) => ({
  id: `p${index + 1}`,
  code: seed.code,
  name: seed.name,
  type: seed.type,
  uiPath: seed.uiPath,
  httpMethod: seed.httpMethod,
  httpPath: seed.httpPath,
  status: 'ENABLED',
  remark: '',
  createTime: seedTime,
  updateTime: seedTime,
}))

export function permissionIdsOfCodes(codes: string[]): string[] {
  return codes
    .map((code) => permissions.find((item) => item.code === code)?.id)
    .filter((id): id is string => id !== undefined)
}
