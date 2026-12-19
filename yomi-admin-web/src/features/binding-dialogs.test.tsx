import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PermissionDialog } from '@/features/system-permission-group/PermissionDialog'
import { RoleGroupDialog } from '@/features/system-role/RoleGroupDialog'
import { UserRoleDialog } from '@/features/system-user/UserRoleDialog'
import type { PermissionGroupItem, RoleDetail, RoleItem, UserItem } from '@/api/types'

vi.mock('@/features/system-role/api', () => ({
  bindRoleGroups: vi.fn(),
  getRoleDetail: vi.fn(),
}))
vi.mock('@/features/system-permission-group', () => ({
  listAllPermissionGroups: vi.fn(),
}))
vi.mock('@/features/system-permission', () => ({
  listAllPermissions: vi.fn(),
}))
vi.mock('@/features/system-permission-group/api', () => ({
  bindGroupPermissions: vi.fn(),
  getPermissionGroupDetail: vi.fn(),
}))
vi.mock('@/features/system-user/api', () => ({
  bindUserRoles: vi.fn(),
  getUserRoles: vi.fn(),
}))

import { getPermissionGroupDetail } from '@/features/system-permission-group/api'
import { listAllPermissions } from '@/features/system-permission'
import { listAllPermissionGroups } from '@/features/system-permission-group'
import { getRoleDetail } from '@/features/system-role/api'
import { getUserRoles } from '@/features/system-user/api'

const role: RoleItem = {
  id: 'r1',
  code: 'ops',
  name: 'Ops',
  builtin: false,
  status: 'ENABLED',
  remark: '',
  createTime: 0,
  updateTime: 0,
}

const group: PermissionGroupItem = {
  id: 'g1',
  code: 'ops_group',
  name: 'Ops Group',
  status: 'ENABLED',
  remark: '',
  createTime: 0,
  updateTime: 0,
}

const user: UserItem = {
  id: 'u1',
  username: 'alice',
  nickname: 'Alice',
  email: '',
  phone: '',
  status: 'ENABLED',
  roles: [],
  createdAt: 0,
}

function renderWithClient(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(listAllPermissionGroups).mockResolvedValue([])
  vi.mocked(listAllPermissions).mockResolvedValue([])
})

describe('binding dialogs save safety', () => {
  it('disables role-group save while detail is pending', () => {
    vi.mocked(getRoleDetail).mockReturnValue(new Promise<RoleDetail>(() => undefined))
    renderWithClient(<RoleGroupDialog role={role} onClose={vi.fn()} />)

    expect(screen.getByRole('button', { name: '保存' })).toBeDisabled()
  })

  it('shows retry state and keeps role-group save disabled on query error', async () => {
    vi.mocked(getRoleDetail).mockRejectedValue(new Error('network'))

    renderWithClient(<RoleGroupDialog role={role} onClose={vi.fn()} />)

    expect(await screen.findByText('加载失败')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '保存' })).toBeDisabled()
  })

  it('disables permission save while detail is pending or failed', async () => {
    vi.mocked(getPermissionGroupDetail).mockReturnValue(new Promise(() => undefined))
    const { unmount } = renderWithClient(<PermissionDialog group={group} onClose={vi.fn()} />)
    expect(screen.getByRole('button', { name: '保存' })).toBeDisabled()
    unmount()

    vi.mocked(getPermissionGroupDetail).mockRejectedValue(new Error('network'))
    renderWithClient(<PermissionDialog group={group} onClose={vi.fn()} />)
    expect((await screen.findAllByText('加载失败')).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: '保存' })).toBeDisabled()
  })

  it('disables user-role save while bindings are pending or failed', async () => {
    vi.mocked(getUserRoles).mockReturnValue(new Promise(() => undefined))
    const { unmount } = renderWithClient(<UserRoleDialog user={user} onClose={vi.fn()} />)
    expect(screen.getByRole('button', { name: '保存' })).toBeDisabled()
    unmount()

    vi.mocked(getUserRoles).mockRejectedValue(new Error('network'))
    renderWithClient(<UserRoleDialog user={user} onClose={vi.fn()} />)
    expect(await screen.findByText('加载失败')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '保存' })).toBeDisabled()
  })
})
