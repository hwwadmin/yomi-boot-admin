import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CheckboxList, CheckboxListItem } from '@/components/admin/checkbox-list'
import { DialogActions } from '@/components/admin/dialog-actions'
import { DialogBodySkeleton } from '@/components/admin/dialog-body-skeleton'
import { EntitySummary } from '@/components/admin/entity-summary'
import { FilterSearchInput } from '@/components/admin/filter-search-input'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { Badge } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { bindGroupPermissions } from '@/features/rbac/permission-group/api'
import { permissionGroupDetailQueryOptions } from '@/features/rbac/permission-group/queries'
import { permissionsAllQueryOptions } from '@/features/rbac/permission/queries'
import { useApiMutation } from '@/hooks/useApiMutation'
import { useSelectionState } from '@/hooks/useSelectionState'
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
  const [tab, setTab] = useState<PermissionTab>('MENU')
  const [keyword, setKeyword] = useState('')

  const detailQuery = useQuery(permissionGroupDetailQueryOptions(group.id))
  const permissionsQuery = useQuery(permissionsAllQueryOptions)

  const { selectedIds, toggle: togglePermission } = useSelectionState(
    group.id,
    detailQuery.data?.permissionIds ?? [],
  )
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

  function renderPermissionList(items: PermissionItem[], emptyTitle: string) {
    if (loading) {
      return <DialogBodySkeleton rows={5} className="py-2" />
    }
    if (items.length === 0) {
      return <EmptyState title={emptyTitle} className="py-8" />
    }
    return (
      <CheckboxList className="max-h-96">
        {items.map((item) => (
          <CheckboxListItem
            key={item.id}
            checked={selectedIds.includes(item.id)}
            onCheckedChange={(checked) => togglePermission(item.id, checked)}
            label={item.name}
            code={
              item.type === 'MENU' ? item.uiPath : `${item.httpMethod} ${item.httpPath}`
            }
            tag={
              item.status === 'DISABLED' ? (
                <Badge tone="neutral">
                  {t('system.permissionGroup.permissionDialog.disabledTag')}
                </Badge>
              ) : null
            }
          />
        ))}
      </CheckboxList>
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
        <DialogActions
          onCancel={onClose}
          onConfirm={() => saveMutation.mutate()}
          loading={saveMutation.isPending}
          disabled={!detailQuery.isSuccess || !permissionsQuery.isSuccess}
          confirmText={t('common.action.save')}
        />
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <EntitySummary
          label={t('system.permissionGroup.permissionDialog.groupLabel')}
          name={group.name}
          code={group.code}
        />
        <span className="shrink-0 text-xs text-fg-muted">
          {t('system.permissionGroup.permissionDialog.selected', {
            count: selectedIds.length,
          })}
        </span>
      </div>

      <div className="mt-4">
        <FilterSearchInput
          filter={{
            value: keyword,
            setValue: setKeyword,
            clear: () => setKeyword(''),
          }}
          placeholder={t('system.permissionGroup.permissionDialog.searchPlaceholder')}
        />
      </div>

      <div className="mt-3">
        {hasError ? (
          <QueryErrorState
            embedded
            onRetry={() => {
              void detailQuery.refetch()
              void permissionsQuery.refetch()
            }}
            retrying={detailQuery.isFetching || permissionsQuery.isFetching}
          />
        ) : (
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
        )}
      </div>

      <p className="mt-3 text-xs leading-5 text-fg-subtle">
        {t('system.permissionGroup.permissionDialog.hint')}
      </p>
    </Dialog>
  )
}
