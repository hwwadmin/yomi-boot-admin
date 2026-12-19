import type { ColumnDef } from '@tanstack/react-table'
import type { TFunction } from 'i18next'
import { KeyRound, MonitorSmartphone, Pencil, ShieldCheck, Trash2 } from 'lucide-react'

import { RowActions } from '@/components/admin/row-actions'
import { Avatar } from '@/components/ui/avatar'
import { Badge, StatusDot, type Tone } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { formatDateTime } from '@/lib/datetime'
import type { UserItem } from '@/api/types'

const AVATAR_COLORS = [
  'bg-primary-soft text-primary-text',
  'bg-success-soft text-success-text',
  'bg-accent-soft text-accent',
  'bg-info-soft text-info',
  'bg-warning-soft text-warning',
]

const ROLE_TONES: readonly Tone[] = ['primary', 'success', 'info', 'warning', 'accent']

function colorIndex(id: string, code: string, length: number) {
  const digits = id.replace(/\D/g, '')
  if (digits) {
    let value = 0
    for (const char of digits) value = (value * 10 + Number(char)) % length
    return value
  }
  let hash = 0
  for (const char of code) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash % length
}

function avatarColor(user: UserItem) {
  return AVATAR_COLORS[colorIndex(user.id, user.username, AVATAR_COLORS.length)]
}

function roleTone(code: string, id: string): Tone {
  return ROLE_TONES[colorIndex(id, code, ROLE_TONES.length)] ?? 'primary'
}

export interface UserColumnsOptions {
  t: TFunction
  canToggleStatus: boolean
  pendingStatusId: string | null
  deletingId: string | null
  onToggleStatus: (user: UserItem, checked: boolean) => void
  onEdit: (user: UserItem) => void
  onAssignRoles: (user: UserItem) => void
  onResetPassword: (user: UserItem) => void
  onOpenSessions: (user: UserItem) => void
  onDelete: (user: UserItem) => void
}

export function createUserColumns({
  t,
  canToggleStatus,
  pendingStatusId,
  deletingId,
  onToggleStatus,
  onEdit,
  onAssignRoles,
  onResetPassword,
  onOpenSessions,
  onDelete,
}: UserColumnsOptions): ColumnDef<UserItem>[] {
  return [
    {
      id: 'user',
      header: t('system.user.columns.userInfo'),
      meta: { minWidth: 170 },
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <Avatar
            name={row.original.username}
            size="md"
            className={`size-9 rounded-xl font-display text-label ${avatarColor(row.original)}`}
          />
          <div className="min-w-0">
            <div className="truncate text-label leading-5 font-semibold text-fg">
              {row.original.username}
            </div>
            <div className="mt-0.5 truncate text-xs text-fg-muted">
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
              >
                <ShieldCheck className="size-3.25" aria-hidden="true" />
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
        <span className="block max-w-48 truncate" title={row.original.email}>
          {row.original.email || t('common.none')}
        </span>
      ),
    },
    {
      id: 'phone',
      header: t('system.user.columns.phone'),
      meta: { width: 120, cellClassName: 'whitespace-nowrap tabular-nums' },
      cell: ({ row }) => row.original.phone || t('common.none'),
    },
    {
      id: 'status',
      header: t('system.user.columns.status'),
      meta: { width: 130 },
      cell: ({ row }) => {
        const user = row.original
        const label = t(
          user.status === 'ENABLED' ? 'system.user.status.normal' : 'system.user.status.disabled',
        )
        if (!canToggleStatus) {
          return (
            <StatusDot tone={user.status === 'ENABLED' ? 'success' : 'danger'}>{label}</StatusDot>
          )
        }
        return (
          <div className="flex items-center gap-2.5">
            <Switch
              checked={user.status === 'ENABLED'}
              pending={pendingStatusId === user.id}
              aria-label={t('system.user.columns.status')}
              onCheckedChange={(checked) => onToggleStatus(user, checked)}
            />
            <span
              className={user.status === 'ENABLED' ? 'text-caption' : 'text-caption text-fg-subtle'}
            >
              {label}
            </span>
          </div>
        )
      },
    },
    {
      id: 'createdAt',
      header: t('system.user.columns.createdAt'),
      meta: {
        width: 155,
        cellClassName: 'text-sm whitespace-nowrap text-fg-muted tabular-nums',
      },
      cell: ({ row }) => formatDateTime(row.original.createdAt),
    },
    {
      id: 'actions',
      header: t('common.field.actions'),
      meta: { width: 220, cellClassName: 'whitespace-nowrap' },
      cell: ({ row }) => {
        const user = row.original
        const deleting = deletingId === user.id
        return (
          <RowActions
            actions={[
              {
                key: 'edit',
                label: t('system.user.actions.edit'),
                icon: <Pencil className="size-4" aria-hidden="true" />,
                permission: 'system:user:update',
                disabled: deleting,
                onClick: () => onEdit(user),
              },
              {
                key: 'assign-roles',
                label: t('system.user.actions.assignRoles'),
                icon: <ShieldCheck className="size-4" aria-hidden="true" />,
                permission: 'system:user:role:bind',
                disabled: deleting,
                onClick: () => onAssignRoles(user),
              },
              {
                key: 'reset-password',
                label: t('system.user.actions.resetPassword'),
                icon: <KeyRound className="size-4" aria-hidden="true" />,
                permission: 'system:user:reset-password',
                disabled: deleting,
                onClick: () => onResetPassword(user),
              },
              {
                key: 'sessions',
                label: t('system.user.actions.sessions'),
                icon: <MonitorSmartphone className="size-4" aria-hidden="true" />,
                permission: 'system:user:session:list',
                disabled: deleting,
                onClick: () => onOpenSessions(user),
              },
              {
                key: 'delete',
                label: t('system.user.actions.delete'),
                icon: <Trash2 className="size-4" aria-hidden="true" />,
                permission: 'system:user:delete',
                destructive: true,
                disabled: deleting,
                onClick: () => onDelete(user),
              },
            ]}
          />
        )
      },
    },
  ]
}
