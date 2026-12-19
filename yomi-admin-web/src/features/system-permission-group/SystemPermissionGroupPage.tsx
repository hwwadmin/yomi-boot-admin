import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { KeyRound, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useConfirm } from '@/components/admin/confirm-provider'
import { DataTable } from '@/components/admin/data-table'
import { ListToolbar } from '@/components/admin/list-toolbar'
import { Can } from '@/components/admin/can'
import { RowActions } from '@/components/admin/row-actions'
import { StatusDot } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  deletePermissionGroup,
  getPermissionGroupPage,
  setPermissionGroupStatus,
} from '@/features/system-permission-group/api'
import { PermissionDrawer } from '@/features/system-permission-group/PermissionDrawer'
import { PermissionGroupFormDialog } from '@/features/system-permission-group/PermissionGroupFormDialog'
import { usePermissions } from '@/hooks/usePermissions'
import { useListParams } from '@/hooks/useListParams'
import { formatDateTime } from '@/lib/datetime'
import { toast } from '@/lib/toast'
import type { PermissionGroupItem, Status } from '@/api/types'

type GroupListParams = {
  page: number
  pageSize: number
  keyword: string
  status: Status | ''
}

const DEFAULT_PARAMS: GroupListParams = {
  page: 1,
  pageSize: 10,
  keyword: '',
  status: '',
}

interface FilterValues {
  keyword: string
  status: Status | ''
}

export function SystemPermissionGroupPage() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const { can } = usePermissions()
  const [params, updateParams] = useListParams<GroupListParams>(DEFAULT_PARAMS)
  const [filters, setFilters] = useState<FilterValues>({
    keyword: params.keyword,
    status: params.status,
  })
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<PermissionGroupItem | null>(null)
  const [permissionOpen, setPermissionOpen] = useState(false)
  const [permissionTarget, setPermissionTarget] = useState<PermissionGroupItem | null>(null)
  const [pendingStatusId, setPendingStatusId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    setFilters({ keyword: params.keyword, status: params.status })
  }, [params.keyword, params.status])

  useEffect(() => {
    const trimmed = filters.keyword.trim()
    if (trimmed === params.keyword) return
    const timer = window.setTimeout(() => {
      updateParams({ keyword: trimmed }, { resetPage: true })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [filters.keyword, params.keyword, updateParams])

  const query = useQuery({
    queryKey: ['permission-groups', params],
    queryFn: () => getPermissionGroupPage(params),
    placeholderData: keepPreviousData,
  })
  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0

  function applyFilters(next: FilterValues) {
    const unchanged = next.keyword === params.keyword && next.status === params.status
    if (unchanged && params.page === 1) {
      void query.refetch()
      return
    }
    updateParams(next, { resetPage: true })
  }

  function handleSearch() {
    applyFilters({ ...filters, keyword: filters.keyword.trim() })
  }

  function handleReset() {
    const empty: FilterValues = { keyword: '', status: '' }
    setFilters(empty)
    applyFilters(empty)
  }

  async function handleStatusChange(row: PermissionGroupItem, next: Status) {
    const disabling = next === 'DISABLED'
    const confirmed = await confirm({
      title: t(
        disabling
          ? 'system.permissionGroup.statusConfirm.disableTitle'
          : 'system.permissionGroup.statusConfirm.enableTitle',
      ),
      message: t(
        disabling
          ? 'system.permissionGroup.statusConfirm.disableMessage'
          : 'system.permissionGroup.statusConfirm.enableMessage',
        { name: row.name },
      ),
    })
    if (!confirmed) return
    setPendingStatusId(row.id)
    try {
      await setPermissionGroupStatus(row.id, next)
      toast.success(t('system.permissionGroup.statusUpdated'))
      await queryClient.invalidateQueries({ queryKey: ['permission-groups'] })
    } catch {
      // 失败提示由请求层处理
    } finally {
      setPendingStatusId(null)
    }
  }

  async function handleDelete(row: PermissionGroupItem) {
    const confirmed = await confirm({
      title: t('system.permissionGroup.deleteConfirm.title'),
      message: t('system.permissionGroup.deleteConfirm.message', { name: row.name }),
      confirmText: t('system.permissionGroup.deleteConfirm.confirm'),
      tone: 'danger',
    })
    if (!confirmed) return
    setDeletingId(row.id)
    try {
      await deletePermissionGroup(row.id)
      toast.success(t('system.permissionGroup.deleteSuccess'))
      if (items.length === 1 && params.page > 1) {
        updateParams({ page: params.page - 1 })
      }
      await queryClient.invalidateQueries({ queryKey: ['permission-groups'] })
    } catch {
      // 失败提示由请求层处理
    } finally {
      setDeletingId(null)
    }
  }

  const statusOptions: SelectOption[] = [
    { value: '', label: t('system.permissionGroup.allStatus') },
    { value: 'ENABLED', label: t('common.status.enabled') },
    { value: 'DISABLED', label: t('common.status.disabled') },
  ]

  const columns: ColumnDef<PermissionGroupItem>[] = [
    {
      id: 'name',
      header: t('system.permissionGroup.columns.name'),
      meta: { minWidth: 170 },
      cell: ({ row }) => (
        <span className="font-medium text-fg" title={row.original.name}>
          {row.original.name}
        </span>
      ),
    },
    {
      id: 'code',
      header: t('system.permissionGroup.columns.code'),
      meta: { minWidth: 160, cellClassName: 'font-mono text-xs text-fg-muted' },
      cell: ({ row }) => (
        <span className="block max-w-44 truncate" title={row.original.code}>
          {row.original.code}
        </span>
      ),
    },
    {
      id: 'status',
      header: t('common.field.status'),
      meta: { width: 90, align: 'center' },
      cell: ({ row }) => {
        const status = row.original.status
        if (!can('system:permission-group:status')) {
          return (
            <StatusDot tone={status === 'ENABLED' ? 'success' : 'neutral'}>
              {t(status === 'ENABLED' ? 'common.status.enabled' : 'common.status.disabled')}
            </StatusDot>
          )
        }
        return (
          <Switch
            checked={status === 'ENABLED'}
            pending={pendingStatusId === row.original.id}
            aria-label={t('common.field.status')}
            onCheckedChange={(checked) =>
              void handleStatusChange(row.original, checked ? 'ENABLED' : 'DISABLED')
            }
          />
        )
      },
    },
    {
      id: 'remark',
      header: t('common.field.remark'),
      meta: { minWidth: 180 },
      cell: ({ row }) => (
        <span className="block max-w-60 truncate text-fg-muted" title={row.original.remark}>
          {row.original.remark || t('common.none')}
        </span>
      ),
    },
    {
      id: 'createTime',
      header: t('common.field.createdAt'),
      meta: { width: 180, cellClassName: 'text-xs whitespace-nowrap text-fg-muted tabular-nums' },
      cell: ({ row }) => formatDateTime(row.original.createTime),
    },
    {
      id: 'actions',
      header: t('common.field.actions'),
      meta: { width: 140, cellClassName: 'whitespace-nowrap' },
      cell: ({ row }) => (
        <RowActions
          actions={[
            {
              key: 'edit',
              label: t('system.permissionGroup.actions.edit'),
              icon: <Pencil className="size-4" aria-hidden="true" />,
              permission: 'system:permission-group:update',
              disabled: deletingId === row.original.id,
              onClick: () => {
                setEditing(row.original)
                setFormOpen(true)
              },
            },
            {
              key: 'assign-permissions',
              label: t('system.permissionGroup.actions.assignPermissions'),
              icon: <KeyRound className="size-4" aria-hidden="true" />,
              permission: 'system:permission-group:bind-permission',
              disabled: deletingId === row.original.id,
              onClick: () => {
                setPermissionTarget(row.original)
                setPermissionOpen(true)
              },
            },
            {
              key: 'delete',
              label: t('system.permissionGroup.actions.delete'),
              icon: <Trash2 className="size-4" aria-hidden="true" />,
              permission: 'system:permission-group:delete',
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
            <Button variant="secondary" onClick={handleReset}>
              {t('common.action.reset')}
            </Button>
            <Can permission="system:permission-group:create">
              <Button
                variant="primary"
                onClick={() => {
                  setEditing(null)
                  setFormOpen(true)
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                {t('system.permissionGroup.add')}
              </Button>
            </Can>
          </>
        }
      >
        <Input
          className="w-72"
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.permissionGroup.searchPlaceholder')}
          value={filters.keyword}
          onChange={(event) =>
            setFilters((current) => ({ ...current, keyword: event.target.value }))
          }
          onKeyDown={(event) => {
            if (event.key === 'Enter') handleSearch()
          }}
          onClear={() => {
            const next = { ...filters, keyword: '' }
            setFilters(next)
            applyFilters(next)
          }}
        />
        <Select
          aria-label={t('common.field.status')}
          className="w-40"
          value={filters.status}
          onValueChange={(value) => {
            const next = {
              ...filters,
              keyword: filters.keyword.trim(),
              status: value as Status | '',
            }
            setFilters(next)
            applyFilters(next)
          }}
          options={statusOptions}
        />
      </ListToolbar>

      <DataTable
        columns={columns}
        data={items}
        loading={query.isFetching}
        getRowId={(row) => row.id}
        pagination={{
          total,
          page: params.page,
          pageSize: params.pageSize,
          onPageChange: (page) => updateParams({ page }),
          onPageSizeChange: (pageSize) => updateParams({ pageSize, page: 1 }),
        }}
      />

      <PermissionGroupFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onSaved={() => void queryClient.invalidateQueries({ queryKey: ['permission-groups'] })}
      />

      <PermissionDrawer
        open={permissionOpen}
        onOpenChange={setPermissionOpen}
        group={permissionTarget}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ['permission-group-detail'] })
          void queryClient.invalidateQueries({ queryKey: ['role-assignment'] })
        }}
      />
    </div>
  )
}
