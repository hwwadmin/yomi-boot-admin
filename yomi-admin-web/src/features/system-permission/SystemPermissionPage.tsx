import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { AppWindow, Braces, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useConfirm } from '@/components/admin/confirm-provider'
import { DataTable } from '@/components/admin/data-table'
import { ListToolbar } from '@/components/admin/list-toolbar'
import { Can } from '@/components/admin/can'
import { RowActions } from '@/components/admin/row-actions'
import { Badge, StatusDot } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  deletePermission,
  getPermissionPage,
  setPermissionStatus,
} from '@/features/system-permission/api'
import { PermissionFormDialog } from '@/features/system-permission/PermissionFormDialog'
import { usePermissions } from '@/hooks/usePermissions'
import { useListParams } from '@/hooks/useListParams'
import { formatDateTime } from '@/lib/datetime'
import { toast } from '@/lib/toast'
import type { PermissionItem, PermissionType, Status } from '@/api/types'

type PermissionListParams = {
  page: number
  pageSize: number
  keyword: string
  type: PermissionType | ''
  status: Status | ''
}

const DEFAULT_PARAMS: PermissionListParams = {
  page: 1,
  pageSize: 10,
  keyword: '',
  type: '',
  status: '',
}

interface FilterValues {
  keyword: string
  type: PermissionType | ''
  status: Status | ''
}

export function SystemPermissionPage() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const { can } = usePermissions()
  const [params, updateParams] = useListParams<PermissionListParams>(DEFAULT_PARAMS)
  const [filters, setFilters] = useState<FilterValues>({
    keyword: params.keyword,
    type: params.type,
    status: params.status,
  })
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<PermissionItem | null>(null)
  const [pendingStatusId, setPendingStatusId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    setFilters({ keyword: params.keyword, type: params.type, status: params.status })
  }, [params.keyword, params.type, params.status])

  useEffect(() => {
    const trimmed = filters.keyword.trim()
    if (trimmed === params.keyword) return
    const timer = window.setTimeout(() => {
      updateParams({ keyword: trimmed }, { resetPage: true })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [filters.keyword, params.keyword, updateParams])

  const query = useQuery({
    queryKey: ['permissions', params],
    queryFn: () => getPermissionPage(params),
    placeholderData: keepPreviousData,
  })
  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0

  function applyFilters(next: FilterValues) {
    const unchanged =
      next.keyword === params.keyword && next.type === params.type && next.status === params.status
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
    const empty: FilterValues = { keyword: '', type: '', status: '' }
    setFilters(empty)
    applyFilters(empty)
  }

  async function handleStatusChange(row: PermissionItem, next: Status) {
    const disabling = next === 'DISABLED'
    const confirmed = await confirm({
      title: t(
        disabling
          ? 'system.permission.statusConfirm.disableTitle'
          : 'system.permission.statusConfirm.enableTitle',
      ),
      message: t(
        disabling
          ? 'system.permission.statusConfirm.disableMessage'
          : 'system.permission.statusConfirm.enableMessage',
        { name: row.name },
      ),
    })
    if (!confirmed) return
    setPendingStatusId(row.id)
    try {
      await setPermissionStatus(row.id, next)
      toast.success(t('system.permission.statusUpdated'))
      await queryClient.invalidateQueries({ queryKey: ['permissions'] })
      await queryClient.invalidateQueries({ queryKey: ['permissions-all'] })
    } catch {
      // 失败提示由请求层处理
    } finally {
      setPendingStatusId(null)
    }
  }

  async function handleDelete(row: PermissionItem) {
    const confirmed = await confirm({
      title: t('system.permission.deleteConfirm.title'),
      message: t('system.permission.deleteConfirm.message', { name: row.name }),
      confirmText: t('system.permission.deleteConfirm.confirm'),
      tone: 'danger',
    })
    if (!confirmed) return
    setDeletingId(row.id)
    try {
      await deletePermission(row.id)
      toast.success(t('system.permission.deleteSuccess'))
      if (items.length === 1 && params.page > 1) {
        updateParams({ page: params.page - 1 })
      }
      await queryClient.invalidateQueries({ queryKey: ['permissions'] })
      await queryClient.invalidateQueries({ queryKey: ['permissions-all'] })
    } catch {
      // 失败提示由请求层处理
    } finally {
      setDeletingId(null)
    }
  }

  const typeOptions: SelectOption[] = [
    { value: '', label: t('system.permission.allTypes') },
    { value: 'MENU', label: t('system.permission.type.menu') },
    { value: 'API', label: t('system.permission.type.api') },
  ]
  const statusOptions: SelectOption[] = [
    { value: '', label: t('system.permission.allStatus') },
    { value: 'ENABLED', label: t('common.status.enabled') },
    { value: 'DISABLED', label: t('common.status.disabled') },
  ]

  const columns: ColumnDef<PermissionItem>[] = [
    {
      id: 'name',
      header: t('system.permission.columns.name'),
      meta: { minWidth: 170 },
      cell: ({ row }) => {
        const Icon = row.original.type === 'MENU' ? AppWindow : Braces
        return (
          <span className="inline-flex items-center gap-2">
            <Icon className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
            <span className="font-medium text-fg">{row.original.name}</span>
          </span>
        )
      },
    },
    {
      id: 'code',
      header: t('system.permission.columns.code'),
      meta: { minWidth: 180, cellClassName: 'font-mono text-xs text-fg-muted' },
      cell: ({ row }) => (
        <span className="block max-w-56 truncate" title={row.original.code}>
          {row.original.code}
        </span>
      ),
    },
    {
      id: 'type',
      header: t('system.permission.columns.type'),
      meta: { width: 100, align: 'center' },
      cell: ({ row }) => (
        <Badge tone={row.original.type === 'MENU' ? 'primary' : 'info'}>
          {t(
            row.original.type === 'MENU'
              ? 'system.permission.type.menu'
              : 'system.permission.type.api',
          )}
        </Badge>
      ),
    },
    {
      id: 'resource',
      header: t('system.permission.columns.resource'),
      meta: { minWidth: 220 },
      cell: ({ row }) => {
        const permission = row.original
        if (permission.type === 'MENU') {
          return (
            <span
              className="block max-w-56 truncate font-mono text-xs text-fg-muted"
              title={permission.uiPath}
            >
              {permission.uiPath}
            </span>
          )
        }
        return (
          <span className="inline-flex max-w-full items-center gap-1.5">
            <Badge tone="neutral" className="font-mono">
              {permission.httpMethod}
            </Badge>
            <span
              className="block max-w-48 truncate font-mono text-xs text-fg-muted"
              title={permission.httpPath}
            >
              {permission.httpPath}
            </span>
          </span>
        )
      },
    },
    {
      id: 'status',
      header: t('common.field.status'),
      meta: { width: 90, align: 'center' },
      cell: ({ row }) => {
        const status = row.original.status
        if (!can('system:permission:status')) {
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
      meta: { minWidth: 140 },
      cell: ({ row }) => (
        <span className="block max-w-48 truncate text-fg-muted" title={row.original.remark}>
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
      meta: { width: 108, cellClassName: 'whitespace-nowrap' },
      cell: ({ row }) => (
        <RowActions
          actions={[
            {
              key: 'edit',
              label: t('system.permission.actions.edit'),
              icon: <Pencil className="size-4" aria-hidden="true" />,
              permission: 'system:permission:update',
              disabled: deletingId === row.original.id,
              onClick: () => {
                setEditing(row.original)
                setFormOpen(true)
              },
            },
            {
              key: 'delete',
              label: t('system.permission.actions.delete'),
              icon: <Trash2 className="size-4" aria-hidden="true" />,
              permission: 'system:permission:delete',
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
            <Can permission="system:permission:create">
              <Button
                variant="primary"
                onClick={() => {
                  setEditing(null)
                  setFormOpen(true)
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                {t('system.permission.add')}
              </Button>
            </Can>
          </>
        }
      >
        <Input
          className="w-72"
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.permission.searchPlaceholder')}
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
          aria-label={t('common.field.type')}
          className="w-40"
          value={filters.type}
          onValueChange={(value) => {
            const next = {
              ...filters,
              keyword: filters.keyword.trim(),
              type: value as PermissionType | '',
            }
            setFilters(next)
            applyFilters(next)
          }}
          options={typeOptions}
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

      <PermissionFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ['permissions'] })
          void queryClient.invalidateQueries({ queryKey: ['permissions-all'] })
        }}
      />
    </div>
  )
}
