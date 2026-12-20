import type { ColumnDef } from '@tanstack/react-table'
import type { TFunction } from 'i18next'
import { Eye, KeyRound, Pencil, Trash2 } from 'lucide-react'

import { RowActions } from '@/components/admin/row-actions'
import { StatusSwitchCell } from '@/components/admin/status-switch-cell'
import type { PermissionGroupItem, Status } from '@/api/types'

export interface PermissionGroupColumnsOptions {
  t: TFunction
  can: (permission?: string | string[]) => boolean
  pendingStatusId: string | null
  deletingId: string | null
  onStatusChange: (group: PermissionGroupItem, status: Status) => void
  onOpenDetail: (group: PermissionGroupItem) => void
  onEdit: (group: PermissionGroupItem) => void
  onAssignPermissions: (group: PermissionGroupItem) => void
  onDelete: (group: PermissionGroupItem) => void
}

export function createPermissionGroupColumns({
  t,
  can,
  pendingStatusId,
  deletingId,
  onStatusChange,
  onOpenDetail,
  onEdit,
  onAssignPermissions,
  onDelete,
}: PermissionGroupColumnsOptions): ColumnDef<PermissionGroupItem>[] {
  return [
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
        const group = row.original
        return (
          <StatusSwitchCell
            status={group.status}
            editable={can('system:permission-group:status')}
            pending={pendingStatusId === group.id}
            onChange={(status) => onStatusChange(group, status)}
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
      id: 'actions',
      header: t('common.field.actions'),
      meta: { width: 180, cellClassName: 'whitespace-nowrap' },
      cell: ({ row }) => {
        const group = row.original
        const deleting = deletingId === group.id
        return (
          <RowActions
            actions={[
              {
                key: 'detail',
                label: t('common.action.detail'),
                icon: <Eye className="size-4" aria-hidden="true" />,
                permission: 'system:permission-group:detail',
                onClick: () => onOpenDetail(group),
              },
              {
                key: 'edit',
                label: t('system.permissionGroup.actions.edit'),
                icon: <Pencil className="size-4" aria-hidden="true" />,
                permission: 'system:permission-group:update',
                disabled: deleting,
                onClick: () => onEdit(group),
              },
              {
                key: 'assign-permissions',
                label: t('system.permissionGroup.actions.assignPermissions'),
                icon: <KeyRound className="size-4" aria-hidden="true" />,
                permission: 'system:permission-group:bind-permission',
                disabled: deleting,
                onClick: () => onAssignPermissions(group),
              },
              {
                key: 'delete',
                label: t('system.permissionGroup.actions.delete'),
                icon: <Trash2 className="size-4" aria-hidden="true" />,
                permission: 'system:permission-group:delete',
                destructive: true,
                disabled: deleting,
                onClick: () => onDelete(group),
              },
            ]}
          />
        )
      },
    },
  ]
}
