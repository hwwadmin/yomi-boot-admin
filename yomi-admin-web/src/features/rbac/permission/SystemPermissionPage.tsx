import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CreateButton } from '@/components/admin/create-button'
import { FilterSearchInput } from '@/components/admin/filter-search-input'
import { ListPage } from '@/components/admin/list-page'
import { StatusFilterSelect } from '@/components/admin/status-filter-select'
import { Select, type SelectOption } from '@/components/ui/select'
import { getPermissionPage } from '@/features/rbac/permission/api'
import { PermissionDetailDialog } from '@/features/rbac/permission/PermissionDetailDialog'
import { PermissionFormDialog } from '@/features/rbac/permission/PermissionFormDialog'
import { createPermissionColumns } from '@/features/rbac/permission/permissionColumns'
import { usePermissionActions } from '@/features/rbac/permission/usePermissionActions'
import { useDebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'
import { useListParams, type ListParamParsers } from '@/hooks/useListParams'
import { useListPagination } from '@/hooks/useListPagination'
import { usePermissions } from '@/app/permissions'
import { createEnumParamParser, parsePageSizeParam, parseStatusParam } from '@/lib/listParsers'
import { queryKeys } from '@/lib/queryKeys'
import type { PermissionItem, PermissionType, Status } from '@/api/types'

type PermissionListParams = {
  page: number
  pageSize: number
  keyword: string
  type: PermissionType | ''
  status: Status | ''
}

const DEFAULT_PARAMS: PermissionListParams = {
  page: 1,
  pageSize: 10,
  keyword: '',
  type: '',
  status: '',
}

const parsePermissionType = createEnumParamParser<PermissionType>(['MENU', 'API'])

const PERMISSION_PARSERS: ListParamParsers<PermissionListParams> = {
  pageSize: parsePageSizeParam,
  type: parsePermissionType,
  status: parseStatusParam,
}

type PermissionDialogState =
  | { type: 'form'; permission: PermissionItem | null }
  | { type: 'detail'; permission: PermissionItem }
  | null

export function SystemPermissionPage() {
  const { t } = useTranslation()
  const { can } = usePermissions()
  const [params, updateParams] = useListParams<PermissionListParams>(
    DEFAULT_PARAMS,
    PERMISSION_PARSERS,
  )
  const [dialog, setDialog] = useState<PermissionDialogState>(null)

  const keywordFilter = useDebouncedFilterInput(params.keyword, (value) =>
    updateParams({ keyword: value }, { resetPage: true }),
  )

  const query = useQuery({
    queryKey: queryKeys.permissions.list(params),
    queryFn: ({ signal }) =>
      getPermissionPage(
        {
          page: params.page,
          pageSize: params.pageSize,
          keyword: params.keyword || undefined,
          type: params.type || undefined,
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

  const { pendingStatusId, deletingId, handleStatusChange, handleDelete } = usePermissionActions({
    items,
    page: params.page,
    onPageChange: (page) => updateParams({ page }),
  })

  function handleSearch() {
    if (keywordFilter.submit()) return
    void query.refetch()
  }

  function handleReset() {
    keywordFilter.setValue('')
    updateParams({ keyword: '', type: '', status: '' }, { resetPage: true })
  }

  const handleOpenDetail = useCallback(
    (permission: PermissionItem) => setDialog({ type: 'detail', permission }),
    [],
  )
  const handleEdit = useCallback(
    (permission: PermissionItem) => setDialog({ type: 'form', permission }),
    [],
  )

  const typeOptions: SelectOption[] = [
    { value: '', label: t('system.permission.allTypes') },
    { value: 'MENU', label: t('system.permission.type.menu') },
    { value: 'API', label: t('system.permission.type.api') },
  ]

  const columns = useMemo(
    () =>
      createPermissionColumns({
        t,
        can,
        pendingStatusId,
        deletingId,
        onStatusChange: handleStatusChange,
        onOpenDetail: handleOpenDetail,
        onEdit: handleEdit,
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
            placeholder={t('system.permission.searchPlaceholder')}
          />
          <Select
            aria-label={t('common.field.type')}
            className="w-40"
            value={params.type}
            onValueChange={(value) =>
              updateParams({ type: parsePermissionType(value) ?? '' }, { resetPage: true })
            }
            options={typeOptions}
          />
          <StatusFilterSelect
            ariaLabel={t('common.field.status')}
            value={params.status}
            onChange={(status) => updateParams({ status }, { resetPage: true })}
            allLabel={t('system.permission.allStatus')}
          />
        </>
      }
      actions={
        <CreateButton
          permission="system:permission:create"
          label={t('system.permission.add')}
          onClick={() => setDialog({ type: 'form', permission: null })}
        />
      }
      onSearch={handleSearch}
      onReset={handleReset}
      columns={columns}
      data={items}
      getRowId={(row) => row.id}
      pagination={pagination}
    >
      {dialog?.type === 'detail' && (
        <PermissionDetailDialog permission={dialog.permission} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'form' && (
        <PermissionFormDialog editing={dialog.permission} onClose={() => setDialog(null)} />
      )}
    </ListPage>
  )
}
