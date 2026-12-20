import { seedTime } from './constants'
import type { MockRole } from './types'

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
    groupIds: ['g2'],
    createTime: seedTime,
    updateTime: seedTime,
  },
]
