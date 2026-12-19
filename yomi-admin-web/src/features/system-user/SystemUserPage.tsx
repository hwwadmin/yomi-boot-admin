import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import {
  KeyRound,
  MonitorSmartphone,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Can } from '@/components/admin/can'
import { useConfirm } from '@/components/admin/confirm-provider'
import { DataTable } from '@/components/admin/data-table'
import { ListToolbar } from '@/components/admin/list-toolbar'
import { RowActions } from '@/components/admin/row-actions'
import { Avatar } from '@/components/ui/avatar'
import { Badge, StatusDot, type Tone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { getRolePage } from '@/features/system-role/api'
import { deleteUser, getAllUsers, updateUser } from '@/features/system-user/api'
import { UserFormDialog } from '@/features/system-user/UserFormDialog'
import { UserResetPasswordDialog } from '@/features/system-user/UserResetPasswordDialog'
import { UserRoleDialog } from '@/features/system-user/UserRoleDialog'
import { UserSessionDrawer } from '@/features/system-user/UserSessionDrawer'
import { useListParams } from '@/hooks/useListParams'
import { usePermissions } from '@/hooks/usePermissions'
import { formatDateTime } from '@/lib/datetime'
import { toast } from '@/lib/toast'
import type { Status, UserItem } from '@/api/types'

type UserListParams = {
  page: number
  pageSize: number
  keyword: string
  roleId: string
  status: Status | ''
}

const DEFAULT_PARAMS: UserListParams = {
  page: 1,
  pageSize: 10,
  keyword: '',
  roleId: '',
  status: '',
}

const ROLE_TONES: readonly Tone[] = ['primary', 'success', 'info', 'warning', 'accent']

function roleTone(code: string, id: string): Tone {
  const digits = id.replace(/\D/g, '')
  if (digits) {
    let value = 0
    for (const char of digits) value = (value * 10 + Number(char)) % ROLE_TONES.length
    return ROLE_TONES[value] ?? 'primary'
  }
  let hash = 0
  for (const char of code) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return ROLE_TONES[hash % ROLE_TONES.length] ?? 'primary'
}

export function SystemUserPage() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const { can } = usePermissions()
  const [params, updateParams] = useListParams<UserListParams>(DEFAULT_PARAMS)
  const [keywordInput, setKeywordInput] = useState(params.keyword)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<UserItem | null>(null)
  const [roleOpen, setRoleOpen] = useState(false)
  const [roleTarget, setRoleTarget] = useState<UserItem | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetTarget, setResetTarget] = useState<UserItem | null>(null)
  const [sessionOpen, setSessionOpen] = useState(false)
  const [sessionTarget, setSessionTarget] = useState<UserItem | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [statusPendingId, setStatusPendingId] = useState<string | null>(null)
  const canListRoles = can('system:role:list')
  const canToggleStatus = can('system:user:update')

  useEffect(() => {
    setKeywordInput(params.keyword)
  }, [params.keyword])

  useEffect(() => {
    const trimmed = keywordInput.trim()
    if (trimmed === params.keyword) return
    const timer = window.setTimeout(() => {
      updateParams({ keyword: trimmed }, { resetPage: true })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [keywordInput, params.keyword, updateParams])

  const usersQuery = useQuery({
    queryKey: ['users', 'all'],
    queryFn: getAllUsers,
  })
  const rolesQuery = useQuery({
    queryKey: ['roles', 'user-filter'],
    queryFn: () => getRolePage({ page: 1, pageSize: 100, keyword: '' }),
    enabled: canListRoles,
  })

  const allUsers = usersQuery.data ?? []
  const keywordFilter = params.keyword.trim().toLowerCase()
  const filteredUsers = allUsers.filter((user) => {
    if (
      keywordFilter &&
      !user.username.toLowerCase().includes(keywordFilter) &&
      !(user.nickname ?? '').toLowerCase().includes(keywordFilter)
    ) {
      return false
    }
    if (params.roleId && !(user.roles ?? []).some((role) => role.id === params.roleId)) {
      return false
    }
    if (params.status && user.status !== params.status) return false
    return true
  })
  const total = filteredUsers.length
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize))
  const currentPage = Math.min(params.page, totalPages)
  const items = filteredUsers.slice(
    (currentPage - 1) * params.pageSize,
    currentPage * params.pageSize,
  )

  const roleOptions = [
    { value: '', label: t('system.user.filters.allRoles') },
    ...(rolesQuery.data?.items ?? []).map((role) => ({ value: role.id, label: role.name })),
  ]
  const statusOptions = [
    { value: '', label: t('system.user.filters.allStatus') },
    { value: 'ENABLED', label: t('system.user.status.normal') },
    { value: 'DISABLED', label: t('system.user.status.disabled') },
  ]

  function submitKeyword() {
    const trimmed = keywordInput.trim()
    if (trimmed !== params.keyword) {
      updateParams({ keyword: trimmed }, { resetPage: true })
    }
  }

  function clearKeyword() {
    setKeywordInput('')
    if (params.keyword !== '') updateParams({ keyword: '' }, { resetPage: true })
  }

  function resetFilters() {
    setKeywordInput('')
    updateParams({ keyword: '', roleId: '', status: '' }, { resetPage: true })
  }

  function handleRoleChange(value: string) {
    updateParams({ roleId: value }, { resetPage: true })
  }

  function handleStatusFilterChange(value: string) {
    updateParams(
      { status: value === 'ENABLED' || value === 'DISABLED' ? value : '' },
      { resetPage: true },
    )
  }

  async function handleToggleStatus(row: UserItem, checked: boolean) {
    const nextStatus: Status = checked ? 'ENABLED' : 'DISABLED'
    const confirmed = await confirm({
      title: t(
        checked
          ? 'system.user.statusConfirm.enableTitle'
          : 'system.user.statusConfirm.disableTitle',
      ),
      message: t(
        checked
          ? 'system.user.statusConfirm.enableMessage'
          : 'system.user.statusConfirm.disableMessage',
        { name: row.nickname || row.username },
      ),
      confirmText: t('common.action.confirm'),
    })
    if (!confirmed) return
    setStatusPendingId(row.id)
    try {
      await updateUser({
        id: row.id,
        nickname: row.nickname,
        email: row.email,
        phone: row.phone,
        status: nextStatus,
      })
      toast.success(t('system.user.saveSuccess'))
      await queryClient.invalidateQueries({ queryKey: ['users'] })
    } catch {
      // 失败提示由请求层处理
    } finally {
      setStatusPendingId(null)
    }
  }

  async function handleDelete(row: UserItem) {
    const confirmed = await confirm({
      title: t('system.user.deleteConfirm.title'),
      message: t('system.user.deleteConfirm.message', { name: row.nickname }),
      confirmText: t('system.user.deleteConfirm.confirm'),
      tone: 'danger',
    })
    if (!confirmed) return
    setDeletingId(row.id)
    try {
      await deleteUser(row.id)
      toast.success(t('system.user.deleteSuccess'))
      if (items.length === 1 && currentPage > 1) {
        updateParams({ page: currentPage - 1 })
      }
      await queryClient.invalidateQueries({ queryKey: ['users'] })
    } catch {
      // 失败提示由请求层处理
    } finally {
      setDeletingId(null)
    }
  }

  const columns: ColumnDef<UserItem>[] = [
    {
      id: 'user',
      header: t('system.user.columns.userInfo'),
      meta: { minWidth: 170 },
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.original.username} size="md" className="size-9 text-sm" />
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-fg">{row.original.username}</div>
            <div className="truncate text-xs text-fg-muted">
              {row.original.nickname || t('common.none')}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'roles',
      header: t('system.user.columns.roles'),
      meta: { minWidth: 130 },
      cell: ({ row }) => {
        const roles = row.original.roles ?? []
        if (roles.length === 0) return <span className="text-fg-subtle">{t('common.none')}</span>
        return (
          <div className="flex flex-wrap gap-1.5">
            {roles.map((role) => (
              <Badge
                key={role.id}
                tone={role.status === 'ENABLED' ? roleTone(role.code, role.id) : 'neutral'}
                className="gap-1.5"
              >
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                {role.name}
              </Badge>
            ))}
          </div>
        )
      },
    },
    {
      id: 'email',
      header: t('system.user.columns.email'),
      meta: { minWidth: 150 },
      cell: ({ row }) => (
        <span className="block max-w-48 truncate text-fg" title={row.original.email}>
          {row.original.email || t('common.none')}
        </span>
      ),
    },
    {
      id: 'phone',
      header: t('system.user.columns.phone'),
      meta: { width: 120, cellClassName: 'whitespace-nowrap text-fg tabular-nums' },
      cell: ({ row }) => row.original.phone || t('common.none'),
    },
    {
      id: 'status',
      header: t('system.user.columns.status'),
      meta: { width: 130 },
      cell: ({ row }) => {
        const status = row.original.status
        const label = t(
          status === 'ENABLED' ? 'system.user.status.normal' : 'system.user.status.disabled',
        )
        if (!canToggleStatus) {
          return <StatusDot tone={status === 'ENABLED' ? 'success' : 'danger'}>{label}</StatusDot>
        }
        return (
          <div className="flex items-center gap-2.5">
            <Switch
              checked={status === 'ENABLED'}
              pending={statusPendingId === row.original.id}
              aria-label={t('system.user.columns.status')}
              onCheckedChange={(checked) => void handleToggleStatus(row.original, checked)}
            />
            <span className="text-sm text-fg">{label}</span>
          </div>
        )
      },
    },
    {
      id: 'createdAt',
      header: t('system.user.columns.createdAt'),
      meta: { width: 155, cellClassName: 'text-sm whitespace-nowrap text-fg tabular-nums' },
      cell: ({ row }) => formatDateTime(row.original.createdAt),
    },
    {
      id: 'actions',
      header: t('common.field.actions'),
      meta: { width: 220, cellClassName: 'whitespace-nowrap' },
      cell: ({ row }) => (
        <RowActions
          actions={[
            {
              key: 'edit',
              label: t('system.user.actions.edit'),
              icon: <Pencil className="size-4" aria-hidden="true" />,
              permission: 'system:user:update',
              disabled: deletingId === row.original.id,
              onClick: () => {
                setEditing(row.original)
                setFormOpen(true)
              },
            },
            {
              key: 'assign-roles',
              label: t('system.user.actions.assignRoles'),
              icon: <ShieldCheck className="size-4" aria-hidden="true" />,
              permission: 'system:user:role:bind',
              disabled: deletingId === row.original.id,
              onClick: () => {
                setRoleTarget(row.original)
                setRoleOpen(true)
              },
            },
            {
              key: 'reset-password',
              label: t('system.user.actions.resetPassword'),
              icon: <KeyRound className="size-4" aria-hidden="true" />,
              permission: 'system:user:reset-password',
              disabled: deletingId === row.original.id,
              onClick: () => {
                setResetTarget(row.original)
                setResetOpen(true)
              },
            },
            {
              key: 'sessions',
              label: t('system.user.actions.sessions'),
              icon: <MonitorSmartphone className="size-4" aria-hidden="true" />,
              permission: 'system:user:session:list',
              disabled: deletingId === row.original.id,
              onClick: () => {
                setSessionTarget(row.original)
                setSessionOpen(true)
              },
            },
            {
              key: 'delete',
              label: t('system.user.actions.delete'),
              icon: <Trash2 className="size-4" aria-hidden="true" />,
              permission: 'system:user:delete',
              destructive: true,
              disabled: deletingId === row.original.id,
              onClick: () => void handleDelete(row.original),
            },
          ]}
        />
      ),
    },
  ]

  return (
    <div>
      <ListToolbar
        actions={
          <>
            <Button variant="secondary" onClick={resetFilters}>
              {t('common.action.reset')}
            </Button>
            <Can permission="system:user:create">
              <Button
                variant="primary"
                onClick={() => {
                  setEditing(null)
                  setFormOpen(true)
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                {t('system.user.add')}
              </Button>
            </Can>
          </>
        }
      >
        <Input
          aria-label={t('system.user.filters.keyword')}
          className="w-72"
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.user.searchPlaceholder')}
          value={keywordInput}
          onChange={(event) => setKeywordInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') submitKeyword()
          }}
          onClear={clearKeyword}
        />
        <Select
          aria-label={t('system.user.filters.role')}
          value={params.roleId}
          onValueChange={handleRoleChange}
          options={roleOptions}
          className="w-48"
        />
        <Select
          aria-label={t('system.user.filters.status')}
          value={params.status}
          onValueChange={handleStatusFilterChange}
          options={statusOptions}
          className="w-40"
        />
      </ListToolbar>

      <DataTable
        columns={columns}
        data={items}
        loading={usersQuery.isFetching}
        getRowId={(row) => row.id}
        pagination={{
          total,
          page: currentPage,
          pageSize: params.pageSize,
          onPageChange: (page) => updateParams({ page }),
          onPageSizeChange: (pageSize) => updateParams({ pageSize, page: 1 }),
        }}
      />

      <UserFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onSaved={() => void queryClient.invalidateQueries({ queryKey: ['users'] })}
      />

      <UserRoleDialog
        open={roleOpen}
        onOpenChange={setRoleOpen}
        user={roleTarget}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ['users'] })
          void queryClient.invalidateQueries({ queryKey: ['user-roles'] })
        }}
      />

      <UserResetPasswordDialog open={resetOpen} onOpenChange={setResetOpen} target={resetTarget} />

      <UserSessionDrawer open={sessionOpen} onOpenChange={setSessionOpen} user={sessionTarget} />
    </div>
  )
}
