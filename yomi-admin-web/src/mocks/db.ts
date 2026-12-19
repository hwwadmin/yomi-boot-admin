import type {
  AuditLogItem,
  HttpRecordDetail,
  HttpRecordItem,
  IdentityView,
  ParamItem,
  PermissionGroupItem,
  PermissionItem,
  RoleDetail,
  RoleItem,
  Status,
  UserItem,
  UserSessionItem,
} from '@/api/types'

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

export const now = () => Date.now()

type PermissionSeed = {
  code: string
  name: string
  type: 'MENU' | 'API'
  uiPath?: string
  httpMethod?: string
  httpPath?: string
}

const permissionSeeds: PermissionSeed[] = [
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

const seedTime = now()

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

export const permissionGroups: MockPermissionGroup[] = [
  {
    id: 'g1',
    code: 'system_user',
    name: '用户管理',
    status: 'ENABLED',
    remark: '用户菜单、用户维护、角色绑定与在线会话',
    permissionIds: permissionIdsOfCodes([
      'system:user',
      'system:user:list',
      'system:user:create',
      'system:user:update',
      'system:user:delete',
      'system:user:reset-password',
      'system:user:role:bind',
      'system:user:session:list',
      'system:user:session:revoke',
      'system:user:session:revoke-all',
    ]),
    createTime: seedTime,
    updateTime: seedTime,
  },
  {
    id: 'g2',
    code: 'system_role',
    name: '角色管理',
    status: 'ENABLED',
    remark: '角色菜单、角色维护与权限组绑定',
    permissionIds: permissionIdsOfCodes([
      'system:role',
      'system:role:list',
      'system:role:detail',
      'system:role:create',
      'system:role:update',
      'system:role:delete',
      'system:role:status',
      'system:role:bind-group',
      'system:rbac_cache:refresh',
      'system:permission:list',
      'system:permission-group:list',
    ]),
    createTime: seedTime,
    updateTime: seedTime,
  },
  {
    id: 'g3',
    code: 'system_permission',
    name: '权限管理',
    status: 'ENABLED',
    remark: '权限目录与权限组的查看与维护',
    permissionIds: permissionIdsOfCodes([
      'system:permission',
      'system:permission-group',
      'system:permission:list',
      'system:permission:create',
      'system:permission:update',
      'system:permission:delete',
      'system:permission:status',
      'system:permission-group:list',
      'system:permission-group:detail',
      'system:permission-group:create',
      'system:permission-group:update',
      'system:permission-group:delete',
      'system:permission-group:status',
      'system:permission-group:bind-permission',
    ]),
    createTime: seedTime,
    updateTime: seedTime,
  },
  {
    id: 'g4',
    code: 'system_http_record',
    name: '访问记录',
    status: 'ENABLED',
    remark: '访问记录菜单、列表与详情',
    permissionIds: permissionIdsOfCodes([
      'system:http-record',
      'system:http-record:list',
      'system:http-record:detail',
    ]),
    createTime: seedTime,
    updateTime: seedTime,
  },
  {
    id: 'g5',
    code: 'system_audit_log',
    name: '审计日志',
    status: 'ENABLED',
    remark: '操作审计日志查询',
    permissionIds: permissionIdsOfCodes(['system:audit-log', 'system:audit-log:list']),
    createTime: seedTime,
    updateTime: seedTime,
  },
  {
    id: 'g6',
    code: 'system_param',
    name: '系统参数',
    status: 'ENABLED',
    remark: '系统参数配置维护',
    permissionIds: permissionIdsOfCodes([
      'system:param',
      'system:param:list',
      'system:param:detail',
      'system:param:create',
      'system:param:update',
      'system:param:delete',
      'system:param:status',
    ]),
    createTime: seedTime,
    updateTime: seedTime,
  },
]

export const roles: MockRole[] = [
  {
    id: 'r1',
    code: 'super_admin',
    name: '超级管理员',
    builtin: true,
    status: 'ENABLED',
    remark: '内置角色，拥有全部权限',
    groupIds: [],
    createTime: seedTime,
    updateTime: seedTime,
  },
  {
    id: 'r2',
    code: 'viewer',
    name: '只读角色',
    builtin: false,
    status: 'ENABLED',
    remark: '仅可查看用户信息',
    groupIds: ['g1'],
    createTime: seedTime,
    updateTime: seedTime,
  },
  {
    id: 'r3',
    code: 'auditor',
    name: '审计员',
    builtin: false,
    status: 'ENABLED',
    remark: '查看操作审计日志',
    groupIds: ['g5'],
    createTime: seedTime,
    updateTime: seedTime,
  },
]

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

export const sessions: MockSession[] = [
  {
    sessionId: 'mock-session-current',
    userId: users[0]!.id,
    username: users[0]!.username,
    nickname: users[0]!.nickname,
    clientType: 'admin',
    loginIp: '127.0.0.1',
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36',
    loginAt: seedTime - 15 * 60_000,
    expireAt: seedTime + 105 * 60_000,
  },
  {
    sessionId: 'mock-session-phone',
    userId: users[0]!.id,
    username: users[0]!.username,
    nickname: users[0]!.nickname,
    clientType: 'admin',
    loginIp: '192.168.1.24',
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
    loginAt: seedTime - 40 * 60_000,
    expireAt: seedTime + 80 * 60_000,
  },
  {
    sessionId: 'mock-session-user002',
    userId: users[1]!.id,
    username: users[1]!.username,
    nickname: users[1]!.nickname,
    clientType: 'admin',
    loginIp: '10.0.0.8',
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36',
    loginAt: seedTime - 5 * 60_000,
    expireAt: seedTime + 115 * 60_000,
  },
]

export const params: ParamItem[] = [
  {
    id: 'param1',
    key: 'order.auto_cancel_days',
    value: '7',
    valueType: 'INT',
    name: '订单自动取消天数',
    remark: '未支付订单超过该天数自动取消',
    status: 'ENABLED',
    createTime: seedTime - 10 * 86_400_000,
    updateTime: seedTime - 3 * 86_400_000,
  },
  {
    id: 'param2',
    key: 'feature.new_login',
    value: 'true',
    valueType: 'BOOL',
    name: '新版登录开关',
    remark: '控制是否启用新版登录流程',
    status: 'ENABLED',
    createTime: seedTime - 9 * 86_400_000,
    updateTime: seedTime - 2 * 86_400_000,
  },
  {
    id: 'param3',
    key: 'site.notice',
    value: '欢迎使用 Yomi Admin',
    valueType: 'STRING',
    name: '站点公告',
    remark: '登录页与首页展示的公告文案',
    status: 'ENABLED',
    createTime: seedTime - 8 * 86_400_000,
    updateTime: seedTime - 86_400_000,
  },
  {
    id: 'param4',
    key: 'upload.jwt_config',
    value: '{"expiresIn":3600,"maxSize":20}',
    valueType: 'JSON',
    name: '上传配置',
    remark: '上传大小与凭证有效期配置',
    status: 'ENABLED',
    createTime: seedTime - 7 * 86_400_000,
    updateTime: seedTime - 86_400_000,
  },
  {
    id: 'param5',
    key: 'risk.control_enabled',
    value: 'false',
    valueType: 'BOOL',
    name: '风控开关',
    remark: '停用后业务读取方回退默认值',
    status: 'DISABLED',
    createTime: seedTime - 6 * 86_400_000,
    updateTime: seedTime - 5 * 86_400_000,
  },
  {
    id: 'param6',
    key: 'export.max_rows',
    value: '5000',
    valueType: 'INT',
    name: '导出最大行数',
    remark: '单次导出允许的最大数据量',
    status: 'ENABLED',
    createTime: seedTime - 5 * 86_400_000,
    updateTime: seedTime - 4 * 86_400_000,
  },
  {
    id: 'param7',
    key: 'seo.default_title',
    value: 'Yomi Admin',
    valueType: 'STRING',
    name: '默认站点标题',
    remark: '浏览器默认标题',
    status: 'ENABLED',
    createTime: seedTime - 4 * 86_400_000,
    updateTime: seedTime - 3 * 86_400_000,
  },
  {
    id: 'param8',
    key: 'notify.retry_policy',
    value: '{"maxRetry":3,"intervalSeconds":30}',
    valueType: 'JSON',
    name: '通知重试策略',
    remark: '失败通知重试次数与间隔',
    status: 'DISABLED',
    createTime: seedTime - 3 * 86_400_000,
    updateTime: seedTime - 2 * 86_400_000,
  },
]

export const auditLogs: MockAuditLog[] = [
  {
    id: 'a12',
    auditId: '9006',
    phase: 'STARTED',
    eventCode: 'auth.reset_password',
    operatorId: '100000000000000001',
    operatorName: 'admin',
    clientIp: '127.0.0.1',
    targetType: 'user',
    targetId: '100000000000000002',
    targetName: '用户2',
    result: 'PENDING',
    bizCode: '',
    createTime: seedTime - 8 * 60_000 - 1000,
  },
  {
    id: 'a6',
    auditId: '9006',
    phase: 'FINISHED',
    eventCode: 'auth.reset_password',
    operatorId: '100000000000000001',
    operatorName: 'admin',
    clientIp: '127.0.0.1',
    targetType: 'user',
    targetId: '100000000000000002',
    targetName: '用户2',
    result: 'SUCCESS',
    bizCode: 'OK',
    createTime: seedTime - 8 * 60_000,
  },
  {
    id: 'a11',
    auditId: '9005',
    phase: 'STARTED',
    eventCode: 'auth.change_password',
    operatorId: '100000000000000002',
    operatorName: 'user002',
    clientIp: '127.0.0.1',
    targetType: '',
    targetId: '0',
    targetName: '',
    result: 'PENDING',
    bizCode: '',
    createTime: seedTime - 20 * 60_000 - 1000,
  },
  {
    id: 'a5',
    auditId: '9005',
    phase: 'FINISHED',
    eventCode: 'auth.change_password',
    operatorId: '100000000000000002',
    operatorName: 'user002',
    clientIp: '127.0.0.1',
    targetType: '',
    targetId: '0',
    targetName: '',
    result: 'SUCCESS',
    bizCode: 'OK',
    createTime: seedTime - 20 * 60_000,
  },
  {
    id: 'a10',
    auditId: '9004',
    phase: 'STARTED',
    eventCode: 'auth.change_password',
    operatorId: '100000000000000002',
    operatorName: 'user002',
    clientIp: '127.0.0.1',
    targetType: '',
    targetId: '0',
    targetName: '',
    result: 'PENDING',
    bizCode: '',
    createTime: seedTime - 21 * 60_000 - 1000,
  },
  {
    id: 'a4',
    auditId: '9004',
    phase: 'FINISHED',
    eventCode: 'auth.change_password',
    operatorId: '100000000000000002',
    operatorName: 'user002',
    clientIp: '127.0.0.1',
    targetType: '',
    targetId: '0',
    targetName: '',
    result: 'FAILURE',
    bizCode: 'ADMIN_OLD_PASSWORD_MISMATCH',
    createTime: seedTime - 21 * 60_000,
  },
  {
    id: 'a9',
    auditId: '9003',
    phase: 'STARTED',
    eventCode: 'auth.login',
    operatorId: '0',
    operatorName: 'user002',
    clientIp: '127.0.0.1',
    targetType: '',
    targetId: '0',
    targetName: '',
    result: 'PENDING',
    bizCode: '',
    createTime: seedTime - 22 * 60_000 - 1000,
  },
  {
    id: 'a3',
    auditId: '9003',
    phase: 'FINISHED',
    eventCode: 'auth.login',
    operatorId: '100000000000000002',
    operatorName: 'user002',
    clientIp: '127.0.0.1',
    targetType: '',
    targetId: '0',
    targetName: '',
    result: 'SUCCESS',
    bizCode: 'OK',
    createTime: seedTime - 22 * 60_000,
  },
  {
    id: 'a8',
    auditId: '9002',
    phase: 'STARTED',
    eventCode: 'auth.login',
    operatorId: '0',
    operatorName: 'ghost',
    clientIp: '10.0.0.8',
    targetType: '',
    targetId: '0',
    targetName: '',
    result: 'PENDING',
    bizCode: '',
    createTime: seedTime - 30 * 60_000 - 1000,
  },
  {
    id: 'a2',
    auditId: '9002',
    phase: 'FINISHED',
    eventCode: 'auth.login',
    operatorId: '0',
    operatorName: 'ghost',
    clientIp: '10.0.0.8',
    targetType: '',
    targetId: '0',
    targetName: '',
    result: 'FAILURE',
    bizCode: 'ADMIN_INVALID_CREDENTIAL',
    createTime: seedTime - 30 * 60_000,
  },
  {
    id: 'a7',
    auditId: '9001',
    phase: 'STARTED',
    eventCode: 'auth.login',
    operatorId: '0',
    operatorName: 'admin',
    clientIp: '127.0.0.1',
    targetType: '',
    targetId: '0',
    targetName: '',
    result: 'PENDING',
    bizCode: '',
    createTime: seedTime - 60 * 60_000 - 1000,
  },
  {
    id: 'a1',
    auditId: '9001',
    phase: 'FINISHED',
    eventCode: 'auth.login',
    operatorId: '100000000000000001',
    operatorName: 'admin',
    clientIp: '127.0.0.1',
    targetType: '',
    targetId: '0',
    targetName: '',
    result: 'SUCCESS',
    bizCode: 'OK',
    createTime: seedTime - 60 * 60_000,
  },
]

const httpRecordSeeds = [
  { method: 'GET', path: '/api/system/user', statusCode: 200, bizCode: 'OK' },
  { method: 'GET', path: '/api/auth/profile', statusCode: 200, bizCode: 'OK' },
  {
    method: 'POST',
    path: '/api/system/user/create',
    statusCode: 200,
    bizCode: 'ADMIN_USERNAME_EXISTS',
  },
  { method: 'POST', path: '/api/system/role/update', statusCode: 200, bizCode: 'OK' },
  { method: 'POST', path: '/api/system/user/delete', statusCode: 200, bizCode: 'OK' },
  { method: 'GET', path: '/api/system/permission', statusCode: 404, bizCode: 'NOT_FOUND' },
  { method: 'GET', path: '/api/system/http-record', statusCode: 200, bizCode: 'OK' },
  { method: 'POST', path: '/api/auth/login', statusCode: 200, bizCode: 'OK' },
  {
    method: 'GET',
    path: '/api/system/http-record/detail',
    statusCode: 500,
    bizCode: 'INTERNAL_ERROR',
  },
  { method: 'GET', path: '/api/v1/health', statusCode: 200, bizCode: '' },
]

export const httpRecords: HttpRecordDetail[] = httpRecordSeeds.map((seed, index) => {
  const requestAt = seedTime - index * 60_000
  const id = String(100000000000010000n + BigInt(index + 1))
  return {
    id,
    serviceType: 'yomi-admin-backend',
    serviceVersion: 'v0.1.0',
    traceParent: `00-4bf92f3577b34da6a3ce929d0e0e4736-${String(index + 1).padStart(16, '0')}-01`,
    requestAt,
    durationMs: 8 + index * 3,
    method: seed.method,
    path: seed.path,
    route: seed.path,
    query: seed.method === 'GET' ? 'page=1&pageSize=10' : '',
    clientIp: '127.0.0.1',
    userAgent: 'Mozilla/5.0 (mock)',
    requestHeaders: JSON.stringify({ Authorization: '***', 'Content-Type': 'application/json' }),
    requestBody:
      seed.method === 'GET' ? '' : JSON.stringify({ username: 'admin', password: '***' }, null, 2),
    requestBodyTruncated: false,
    userId: index === 7 ? '0' : '100000000000000001',
    clientType: 'admin',
    statusCode: seed.statusCode,
    responseBody:
      seed.statusCode === 200
        ? JSON.stringify({ code: seed.bizCode, msg: 'success', data: {} }, null, 2)
        : '',
    responseBodyTruncated: false,
    bizCode: seed.bizCode,
    bizMsg: seed.statusCode === 200 ? 'success' : 'mock error',
    createTime: requestAt,
  }
})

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
