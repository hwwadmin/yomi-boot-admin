import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { QueryErrorState } from '@/components/admin/query-error-state'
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
import { listAllPermissions } from '@/features/system-permission'
import { useApiMutation } from '@/hooks/useApiMutation'
import { queryKeys } from '@/lib/queryKeys'
import type { PermissionGroupItem, PermissionItem } from '@/api/types'

export interface PermissionDialogProps {
  group: PermissionGroupItem
  onClose: () => void
}

type PermissionTab = 'MENU' | 'API'

function matchPermission(item: PermissionItem, keyword: string): boolean {
  const normalized = keyword.trim().toLowerCase()
  if (!normalized) return true
  return [item.name, item.code, item.uiPath, item.httpPath].some((value) =>
    (value ?? '').toLowerCase().includes(normalized),
  )
}

export function PermissionDialog({ group, onClose }: PermissionDialogProps) {
  const { t } = useTranslation()
  const [selection, setSelection] = useState<{ groupId: string; ids: string[] } | null>(null)
  const [tab, setTab] = useState<PermissionTab>('MENU')
  const [keyword, setKeyword] = useState('')

  const detailQuery = useQuery({
    queryKey: queryKeys.permissionGroups.detail(group.id),
    queryFn: ({ signal }) => getPermissionGroupDetail(group.id, signal),
    staleTime: 0,
  })
  const permissionsQuery = useQuery({
    queryKey: queryKeys.permissions.all,
    queryFn: ({ signal }) => listAllPermissions(signal),
    staleTime: 0,
  })

  const selectedIds =
    selection?.groupId === group.id ? selection.ids : (detailQuery.data?.permissionIds ?? [])
  const loading = detailQuery.isPending || permissionsQuery.isPending
  const hasError = detailQuery.isError || permissionsQuery.isError
  const permissions = permissionsQuery.data ?? []
  const menuPermissions = permissions.filter(
    (item) => item.type === 'MENU' && matchPermission(item, keyword),
  )
  const apiPermissions = permissions.filter(
    (item) => item.type === 'API' && matchPermission(item, keyword),
  )

  const saveMutation = useApiMutation({
    mutationFn: () => bindGroupPermissions(group.id, selectedIds),
    successMessage: t('system.permissionGroup.permissionDialog.saved'),
    invalidateKeys: [
      queryKeys.permissionGroups.root,
      queryKeys.permissionGroups.detail(group.id),
      queryKeys.roles.assignments,
      queryKeys.auth.profileRoot,
    ],
    onSuccess: onClose,
  })

  function togglePermission(id: string, checked: boolean) {
    const base =
      selection?.groupId === group.id ? selection.ids : (detailQuery.data?.permissionIds ?? [])
    const ids = checked
      ? base.includes(id)
        ? base
        : [...base, id]
      : base.filter((item) => item !== id)
    setSelection({ groupId: group.id, ids })
  }

  function renderPermissionList(items: PermissionItem[], emptyTitle: string) {
    if (hasError) {
      return (
        <QueryErrorState
          className="border-0 bg-transparent px-0 py-8 shadow-none"
          onRetry={() => {
            void detailQuery.refetch()
            void permissionsQuery.refetch()
          }}
          retrying={detailQuery.isFetching || permissionsQuery.isFetching}
        />
      )
    }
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
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t('system.permissionGroup.permissionDialog.title')}
      size="2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.action.cancel')}
          </Button>
          <Button
            variant="primary"
            disabled={!detailQuery.isSuccess || !permissionsQuery.isSuccess}
            loading={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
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
          <span className="truncate font-medium text-fg">{group.name}</span>
          <span className="truncate font-mono text-xs text-fg-subtle">{group.code}</span>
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
