import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CreateButton } from '@/components/admin/create-button'
import { FilterSearchInput } from '@/components/admin/filter-search-input'
import { ListPage } from '@/components/admin/list-page'
import { StatusFilterSelect } from '@/components/admin/status-filter-select'
import { Select, type SelectOption } from '@/components/ui/select'
import { getParamPage } from '@/features/system-param/api'
import { PARAM_VALUE_TYPES, PARAM_VALUE_TYPE_KEYS } from '@/features/system-param/constants'
import { ParamDetailDialog } from '@/features/system-param/ParamDetailDialog'
import { ParamFormDialog } from '@/features/system-param/ParamFormDialog'
import { createParamColumns } from '@/features/system-param/paramColumns'
import { useParamActions } from '@/features/system-param/useParamActions'
import { useDebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'
import { useListParams, type ListParamParsers } from '@/hooks/useListParams'
import { useListPagination } from '@/hooks/useListPagination'
import { usePermissions } from '@/app/permissions'
import { createEnumParamParser, parsePageSizeParam, parseStatusParam } from '@/lib/listParsers'
import { queryKeys } from '@/lib/queryKeys'
import type { ParamItem, ParamValueType, Status } from '@/api/types'

type ParamListParams = {
  page: number
  pageSize: number
  keyword: string
  valueType: ParamValueType | ''
  status: Status | ''
}

const DEFAULT_PARAMS: ParamListParams = {
  page: 1,
  pageSize: 10,
  keyword: '',
  valueType: '',
  status: '',
}

const parseParamValueType = createEnumParamParser<ParamValueType>(PARAM_VALUE_TYPES)

const PARAM_PARSERS: ListParamParsers<ParamListParams> = {
  pageSize: parsePageSizeParam,
  valueType: parseParamValueType,
  status: parseStatusParam,
}

type ParamDialogState =
  { type: 'form'; param: ParamItem | null } | { type: 'detail'; param: ParamItem } | null

export function SystemParamPage() {
  const { t } = useTranslation()
  const { can } = usePermissions()
  const [params, updateParams] = useListParams<ParamListParams>(DEFAULT_PARAMS, PARAM_PARSERS)
  const [dialog, setDialog] = useState<ParamDialogState>(null)

  const keywordFilter = useDebouncedFilterInput(params.keyword, (value) =>
    updateParams({ keyword: value }, { resetPage: true }),
  )

  const query = useQuery({
    queryKey: queryKeys.params.list(params),
    queryFn: ({ signal }) =>
      getParamPage(
        {
          page: params.page,
          pageSize: params.pageSize,
          keyword: params.keyword || undefined,
          valueType: params.valueType || undefined,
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

  const { pendingStatusId, deletingId, handleStatusChange, handleDelete } = useParamActions({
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
    updateParams({ keyword: '', valueType: '', status: '' }, { resetPage: true })
  }

  const handleOpenDetail = useCallback(
    (param: ParamItem) => setDialog({ type: 'detail', param }),
    [],
  )
  const handleEdit = useCallback((param: ParamItem) => setDialog({ type: 'form', param }), [])

  const valueTypeOptions: SelectOption[] = [
    { value: '', label: t('system.param.allTypes') },
    ...PARAM_VALUE_TYPES.map((type) => ({
      value: type,
      label: t(PARAM_VALUE_TYPE_KEYS[type]),
    })),
  ]

  const columns = useMemo(
    () =>
      createParamColumns({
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
            placeholder={t('system.param.searchPlaceholder')}
          />
          <Select
            aria-label={t('common.field.type')}
            className="w-40"
            value={params.valueType}
            onValueChange={(value) =>
              updateParams({ valueType: parseParamValueType(value) ?? '' }, { resetPage: true })
            }
            options={valueTypeOptions}
          />
          <StatusFilterSelect
            ariaLabel={t('common.field.status')}
            value={params.status}
            onChange={(status) => updateParams({ status }, { resetPage: true })}
            allLabel={t('system.param.allStatus')}
          />
        </>
      }
      actions={
        <CreateButton
          permission="system:param:create"
          label={t('system.param.add')}
          onClick={() => setDialog({ type: 'form', param: null })}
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
        <ParamDetailDialog param={dialog.param} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === 'form' && (
        <ParamFormDialog editing={dialog.param} onClose={() => setDialog(null)} />
      )}
    </ListPage>
  )
}
