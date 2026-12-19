import type { ColumnDef } from '@tanstack/react-table'
import type { TFunction } from 'i18next'
import { Layers, Pencil, Trash2 } from 'lucide-react'

import { RowActions } from '@/components/admin/row-actions'
import { StatusDot } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { formatDateTime } from '@/lib/datetime'
import type { RoleItem, Status } from '@/api/types'

export interface RoleColumnsOptions {
  t: TFunction
  can: (permission?: string | string[]) => boolean
  pendingStatusId: string | null
  deletingId: string | null
  onStatusChange: (role: RoleItem, status: Status) => void
  onEdit: (role: RoleItem) => void
  onAssignGroups: (role: RoleItem) => void
  onDelete: (role: RoleItem) => void
}

export function createRoleColumns({
  t,
  can,
  pendingStatusId,
  deletingId,
  onStatusChange,
  onEdit,
  onAssignGroups,
  onDelete,
}: RoleColumnsOptions): ColumnDef<RoleItem>[] {
  return [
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
            onCheckedChange={(checked) => onStatusChange(role, checked ? 'ENABLED' : 'DISABLED')}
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
      cell: ({ row }) => {
        const role = row.original
        const deleting = deletingId === role.id
        return (
          <RowActions
            actions={[
              {
                key: 'edit',
                label: t('system.role.actions.edit'),
                icon: <Pencil className="size-4" aria-hidden="true" />,
                permission: 'system:role:update',
                disabled: deleting,
                onClick: () => onEdit(role),
              },
              {
                key: 'assign-groups',
                label: t('system.role.actions.assignGroups'),
                icon: <Layers className="size-4" aria-hidden="true" />,
                permission: 'system:role:bind-group',
                hidden: role.builtin,
                disabled: deleting,
                onClick: () => onAssignGroups(role),
              },
              {
                key: 'delete',
                label: t('system.role.actions.delete'),
                icon: <Trash2 className="size-4" aria-hidden="true" />,
                permission: 'system:role:delete',
                destructive: true,
                hidden: role.builtin,
                disabled: deleting,
                onClick: () => onDelete(role),
              },
            ]}
          />
        )
      },
    },
  ]
}
