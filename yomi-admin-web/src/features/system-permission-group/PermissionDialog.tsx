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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  bindGroupPermissions,
  getPermissionGroupDetail,
} from '@/features/system-permission-group/api'
import { listAllPermissions } from '@/features/system-permission/api'
import { toast } from '@/lib/toast'
import type { PermissionGroupItem, PermissionItem } from '@/api/types'

export interface PermissionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  group: PermissionGroupItem | null
  onSaved: () => void
}

type PermissionTab = 'MENU' | 'API'

function matchPermission(item: PermissionItem, keyword: string): boolean {
  const normalized = keyword.trim().toLowerCase()
  if (!normalized) return true
  return [item.name, item.code, item.uiPath, item.httpPath].some((value) =>
    (value ?? '').toLowerCase().includes(normalized),
  )
}

export function PermissionDialog({ open, onOpenChange, group, onSaved }: PermissionDialogProps) {
  const { t } = useTranslation()
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [tab, setTab] = useState<PermissionTab>('MENU')
  const [keyword, setKeyword] = useState('')
  const [saving, setSaving] = useState(false)

  const detailQuery = useQuery({
    queryKey: ['permission-group-detail', group?.id],
    queryFn: () => getPermissionGroupDetail(group?.id ?? ''),
    enabled: open && group !== null,
    staleTime: 0,
  })
  const permissionsQuery = useQuery({
    queryKey: ['permissions-all'],
    queryFn: listAllPermissions,
    enabled: open && group !== null,
    staleTime: 0,
  })

  useEffect(() => {
    if (!open) return
    setTab('MENU')
    setKeyword('')
    setSelectedIds([])
  }, [open, group?.id])

  useEffect(() => {
    if (!open || !detailQuery.data) return
    if (detailQuery.data.id !== group?.id) return
    setSelectedIds(detailQuery.data.permissionIds ?? [])
  }, [open, detailQuery.data, group?.id])

  const loading = detailQuery.isPending || permissionsQuery.isPending
  const permissions = permissionsQuery.data ?? []
  const menuPermissions = permissions.filter(
    (item) => item.type === 'MENU' && matchPermission(item, keyword),
  )
  const apiPermissions = permissions.filter(
    (item) => item.type === 'API' && matchPermission(item, keyword),
  )

  function togglePermission(id: string, checked: boolean) {
    setSelectedIds((current) =>
      checked
        ? current.includes(id)
          ? current
          : [...current, id]
        : current.filter((item) => item !== id),
    )
  }

  async function handleSave() {
    if (!group) return
    setSaving(true)
    try {
      await bindGroupPermissions(group.id, selectedIds)
      toast.success(t('system.permissionGroup.permissionDialog.saved'))
      onOpenChange(false)
      onSaved()
    } catch {
      // 失败提示由请求层处理
    } finally {
      setSaving(false)
    }
  }

  function renderPermissionList(items: PermissionItem[], emptyTitle: string) {
    if (loading) {
      return (
        <div className="flex flex-col gap-2 py-2">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-8 w-full" />
          ))}
        </div>
      )
    }
    if (items.length === 0) {
      return <EmptyState title={emptyTitle} className="py-8" />
    }
    return (
      <div className="flex max-h-96 flex-col gap-0.5 overflow-y-auto rounded-lg border border-border p-1.5">
        {items.map((item) => (
          <Checkbox
            key={item.id}
            className="w-full rounded-md px-2 py-2 hover:bg-surface-muted"
            checked={selectedIds.includes(item.id)}
            onCheckedChange={(checked) => togglePermission(item.id, checked)}
          >
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-sm text-fg">{item.name}</span>
              <span className="font-mono text-xs text-fg-subtle">
                {item.type === 'MENU' ? item.uiPath : `${item.httpMethod} ${item.httpPath}`}
              </span>
              {item.status === 'DISABLED' && (
                <Badge tone="neutral">
                  {t('system.permissionGroup.permissionDialog.disabledTag')}
                </Badge>
              )}
            </span>
          </Checkbox>
        ))}
      </div>
    )
  }

  const keywordInput = keyword.trim()

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('system.permissionGroup.permissionDialog.title')}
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-sm">
          <span className="shrink-0 text-fg-muted">
            {t('system.permissionGroup.permissionDialog.groupLabel')}
          </span>
          <span className="truncate font-medium text-fg">{group?.name}</span>
          <span className="truncate font-mono text-xs text-fg-subtle">{group?.code}</span>
        </div>
        <span className="shrink-0 text-xs text-fg-muted">
          {t('system.permissionGroup.permissionDialog.selected', {
            count: selectedIds.length,
          })}
        </span>
      </div>

      <div className="mt-4">
        <Input
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.permissionGroup.permissionDialog.searchPlaceholder')}
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          onClear={() => setKeyword('')}
        />
      </div>

      <div className="mt-3">
        <Tabs value={tab} onValueChange={(value) => setTab(value === 'API' ? 'API' : 'MENU')}>
          <TabsList>
            <TabsTrigger value="MENU">
              {t('system.permissionGroup.permissionDialog.menuTab')}
            </TabsTrigger>
            <TabsTrigger value="API">
              {t('system.permissionGroup.permissionDialog.apiTab')}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="MENU">
            {renderPermissionList(
              menuPermissions,
              keywordInput
                ? t('system.permissionGroup.permissionDialog.menuEmptySearch')
                : t('system.permissionGroup.permissionDialog.menuEmpty'),
            )}
          </TabsContent>
          <TabsContent value="API">
            {renderPermissionList(
              apiPermissions,
              keywordInput
                ? t('system.permissionGroup.permissionDialog.apiEmptySearch')
                : t('system.permissionGroup.permissionDialog.apiEmpty'),
            )}
          </TabsContent>
        </Tabs>
      </div>

      <p className="mt-3 text-xs leading-5 text-fg-subtle">
        {t('system.permissionGroup.permissionDialog.hint')}
      </p>
    </Dialog>
  )
}
