import type { ColumnDef } from '@tanstack/react-table'
import type { TFunction } from 'i18next'
import { Eye, Layers, Pencil, Trash2 } from 'lucide-react'

import { RowActions } from '@/components/admin/row-actions'
import { StatusSwitchCell } from '@/components/admin/status-switch-cell'
import type { RoleItem, Status } from '@/api/types'

export interface RoleColumnsOptions {
  t: TFunction
  can: (permission?: string | string[]) => boolean
  pendingStatusId: string | null
  deletingId: string | null
  onStatusChange: (role: RoleItem, status: Status) => void
  onOpenDetail: (role: RoleItem) => void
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
  onOpenDetail,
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
        return (
          <StatusSwitchCell
            status={role.status}
            editable={can('system:role:status')}
            disabled={role.builtin}
            pending={pendingStatusId === role.id}
            onChange={(status) => onStatusChange(role, status)}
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
      id: 'actions',
      header: t('common.field.actions'),
      meta: { width: 180, cellClassName: 'whitespace-nowrap' },
      cell: ({ row }) => {
        const role = row.original
        const deleting = deletingId === role.id
        return (
          <RowActions
            actions={[
              {
                key: 'detail',
                label: t('common.action.detail'),
                icon: <Eye className="size-4" aria-hidden="true" />,
                permission: 'system:role:detail',
                onClick: () => onOpenDetail(role),
              },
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
