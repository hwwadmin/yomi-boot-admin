import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Plus, RefreshCw, Search } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { DataTable } from '@/components/admin/data-table'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { ListToolbar } from '@/components/admin/list-toolbar'
import { Can } from '@/components/admin/can'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { getRolePage } from '@/features/rbac/role/api'
import { RoleFormDialog } from '@/features/rbac/role/RoleFormDialog'
import { RoleGroupDialog } from '@/features/rbac/role/RoleGroupDialog'
import { createRoleColumns } from '@/features/rbac/role/roleColumns'
import { useRoleActions } from '@/features/rbac/role/useRoleActions'
import { useDebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'
import { useListParams, type ListParamParsers } from '@/hooks/useListParams'
import { usePageBounds } from '@/hooks/usePageBounds'
import { usePermissions } from '@/app/permissions'
import { normalizeStatus, parsePageSizeParam, parseStatusParam } from '@/lib/listParsers'
import { queryKeys } from '@/lib/queryKeys'
import type { RoleItem, Status } from '@/api/types'

type RoleListParams = {
  page: number
  pageSize: number
  keyword: string
  status: Status | ''
}

const DEFAULT_PARAMS: RoleListParams = {
  page: 1,
  pageSize: 10,
  keyword: '',
  status: '',
}

const ROLE_PARSERS: ListParamParsers<RoleListParams> = {
  pageSize: parsePageSizeParam,
  status: parseStatusParam,
}

type RoleDialogState =
  { type: 'form'; role: RoleItem | null } | { type: 'groups'; role: RoleItem } | null

export function SystemRolePage() {
  const { t } = useTranslation()
  const { can } = usePermissions()
  const [params, updateParams] = useListParams<RoleListParams>(DEFAULT_PARAMS, ROLE_PARSERS)
  const [dialog, setDialog] = useState<RoleDialogState>(null)

  const keywordFilter = useDebouncedFilterInput(params.keyword, (value) =>
    updateParams({ keyword: value }, { resetPage: true }),
  )

  const query = useQuery({
    queryKey: queryKeys.roles.list(params),
    queryFn: ({ signal }) =>
      getRolePage(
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

  const {
    refreshing,
    pendingStatusId,
    deletingId,
    handleRefreshCache,
    handleStatusChange,
    handleDelete,
  } = useRoleActions({
    items,
    page: params.page,
    onPageChange: (page) => updateParams({ page }),
  })

  function handleReset() {
    keywordFilter.setValue('')
    updateParams({ keyword: '', status: '' }, { resetPage: true })
  }

  const handleEdit = useCallback((role: RoleItem) => setDialog({ type: 'form', role }), [])
  const handleAssignGroups = useCallback(
    (role: RoleItem) => setDialog({ type: 'groups', role }),
    [],
  )

  const statusOptions: SelectOption[] = [
    { value: '', label: t('system.role.allStatus') },
    { value: 'ENABLED', label: t('common.status.enabled') },
    { value: 'DISABLED', label: t('common.status.disabled') },
  ]

  const columns = useMemo(
    () =>
      createRoleColumns({
        t,
        can,
        pendingStatusId,
        deletingId,
        onStatusChange: handleStatusChange,
        onEdit: handleEdit,
        onAssignGroups: handleAssignGroups,
        onDelete: handleDelete,
      }),
    [
      t,
      can,
      pendingStatusId,
      deletingId,
      handleStatusChange,
      handleEdit,
      handleAssignGroups,
      handleDelete,
    ],
  )

  return (
    <div>
      <ListToolbar
        onReset={handleReset}
        actions={
          <>
            <Can permission="system:rbac_cache:refresh">
              <Button
                variant="secondary"
                loading={refreshing}
                onClick={() => void handleRefreshCache()}
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                {t('system.role.refreshCache')}
              </Button>
            </Can>
            <Can permission="system:role:create">
              <Button variant="primary" onClick={() => setDialog({ type: 'form', role: null })}>
                <Plus className="size-4" aria-hidden="true" />
                {t('system.role.add')}
              </Button>
            </Can>
          </>
        }
      >
        <Input
          className="w-72"
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.role.searchPlaceholder')}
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
        <RoleFormDialog editing={dialog.role} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'groups' && (
        <RoleGroupDialog role={dialog.role} onClose={() => setDialog(null)} />
      )}
    </div>
  )
}
