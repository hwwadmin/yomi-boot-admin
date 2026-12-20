import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Can } from '@/components/admin/can'
import { CreateButton } from '@/components/admin/create-button'
import { FilterSearchInput } from '@/components/admin/filter-search-input'
import { ListPage } from '@/components/admin/list-page'
import { StatusFilterSelect } from '@/components/admin/status-filter-select'
import { Button } from '@/components/ui/button'
import { getRolePage } from '@/features/rbac/role/api'
import { RoleDetailDialog } from '@/features/rbac/role/RoleDetailDialog'
import { RoleFormDialog } from '@/features/rbac/role/RoleFormDialog'
import { RoleGroupDialog } from '@/features/rbac/role/RoleGroupDialog'
import { createRoleColumns } from '@/features/rbac/role/roleColumns'
import { useRoleActions } from '@/features/rbac/role/useRoleActions'
import { useDebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'
import { useListParams, type ListParamParsers } from '@/hooks/useListParams'
import { useListPagination } from '@/hooks/useListPagination'
import { useSmoothLoading } from '@/hooks/useSmoothLoading'
import { usePermissions } from '@/app/permissions'
import { parsePageSizeParam, parseStatusParam } from '@/lib/listParsers'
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
  | { type: 'detail'; role: RoleItem }
  | { type: 'form'; role: RoleItem | null }
  | { type: 'groups'; role: RoleItem }
  | null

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
    staleTime: 0,
    refetchOnMount: 'always',
    placeholderData: keepPreviousData,
  })
  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0
  const pagination = useListPagination({
    params,
    updateParams,
    total,
    ready: query.isSuccess,
  })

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
  const refreshLoading = useSmoothLoading(refreshing)

  function handleSearch() {
    if (keywordFilter.submit()) return
    void query.refetch()
  }

  function handleReset() {
    keywordFilter.setValue('')
    updateParams({ keyword: '', status: '' }, { resetPage: true })
  }

  const handleOpenDetail = useCallback((role: RoleItem) => setDialog({ type: 'detail', role }), [])
  const handleEdit = useCallback((role: RoleItem) => setDialog({ type: 'form', role }), [])
  const handleAssignGroups = useCallback(
    (role: RoleItem) => setDialog({ type: 'groups', role }),
    [],
  )

  const columns = useMemo(
    () =>
      createRoleColumns({
        t,
        can,
        pendingStatusId,
        deletingId,
        onStatusChange: handleStatusChange,
        onOpenDetail: handleOpenDetail,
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
      handleOpenDetail,
      handleEdit,
      handleAssignGroups,
      handleDelete,
    ],
  )

  return (
    <ListPage
      query={query}
      filters={
        <>
          <FilterSearchInput
            className="w-72"
            filter={keywordFilter}
            placeholder={t('system.role.searchPlaceholder')}
          />
          <StatusFilterSelect
            ariaLabel={t('common.field.status')}
            value={params.status}
            onChange={(status) => updateParams({ status }, { resetPage: true })}
            allLabel={t('system.role.allStatus')}
          />
        </>
      }
      actions={
        <>
          <Can permission="system:rbac_cache:refresh">
            <Button
              variant="secondary"
              loading={refreshLoading}
              onClick={() => void handleRefreshCache()}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              {t('system.role.refreshCache')}
            </Button>
          </Can>
          <CreateButton
            permission="system:role:create"
            label={t('system.role.add')}
            onClick={() => setDialog({ type: 'form', role: null })}
          />
        </>
      }
      onSearch={handleSearch}
      onReset={handleReset}
      columns={columns}
      data={items}
      getRowId={(row) => row.id}
      pagination={pagination}
    >
      {dialog?.type === 'detail' && (
        <RoleDetailDialog role={dialog.role} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'form' && (
        <RoleFormDialog editing={dialog.role} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'groups' && (
        <RoleGroupDialog role={dialog.role} onClose={() => setDialog(null)} />
      )}
    </ListPage>
  )
}
