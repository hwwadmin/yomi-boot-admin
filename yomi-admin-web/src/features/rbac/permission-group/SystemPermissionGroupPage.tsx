import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Plus, Search } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { DataTable } from '@/components/admin/data-table'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { ListToolbar } from '@/components/admin/list-toolbar'
import { Can } from '@/components/admin/can'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { getPermissionGroupPage } from '@/features/rbac/permission-group/api'
import { PermissionDialog } from '@/features/rbac/permission-group/PermissionDialog'
import { PermissionGroupFormDialog } from '@/features/rbac/permission-group/PermissionGroupFormDialog'
import { createPermissionGroupColumns } from '@/features/rbac/permission-group/permissionGroupColumns'
import { usePermissionGroupActions } from '@/features/rbac/permission-group/usePermissionGroupActions'
import { useDebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'
import { useListParams, type ListParamParsers } from '@/hooks/useListParams'
import { usePageBounds } from '@/hooks/usePageBounds'
import { usePermissions } from '@/app/permissions'
import { normalizeStatus, parsePageSizeParam, parseStatusParam } from '@/lib/listParsers'
import { queryKeys } from '@/lib/queryKeys'
import type { PermissionGroupItem, Status } from '@/api/types'

type GroupListParams = {
  page: number
  pageSize: number
  keyword: string
  status: Status | ''
}

const DEFAULT_PARAMS: GroupListParams = {
  page: 1,
  pageSize: 10,
  keyword: '',
  status: '',
}

const GROUP_PARSERS: ListParamParsers<GroupListParams> = {
  pageSize: parsePageSizeParam,
  status: parseStatusParam,
}

type GroupDialogState =
  | { type: 'form'; group: PermissionGroupItem | null }
  | { type: 'permissions'; group: PermissionGroupItem }
  | null

export function SystemPermissionGroupPage() {
  const { t } = useTranslation()
  const { can } = usePermissions()
  const [params, updateParams] = useListParams<GroupListParams>(DEFAULT_PARAMS, GROUP_PARSERS)
  const [dialog, setDialog] = useState<GroupDialogState>(null)

  const keywordFilter = useDebouncedFilterInput(params.keyword, (value) =>
    updateParams({ keyword: value }, { resetPage: true }),
  )

  const query = useQuery({
    queryKey: queryKeys.permissionGroups.list(params),
    queryFn: ({ signal }) =>
      getPermissionGroupPage(
        {
          page: params.page,
          pageSize: params.pageSize,
          keyword: params.keyword || undefined,
          status: params.status || undefined,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
  })
  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0
  usePageBounds(params.page, query.isSuccess ? total : undefined, params.pageSize, (page) =>
    updateParams({ page }),
  )

  const { pendingStatusId, deletingId, handleStatusChange, handleDelete } =
    usePermissionGroupActions({
      items,
      page: params.page,
      onPageChange: (page) => updateParams({ page }),
    })

  function handleReset() {
    keywordFilter.setValue('')
    updateParams({ keyword: '', status: '' }, { resetPage: true })
  }

  const handleEdit = useCallback(
    (group: PermissionGroupItem) => setDialog({ type: 'form', group }),
    [],
  )
  const handleAssignPermissions = useCallback(
    (group: PermissionGroupItem) => setDialog({ type: 'permissions', group }),
    [],
  )

  const statusOptions: SelectOption[] = [
    { value: '', label: t('system.permissionGroup.allStatus') },
    { value: 'ENABLED', label: t('common.status.enabled') },
    { value: 'DISABLED', label: t('common.status.disabled') },
  ]

  const columns = useMemo(
    () =>
      createPermissionGroupColumns({
        t,
        can,
        pendingStatusId,
        deletingId,
        onStatusChange: handleStatusChange,
        onEdit: handleEdit,
        onAssignPermissions: handleAssignPermissions,
        onDelete: handleDelete,
      }),
    [
      t,
      can,
      pendingStatusId,
      deletingId,
      handleStatusChange,
      handleEdit,
      handleAssignPermissions,
      handleDelete,
    ],
  )

  return (
    <div>
      <ListToolbar
        onReset={handleReset}
        actions={
          <>
            <Can permission="system:permission-group:create">
              <Button variant="primary" onClick={() => setDialog({ type: 'form', group: null })}>
                <Plus className="size-4" aria-hidden="true" />
                {t('system.permissionGroup.add')}
              </Button>
            </Can>
          </>
        }
      >
        <Input
          className="w-72"
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.permissionGroup.searchPlaceholder')}
          value={keywordFilter.value}
          onChange={(event) => keywordFilter.setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') keywordFilter.submit()
          }}
          onClear={keywordFilter.clear}
        />
        <Select
          aria-label={t('common.field.status')}
          className="w-40"
          value={params.status}
          onValueChange={(value) =>
            updateParams({ status: normalizeStatus(value) }, { resetPage: true })
          }
          options={statusOptions}
        />
      </ListToolbar>

      {query.isError ? (
        <QueryErrorState onRetry={() => void query.refetch()} retrying={query.isFetching} />
      ) : (
        <DataTable
          columns={columns}
          data={items}
          loading={query.isFetching}
          getRowId={(row) => row.id}
          pagination={{
            total,
            page: params.page,
            pageSize: params.pageSize,
            onPageChange: (page) => updateParams({ page }),
            onPageSizeChange: (pageSize) => updateParams({ pageSize, page: 1 }),
          }}
        />
      )}

      {dialog?.type === 'form' && (
        <PermissionGroupFormDialog editing={dialog.group} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'permissions' && (
        <PermissionDialog group={dialog.group} onClose={() => setDialog(null)} />
      )}
    </div>
  )
}
