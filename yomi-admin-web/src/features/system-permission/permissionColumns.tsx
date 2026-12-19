import type { ColumnDef } from '@tanstack/react-table'
import type { TFunction } from 'i18next'
import { AppWindow, Braces, Pencil, Trash2 } from 'lucide-react'

import { RowActions } from '@/components/admin/row-actions'
import { Badge, StatusDot } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { formatDateTime } from '@/lib/datetime'
import type { PermissionItem, Status } from '@/api/types'

export interface PermissionColumnsOptions {
  t: TFunction
  can: (permission?: string | string[]) => boolean
  pendingStatusId: string | null
  deletingId: string | null
  onStatusChange: (permission: PermissionItem, status: Status) => void
  onEdit: (permission: PermissionItem) => void
  onDelete: (permission: PermissionItem) => void
}

export function createPermissionColumns({
  t,
  can,
  pendingStatusId,
  deletingId,
  onStatusChange,
  onEdit,
  onDelete,
}: PermissionColumnsOptions): ColumnDef<PermissionItem>[] {
  return [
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
        const permission = row.original
        if (!can('system:permission:status')) {
          return (
            <StatusDot tone={permission.status === 'ENABLED' ? 'success' : 'neutral'}>
              {t(
                permission.status === 'ENABLED'
                  ? 'common.status.enabled'
                  : 'common.status.disabled',
              )}
            </StatusDot>
          )
        }
        return (
          <Switch
            checked={permission.status === 'ENABLED'}
            pending={pendingStatusId === permission.id}
            aria-label={t('common.field.status')}
            onCheckedChange={(checked) =>
              onStatusChange(permission, checked ? 'ENABLED' : 'DISABLED')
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
      cell: ({ row }) => {
        const permission = row.original
        const deleting = deletingId === permission.id
        return (
          <RowActions
            actions={[
              {
                key: 'edit',
                label: t('system.permission.actions.edit'),
                icon: <Pencil className="size-4" aria-hidden="true" />,
                permission: 'system:permission:update',
                disabled: deleting,
                onClick: () => onEdit(permission),
              },
              {
                key: 'delete',
                label: t('system.permission.actions.delete'),
                icon: <Trash2 className="size-4" aria-hidden="true" />,
                permission: 'system:permission:delete',
                destructive: true,
                disabled: deleting,
                onClick: () => onDelete(permission),
              },
            ]}
          />
        )
      },
    },
  ]
}
