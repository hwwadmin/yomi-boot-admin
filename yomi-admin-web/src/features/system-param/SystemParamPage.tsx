import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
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
import { deleteParam, getParamPage, setParamStatus } from '@/features/system-param/api'
import { PARAM_VALUE_TYPES, PARAM_VALUE_TYPE_KEYS } from '@/features/system-param/constants'
import { ParamFormDialog } from '@/features/system-param/ParamFormDialog'
import { usePermissions } from '@/hooks/usePermissions'
import { useListParams } from '@/hooks/useListParams'
import { formatDateTime } from '@/lib/datetime'
import { toast } from '@/lib/toast'
import type { ParamItem, ParamValueType, Status } from '@/api/types'

type ParamListParams = {
  page: number
  pageSize: number
  keyword: string
  valueType: ParamValueType | ''
  status: Status | ''
}

const DEFAULT_PARAMS: ParamListParams = {
  page: 1,
  pageSize: 10,
  keyword: '',
  valueType: '',
  status: '',
}

interface FilterValues {
  keyword: string
  valueType: ParamValueType | ''
  status: Status | ''
}

export function SystemParamPage() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const { can } = usePermissions()
  const [params, updateParams] = useListParams<ParamListParams>(DEFAULT_PARAMS)
  const [filters, setFilters] = useState<FilterValues>({
    keyword: params.keyword,
    valueType: params.valueType,
    status: params.status,
  })
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ParamItem | null>(null)
  const [pendingStatusId, setPendingStatusId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    setFilters({
      keyword: params.keyword,
      valueType: params.valueType,
      status: params.status,
    })
  }, [params.keyword, params.valueType, params.status])

  useEffect(() => {
    const trimmed = filters.keyword.trim()
    if (trimmed === params.keyword) return
    const timer = window.setTimeout(() => {
      updateParams({ keyword: trimmed }, { resetPage: true })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [filters.keyword, params.keyword, updateParams])

  const query = useQuery({
    queryKey: ['params', params],
    queryFn: () => getParamPage(params),
    placeholderData: keepPreviousData,
  })
  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0

  function applyFilters(next: FilterValues) {
    const unchanged =
      next.keyword === params.keyword &&
      next.valueType === params.valueType &&
      next.status === params.status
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
    const empty: FilterValues = { keyword: '', valueType: '', status: '' }
    setFilters(empty)
    applyFilters(empty)
  }

  async function handleStatusChange(row: ParamItem, next: Status) {
    const disabling = next === 'DISABLED'
    const confirmed = await confirm({
      title: t(
        disabling
          ? 'system.param.statusConfirm.disableTitle'
          : 'system.param.statusConfirm.enableTitle',
      ),
      message: t(
        disabling
          ? 'system.param.statusConfirm.disableMessage'
          : 'system.param.statusConfirm.enableMessage',
        { key: row.key },
      ),
    })
    if (!confirmed) return
    setPendingStatusId(row.id)
    try {
      await setParamStatus(row.id, next)
      toast.success(t('system.param.statusUpdated'))
      await queryClient.invalidateQueries({ queryKey: ['params'] })
    } catch {
      // 失败提示由请求层处理
    } finally {
      setPendingStatusId(null)
    }
  }

  async function handleDelete(row: ParamItem) {
    const confirmed = await confirm({
      title: t('system.param.deleteConfirm.title'),
      message: t('system.param.deleteConfirm.message', { key: row.key }),
      confirmText: t('system.param.deleteConfirm.confirm'),
      tone: 'danger',
    })
    if (!confirmed) return
    setDeletingId(row.id)
    try {
      await deleteParam(row.id)
      toast.success(t('system.param.deleteSuccess'))
      if (items.length === 1 && params.page > 1) {
        updateParams({ page: params.page - 1 })
      }
      await queryClient.invalidateQueries({ queryKey: ['params'] })
    } catch {
      // 失败提示由请求层处理
    } finally {
      setDeletingId(null)
    }
  }

  const valueTypeOptions: SelectOption[] = [
    { value: '', label: t('system.param.allTypes') },
    ...PARAM_VALUE_TYPES.map((type) => ({
      value: type,
      label: t(PARAM_VALUE_TYPE_KEYS[type]),
    })),
  ]
  const statusOptions: SelectOption[] = [
    { value: '', label: t('system.param.allStatus') },
    { value: 'ENABLED', label: t('common.status.enabled') },
    { value: 'DISABLED', label: t('common.status.disabled') },
  ]

  const columns: ColumnDef<ParamItem>[] = [
    {
      id: 'name',
      header: t('system.param.columns.name'),
      meta: { minWidth: 160 },
      cell: ({ row }) => (
        <span className="font-medium text-fg" title={row.original.name}>
          {row.original.name}
        </span>
      ),
    },
    {
      id: 'key',
      header: t('system.param.columns.key'),
      meta: { minWidth: 190, cellClassName: 'font-mono text-xs text-fg-muted' },
      cell: ({ row }) => (
        <span className="block max-w-44 truncate" title={row.original.key}>
          {row.original.key}
        </span>
      ),
    },
    {
      id: 'value',
      header: t('system.param.columns.value'),
      meta: { minWidth: 140 },
      cell: ({ row }) => (
        <span className="block max-w-40 truncate text-fg-muted" title={row.original.value}>
          {row.original.value}
        </span>
      ),
    },
    {
      id: 'valueType',
      header: t('common.field.type'),
      meta: { width: 96, align: 'center' },
      cell: ({ row }) => (
        <Badge tone={row.original.valueType === 'JSON' ? 'info' : 'neutral'}>
          {t(PARAM_VALUE_TYPE_KEYS[row.original.valueType])}
        </Badge>
      ),
    },
    {
      id: 'status',
      header: t('common.field.status'),
      meta: { width: 90, align: 'center' },
      cell: ({ row }) => {
        const status = row.original.status
        if (!can('system:param:status')) {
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
      meta: { minWidth: 130 },
      cell: ({ row }) => (
        <span className="block max-w-48 truncate text-fg-muted" title={row.original.remark}>
          {row.original.remark || t('common.none')}
        </span>
      ),
    },
    {
      id: 'updateTime',
      header: t('common.field.updatedAt'),
      meta: { width: 180, cellClassName: 'text-xs whitespace-nowrap text-fg-muted tabular-nums' },
      cell: ({ row }) => formatDateTime(row.original.updateTime),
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
              label: t('common.action.edit'),
              icon: <Pencil className="size-4" aria-hidden="true" />,
              permission: 'system:param:update',
              disabled: deletingId === row.original.id,
              onClick: () => {
                setEditing(row.original)
                setFormOpen(true)
              },
            },
            {
              key: 'delete',
              label: t('common.action.delete'),
              icon: <Trash2 className="size-4" aria-hidden="true" />,
              permission: 'system:param:delete',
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
            <Can permission="system:param:create">
              <Button
                variant="primary"
                onClick={() => {
                  setEditing(null)
                  setFormOpen(true)
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                {t('system.param.add')}
              </Button>
            </Can>
          </>
        }
      >
        <Input
          className="w-72"
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.param.searchPlaceholder')}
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
          value={filters.valueType}
          onValueChange={(value) => {
            const next = {
              ...filters,
              keyword: filters.keyword.trim(),
              valueType: value as ParamValueType | '',
            }
            setFilters(next)
            applyFilters(next)
          }}
          options={valueTypeOptions}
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

      <ParamFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onSaved={() => void queryClient.invalidateQueries({ queryKey: ['params'] })}
      />
    </div>
  )
}
