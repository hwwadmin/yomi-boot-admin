import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { bindUserRoles, getUserRoles } from '@/features/system-user/api'
import { toast } from '@/lib/toast'
import type { UserItem } from '@/api/types'

export interface UserRoleDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: UserItem | null
  onSaved: () => void
}

export function UserRoleDialog({ open, onOpenChange, user, onSaved }: UserRoleDialogProps) {
  const { t } = useTranslation()
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([])
  const [keyword, setKeyword] = useState('')
  const [saving, setSaving] = useState(false)

  const query = useQuery({
    queryKey: ['user-roles', user?.id],
    queryFn: () => getUserRoles(user?.id ?? ''),
    enabled: open && user !== null,
    staleTime: 0,
  })

  useEffect(() => {
    if (!open) return
    setKeyword('')
    setSelectedRoleIds([])
  }, [open, user?.id])

  useEffect(() => {
    if (!open || !query.data) return
    setSelectedRoleIds(query.data.roleIds ?? [])
  }, [open, query.data])

  const loading = query.isPending
  const roles = query.data?.roles ?? []
  const normalized = keyword.trim().toLowerCase()
  const filteredRoles = normalized
    ? roles.filter(
        (role) =>
          role.name.toLowerCase().includes(normalized) ||
          role.code.toLowerCase().includes(normalized),
      )
    : roles

  function toggleRole(id: string, checked: boolean) {
    setSelectedRoleIds((current) =>
      checked
        ? current.includes(id)
          ? current
          : [...current, id]
        : current.filter((item) => item !== id),
    )
  }

  async function handleSave() {
    if (!user) return
    setSaving(true)
    try {
      await bindUserRoles(user.id, selectedRoleIds)
      toast.success(t('system.user.roleDialog.saved'))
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
      title={t('system.user.roleDialog.title')}
      size="md"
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
      <div className="mb-4 flex min-w-0 flex-wrap items-center gap-1.5 text-sm">
        <span className="text-fg-muted">{t('system.user.roleDialog.userLabel')}</span>
        <span className="truncate font-medium text-fg">{user?.nickname}</span>
        <span className="truncate font-mono text-xs text-fg-subtle">@{user?.username}</span>
      </div>

      <Input
        clearable
        leadingIcon={<Search className="size-4" aria-hidden="true" />}
        placeholder={t('system.user.roleDialog.searchPlaceholder')}
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        onClear={() => setKeyword('')}
      />

      {loading ? (
        <div className="mt-3 flex flex-col gap-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-8 w-full" />
          ))}
        </div>
      ) : filteredRoles.length === 0 ? (
        <EmptyState
          title={normalized ? t('common.empty') : t('system.user.roleDialog.empty')}
          className="py-8"
        />
      ) : (
        <div className="mt-3 flex max-h-72 flex-col gap-0.5 overflow-y-auto rounded-lg border border-border p-1.5">
          {filteredRoles.map((role) => (
            <Checkbox
              key={role.id}
              className="w-full rounded-md px-2 py-2 hover:bg-surface-muted"
              checked={selectedRoleIds.includes(role.id)}
              disabled={role.status === 'DISABLED' && !selectedRoleIds.includes(role.id)}
              onCheckedChange={(checked) => toggleRole(role.id, checked)}
            >
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-sm text-fg">{role.name}</span>
                <span className="font-mono text-xs text-fg-subtle">{role.code}</span>
                {role.status === 'DISABLED' && (
                  <Badge tone="neutral">{t('system.user.roleDialog.disabledSuffix')}</Badge>
                )}
              </span>
            </Checkbox>
          ))}
        </div>
      )}

      <p className="mt-3 text-xs leading-5 text-fg-subtle">{t('system.user.roleDialog.hint')}</p>
    </Dialog>
  )
}
