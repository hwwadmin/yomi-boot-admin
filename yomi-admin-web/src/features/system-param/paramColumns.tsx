import type { ColumnDef } from '@tanstack/react-table'
import type { TFunction } from 'i18next'
import { Eye, Pencil, Trash2 } from 'lucide-react'

import { RowActions } from '@/components/admin/row-actions'
import { StatusSwitchCell } from '@/components/admin/status-switch-cell'
import { Badge } from '@/components/ui/badge'
import { PARAM_VALUE_TYPE_KEYS } from '@/features/system-param/constants'
import type { ParamItem, Status } from '@/api/types'

export interface ParamColumnsOptions {
  t: TFunction
  can: (permission?: string | string[]) => boolean
  pendingStatusId: string | null
  deletingId: string | null
  onStatusChange: (param: ParamItem, status: Status) => void
  onOpenDetail: (param: ParamItem) => void
  onEdit: (param: ParamItem) => void
  onDelete: (param: ParamItem) => void
}

export function createParamColumns({
  t,
  can,
  pendingStatusId,
  deletingId,
  onStatusChange,
  onOpenDetail,
  onEdit,
  onDelete,
}: ParamColumnsOptions): ColumnDef<ParamItem>[] {
  return [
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
        const param = row.original
        return (
          <StatusSwitchCell
            status={param.status}
            editable={can('system:param:status')}
            pending={pendingStatusId === param.id}
            onChange={(status) => onStatusChange(param, status)}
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
      id: 'actions',
      header: t('common.field.actions'),
      meta: { width: 148, cellClassName: 'whitespace-nowrap' },
      cell: ({ row }) => {
        const param = row.original
        const deleting = deletingId === param.id
        return (
          <RowActions
            actions={[
              {
                key: 'detail',
                label: t('common.action.detail'),
                icon: <Eye className="size-4" aria-hidden="true" />,
                permission: 'system:param:detail',
                onClick: () => onOpenDetail(param),
              },
              {
                key: 'edit',
                label: t('common.action.edit'),
                icon: <Pencil className="size-4" aria-hidden="true" />,
                permission: 'system:param:update',
                disabled: deleting,
                onClick: () => onEdit(param),
              },
              {
                key: 'delete',
                label: t('common.action.delete'),
                icon: <Trash2 className="size-4" aria-hidden="true" />,
                permission: 'system:param:delete',
                destructive: true,
                disabled: deleting,
                onClick: () => onDelete(param),
              },
            ]}
          />
        )
      },
    },
  ]
}
