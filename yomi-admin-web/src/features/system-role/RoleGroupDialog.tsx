import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { getRoleDetail, bindRoleGroups } from '@/features/system-role/api'
import { listAllPermissionGroups } from '@/features/system-permission-group/api'
import { listAllPermissions } from '@/features/system-permission/api'
import { toast } from '@/lib/toast'
import type { RoleItem } from '@/api/types'

export interface RoleGroupDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  role: RoleItem | null
  onSaved: () => void
}

export function RoleGroupDialog({ open, onOpenChange, role, onSaved }: RoleGroupDialogProps) {
  const { t } = useTranslation()
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const query = useQuery({
    queryKey: ['role-assignment', role?.id],
    queryFn: async () => {
      const [detail, groups, permissions] = await Promise.all([
        getRoleDetail(role?.id ?? ''),
        listAllPermissionGroups(),
        listAllPermissions(),
      ])
      return { detail, groups, permissions }
    },
    enabled: open && role !== null,
    staleTime: 0,
  })

  useEffect(() => {
    if (!open) return
    setSelectedGroupIds([])
  }, [open, role?.id])

  useEffect(() => {
    if (!open || !query.data) return
    if (query.data.detail.id !== role?.id) return
    setSelectedGroupIds(query.data.detail.groupIds ?? [])
  }, [open, query.data, role?.id])

  const loading = query.isPending
  const detail = query.data?.detail
  const groups = query.data?.groups ?? []
  const permissions = query.data?.permissions ?? []
  const permissionIds = detail?.permissionIds ?? []
  const effectiveIds = detail?.effectivePermissionIds ?? []
  const aggregatedPermissions = permissions.filter((item) => permissionIds.includes(item.id))
  const ineffectiveCount = aggregatedPermissions.filter(
    (item) => !effectiveIds.includes(item.id),
  ).length

  function toggleGroup(id: string, checked: boolean) {
    setSelectedGroupIds((current) =>
      checked
        ? current.includes(id)
          ? current
          : [...current, id]
        : current.filter((item) => item !== id),
    )
  }

  async function handleSave() {
    if (!role) return
    setSaving(true)
    try {
      await bindRoleGroups(role.id, selectedGroupIds)
      toast.success(t('system.role.groupDialog.saved'))
      onOpenChange(false)
      onSaved()
    } catch {
      // 失败提示由请求层处理
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('system.role.groupDialog.title')}
      size="2xl"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {t('common.action.cancel')}
          </Button>
          <Button variant="primary" loading={saving} onClick={() => void handleSave()}>
            {t('common.action.save')}
          </Button>
        </>
      }
    >
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm">
        <span className="text-fg-muted">{t('system.role.groupDialog.roleLabel')}</span>
        <span className="truncate font-medium text-fg">{role?.name}</span>
        <span className="truncate font-mono text-xs text-fg-subtle">{role?.code}</span>
      </div>

      {loading ? (
        <div className="mt-4 flex flex-col gap-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-8 w-full" />
          ))}
          <Skeleton className="mt-4 h-4 w-40" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-6 w-20" />
          </div>
        </div>
      ) : (
        <>
          {groups.length === 0 ? (
            <EmptyState title={t('system.role.groupDialog.empty')} className="py-8" />
          ) : (
            <div className="mt-4 flex max-h-80 flex-col gap-0.5 overflow-y-auto rounded-lg border border-border p-1.5">
              {groups.map((group) => (
                <Checkbox
                  key={group.id}
                  className="w-full rounded-md px-2 py-2 hover:bg-surface-muted"
                  checked={selectedGroupIds.includes(group.id)}
                  onCheckedChange={(checked) => toggleGroup(group.id, checked)}
                >
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-sm text-fg">{group.name}</span>
                    <span className="font-mono text-xs text-fg-subtle">{group.code}</span>
                    {group.status === 'DISABLED' && (
                      <Badge tone="neutral">{t('system.role.groupDialog.disabledTag')}</Badge>
                    )}
                  </span>
                </Checkbox>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs leading-5 text-fg-subtle">
            {t('system.role.groupDialog.hint')}
          </p>

          <div className="my-5 flex items-center gap-3">
            <span className="text-xs font-medium text-fg-subtle">
              {t('system.role.groupDialog.aggregated', { count: aggregatedPermissions.length })}
            </span>
            <span className="h-px flex-1 bg-border" aria-hidden="true" />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {aggregatedPermissions.length > 0 ? (
              aggregatedPermissions.map((item) => {
                const effective = effectiveIds.includes(item.id)
                return (
                  <Badge key={item.id} tone={effective ? 'neutral' : 'warning'}>
                    {item.name}
                    {!effective && <span>{t('system.role.groupDialog.ineffectiveTag')}</span>}
                  </Badge>
                )
              })
            ) : (
              <span className="text-sm text-fg-subtle">
                {t('system.role.groupDialog.noGroups')}
              </span>
            )}
          </div>
          {ineffectiveCount > 0 && (
            <p className="mt-2 text-xs leading-5 text-fg-subtle">
              {t('system.role.groupDialog.ineffective', { count: ineffectiveCount })}
            </p>
          )}
        </>
      )}
    </Dialog>
  )
}
