import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Layers, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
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
  deleteRole,
  getRolePage,
  refreshRbacCache,
  setRoleStatus,
} from '@/features/system-role/api'
import { RoleFormDialog } from '@/features/system-role/RoleFormDialog'
import { RoleGroupDrawer } from '@/features/system-role/RoleGroupDrawer'
import { usePermissions } from '@/hooks/usePermissions'
import { useListParams } from '@/hooks/useListParams'
import { formatDateTime } from '@/lib/datetime'
import { toast } from '@/lib/toast'
import type { RoleItem, Status } from '@/api/types'

type RoleListParams = {
  page: number
  pageSize: number
  keyword: string
  status: Status | ''
}

const DEFAULT_PARAMS: RoleListParams = {
  page: 1,
  pageSize: 10,
  keyword: '',
  status: '',
}

interface FilterValues {
  keyword: string
  status: Status | ''
}

export function SystemRolePage() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const { can } = usePermissions()
  const [params, updateParams] = useListParams<RoleListParams>(DEFAULT_PARAMS)
  const [filters, setFilters] = useState<FilterValues>({
    keyword: params.keyword,
    status: params.status,
  })
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<RoleItem | null>(null)
  const [groupOpen, setGroupOpen] = useState(false)
  const [groupTarget, setGroupTarget] = useState<RoleItem | null>(null)
  const [refreshing, setRefreshing] = useState(false)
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
    queryKey: ['roles', params],
    queryFn: () => getRolePage(params),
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

  async function handleRefreshCache() {
    const confirmed = await confirm({
      title: t('system.role.cacheRefresh.title'),
      message: t('system.role.cacheRefresh.message'),
      confirmText: t('system.role.cacheRefresh.confirm'),
    })
    if (!confirmed) return
    setRefreshing(true)
    try {
      await refreshRbacCache()
      toast.success(t('system.role.cacheRefresh.success'))
    } catch {
      // 失败提示由请求层处理
    } finally {
      setRefreshing(false)
    }
  }

  async function handleStatusChange(row: RoleItem, next: Status) {
    const disabling = next === 'DISABLED'
    const confirmed = await confirm({
      title: t(
        disabling
          ? 'system.role.statusConfirm.disableTitle'
          : 'system.role.statusConfirm.enableTitle',
      ),
      message: t(
        disabling
          ? 'system.role.statusConfirm.disableMessage'
          : 'system.role.statusConfirm.enableMessage',
        { name: row.name },
      ),
    })
    if (!confirmed) return
    setPendingStatusId(row.id)
    try {
      await setRoleStatus(row.id, next)
      toast.success(t('system.role.statusUpdated'))
      await queryClient.invalidateQueries({ queryKey: ['roles'] })
      await queryClient.invalidateQueries({ queryKey: ['role-assignment'] })
    } catch {
      // 失败提示由请求层处理
    } finally {
      setPendingStatusId(null)
    }
  }

  async function handleDelete(row: RoleItem) {
    const confirmed = await confirm({
      title: t('system.role.deleteConfirm.title'),
      message: t('system.role.deleteConfirm.message', { name: row.name }),
      confirmText: t('system.role.deleteConfirm.confirm'),
      tone: 'danger',
    })
    if (!confirmed) return
    setDeletingId(row.id)
    try {
      await deleteRole(row.id)
      toast.success(t('system.role.deleteSuccess'))
      if (items.length === 1 && params.page > 1) {
        updateParams({ page: params.page - 1 })
      }
      await queryClient.invalidateQueries({ queryKey: ['roles'] })
    } catch {
      // 失败提示由请求层处理
    } finally {
      setDeletingId(null)
    }
  }

  const statusOptions: SelectOption[] = [
    { value: '', label: t('system.role.allStatus') },
    { value: 'ENABLED', label: t('common.status.enabled') },
    { value: 'DISABLED', label: t('common.status.disabled') },
  ]

  const columns: ColumnDef<RoleItem>[] = [
    {
      id: 'name',
      header: t('system.role.columns.name'),
      meta: { minWidth: 160 },
      cell: ({ row }) => (
        <span className="font-medium text-fg" title={row.original.name}>
          {row.original.name}
        </span>
      ),
    },
    {
      id: 'code',
      header: t('system.role.columns.code'),
      meta: { minWidth: 150, cellClassName: 'font-mono text-xs text-fg-muted' },
      cell: ({ row }) => (
        <span className="block max-w-40 truncate" title={row.original.code}>
          {row.original.code}
        </span>
      ),
    },
    {
      id: 'builtin',
      header: t('common.field.builtin'),
      meta: { width: 90, align: 'center', cellClassName: 'text-xs text-fg-muted' },
      cell: ({ row }) => (row.original.builtin ? t('common.yes') : t('common.no')),
    },
    {
      id: 'status',
      header: t('common.field.status'),
      meta: { width: 90, align: 'center' },
      cell: ({ row }) => {
        const role = row.original
        if (!can('system:role:status')) {
          return (
            <StatusDot tone={role.status === 'ENABLED' ? 'success' : 'neutral'}>
              {t(role.status === 'ENABLED' ? 'common.status.enabled' : 'common.status.disabled')}
            </StatusDot>
          )
        }
        return (
          <Switch
            checked={role.status === 'ENABLED'}
            disabled={role.builtin}
            pending={pendingStatusId === role.id}
            aria-label={t('common.field.status')}
            onCheckedChange={(checked) =>
              void handleStatusChange(role, checked ? 'ENABLED' : 'DISABLED')
            }
          />
        )
      },
    },
    {
      id: 'remark',
      header: t('common.field.remark'),
      meta: { minWidth: 160 },
      cell: ({ row }) => (
        <span className="block max-w-56 truncate text-fg-muted" title={row.original.remark}>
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
              label: t('system.role.actions.edit'),
              icon: <Pencil className="size-4" aria-hidden="true" />,
              permission: 'system:role:update',
              disabled: deletingId === row.original.id,
              onClick: () => {
                setEditing(row.original)
                setFormOpen(true)
              },
            },
            {
              key: 'assign-groups',
              label: t('system.role.actions.assignGroups'),
              icon: <Layers className="size-4" aria-hidden="true" />,
              permission: 'system:role:bind-group',
              hidden: row.original.builtin,
              disabled: deletingId === row.original.id,
              onClick: () => {
                setGroupTarget(row.original)
                setGroupOpen(true)
              },
            },
            {
              key: 'delete',
              label: t('system.role.actions.delete'),
              icon: <Trash2 className="size-4" aria-hidden="true" />,
              permission: 'system:role:delete',
              destructive: true,
              hidden: row.original.builtin,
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
            <Can permission="system:rbac_cache:refresh">
              <Button
                variant="secondary"
                loading={refreshing}
                onClick={() => void handleRefreshCache()}
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                {t('system.role.refreshCache')}
              </Button>
            </Can>
            <Can permission="system:role:create">
              <Button
                variant="primary"
                onClick={() => {
                  setEditing(null)
                  setFormOpen(true)
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                {t('system.role.add')}
              </Button>
            </Can>
          </>
        }
      >
        <Input
          className="w-72"
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.role.searchPlaceholder')}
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

      <RoleFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onSaved={() => void queryClient.invalidateQueries({ queryKey: ['roles'] })}
      />

      <RoleGroupDrawer
        open={groupOpen}
        onOpenChange={setGroupOpen}
        role={groupTarget}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ['role-assignment'] })
          void queryClient.invalidateQueries({ queryKey: ['roles'] })
        }}
      />
    </div>
  )
}
